/// NTN-Sync côté téléphone : ne jamais télécharger deux fois la même chose.
///
/// * Stockage local : noyaux des posts (NUID + version), auteurs, médias connus,
///   dernier fil affiché. L'ouverture de l'app affiche d'abord ce qui est déjà là.
/// * Delta : le serveur envoie l'ordre du fil (NUID + version) et l'état vivant ;
///   on ne demande que les noyaux absents ou périmés (POST /api/ntn/demande).
/// * Traces (Livre III, `ntn/trace.py`) : chaque post vu a une trace qui se
///   renforce à l'usage et s'oublie avec le temps. Éteinte, sa charge lourde
///   (images en cache) est libérée ; l'empreinte résiduelle (NUID, version,
///   BlurHash) reste, pour redemander exactement ce qu'il faut.
/// * Préchargement (champ A1, `ntn/champ.py`) : en Wi-Fi seulement, l'activation
///   diffuse des auteurs avec qui l'on interagit vers leurs nouveaux posts annoncés.
library;

import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:math' as math;

import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart' show PlatformDispatcher;
import 'package:flutter_cache_manager/flutter_cache_manager.dart';
import 'package:path_provider/path_provider.dart';

import 'package:flutter/services.dart' show rootBundle;

import 'api.dart';
import 'ntn_algos.dart';

// ─── Dynamique des traces (port exact de ntn/trace.py) ──────────────────────

/// I' = -oubli·I + renforcement·a·(1-I), résolu exactement par intervalles.
class DynamiqueTrace {
  const DynamiqueTrace({this.oubli = 0.01, this.renforcement = 2.0})
      : assert(oubli > 0 && renforcement >= 0);

  /// Taux par heure. Réglage calculé avec `repos_maximal` : 3 min de consultation
  /// par jour suffisent à garder une trace au-dessus du seuil 0,2 (repos ≤ 32 h).
  final double oubli, renforcement;

  double evoluer(double intensite, double heures, [double activation = 0]) {
    final force = renforcement * activation;
    final taux = oubli + force;
    final equilibre = force / taux;
    final exposition = taux * heures;
    return intensite * math.exp(-exposition) + equilibre * -_expm1(-exposition);
  }

  static double _expm1(double x) => x.abs() < 1e-5 ? x + x * x / 2 + x * x * x / 6 : math.exp(x) - 1;
}

/// Trace d'un objet en cache (intensité dans [0, 1], extinction sous seuil prolongée).
class TraceLocale {
  TraceLocale({this.intensite = 0, DateTime? vue, this.sousSeuil = 0, this.eteinte = false}) : vue = vue ?? DateTime.now();

  double intensite;
  DateTime vue;
  double sousSeuil; // heures passées sous le seuil
  bool eteinte;

  static const seuil = 0.2;
  static const delaiExtinction = 24.0; // heures
  static const dynamique = DynamiqueTrace();

  /// Saut I ← I + force·(1 − I) (renforcement ponctuel de trace.py).
  void renforcer(double force, {DateTime? maintenant}) {
    avancer(maintenant ?? DateTime.now());
    eteinte = false;
    intensite += force.clamp(0, 1) * (1 - intensite);
    if (intensite >= seuil) sousSeuil = 0;
  }

  /// Oubli entre deux instants (activation nulle : solution exacte I·e^(−oubli·t)).
  void avancer(DateTime maintenant) {
    final h = maintenant.difference(vue).inSeconds / 3600;
    vue = maintenant;
    if (h <= 0 || eteinte) return;
    final debut = intensite;
    final fin = dynamique.evoluer(debut, h);
    if (debut >= seuil && fin < seuil) {
      // Instant du passage sous le seuil, puis temps restant sous le seuil.
      final passage = math.log(debut / seuil) / dynamique.oubli;
      sousSeuil = math.max(0, h - passage);
    } else if (fin < seuil) {
      sousSeuil += h;
    }
    intensite = fin;
    if (fin < seuil && sousSeuil >= delaiExtinction) {
      eteinte = true;
      intensite = 0;
    }
  }

  Map<String, dynamic> enJson() => {'i': intensite, 't': vue.millisecondsSinceEpoch, 's': sousSeuil, 'e': eteinte};

  static TraceLocale depuisJson(Object? j) {
    if (j is! Map) return TraceLocale();
    return TraceLocale(
      intensite: (j['i'] as num?)?.toDouble() ?? 0,
      vue: DateTime.fromMillisecondsSinceEpoch((j['t'] as num?)?.toInt() ?? 0),
      sousSeuil: (j['s'] as num?)?.toDouble() ?? 0,
      eteinte: j['e'] == true,
    );
  }
}

// ─── Médias de diffusion ───────────────────────────────────────────────────

class MediaNtn {
  MediaNtn({this.blurhash, Map<int, String>? largeurs, Map<int, String>? hauteurs})
      : largeurs = largeurs ?? {},
        hauteurs = hauteurs ?? {};
  String? blurhash;
  final Map<int, String> largeurs, hauteurs;

  Map<String, dynamic> enJson() => {
        if (blurhash != null) 'b': blurhash,
        if (largeurs.isNotEmpty) 'w': largeurs.map((k, v) => MapEntry('$k', v)),
        if (hauteurs.isNotEmpty) 'h': hauteurs.map((k, v) => MapEntry('$k', v)),
      };

  static MediaNtn depuisJson(Map j) {
    Map<int, String> tailles(Object? m) => {
          if (m is Map)
            for (final e in m.entries)
              if (int.tryParse('${e.key}') case final k?) k: '${e.value}',
        };
    return MediaNtn(blurhash: j['b'] as String?, largeurs: tailles(j['w']), hauteurs: tailles(j['h']));
  }
}

// ─── Magasin local ─────────────────────────────────────────────────────────

class _PostLocal {
  _PostLocal(this.v, this.noyau, this.trace);
  int v;
  Map<String, dynamic>? noyau; // null = trace éteinte : seule l'empreinte reste
  TraceLocale trace;
  List<dynamic>? etat;
}

class Ntn {
  Ntn._();
  static final Ntn instance = Ntn._();

  /// Magasin indépendant (tests du partage entre deux téléphones).
  @visibleForTesting
  factory Ntn.pourTests() => Ntn._().._charge = true;

  /// Économie de données (Paramètres) : réglée par lecteur_fil.dart, lue ici.
  static bool Function() economie = () => false;

  final Map<String, _PostLocal> _posts = {};
  final Map<String, Map<String, dynamic>> _auteurs = {};
  final Map<String, MediaNtn> _medias = {};
  final Map<String, List<List<dynamic>>> _fils = {}; // dernier ordre affiché, par requête
  final Set<String> _annonces = {}; // nouveaux posts annoncés, pas encore récupérés
  int rev = 0;
  bool _charge = false;
  final Map<String, String> _cles = {}; // kid → clé publique Ed25519 (base64)
  DateTime? _reconcilie;
  List<int>? _dictionnaire;
  Timer? _sauvegarde;
  bool _wifi = false;
  StreamSubscription<List<ConnectivityResult>>? _connexion;

  /// Octets d'API évités grâce au cache (mesure affichable dans les réglages).
  int octetsEvites = 0;

  bool get wifi => _wifi;

  Future<File?> _fichier() async {
    if (!(Platform.isAndroid || Platform.isIOS)) return null;
    try {
      final d = await getApplicationSupportDirectory();
      return File('${d.path}/ntn_sync.json');
    } catch (_) {
      return null; // tests, plateformes sans stockage
    }
  }

  Future<void> charger() async {
    if (_charge) return;
    _charge = true;
    // Détection du Wi-Fi : téléphones seulement (ailleurs, la donnée n'est pas comptée).
    if (Platform.isAndroid || Platform.isIOS) try {
      _connexion ??= Connectivity().onConnectivityChanged.listen(
        (r) => _wifi = r.contains(ConnectivityResult.wifi) || r.contains(ConnectivityResult.ethernet),
        onError: (_) {},
        cancelOnError: true,
      );
      final r = await Connectivity().checkConnectivity();
      _wifi = r.contains(ConnectivityResult.wifi) || r.contains(ConnectivityResult.ethernet);
    } catch (_) {}
    final f = await _fichier();
    if (f == null || !await f.exists()) return;
    try {
      final j = jsonDecode(await f.readAsString()) as Map<String, dynamic>;
      rev = (j['rev'] as num?)?.toInt() ?? 0;
      octetsEvites = (j['evites'] as num?)?.toInt() ?? 0;
      for (final e in (j['posts'] as Map? ?? const {}).entries) {
        final p = e.value as Map;
        _posts['${e.key}'] = _PostLocal((p['v'] as num?)?.toInt() ?? 0, (p['n'] as Map?)?.cast<String, dynamic>(), TraceLocale.depuisJson(p['t']))..etat = p['e'] as List?;
      }
      for (final e in (j['auteurs'] as Map? ?? const {}).entries) {
        _auteurs['${e.key}'] = Map<String, dynamic>.from(e.value as Map);
      }
      for (final e in (j['medias'] as Map? ?? const {}).entries) {
        _medias['${e.key}'] = MediaNtn.depuisJson(e.value as Map);
      }
      for (final e in (j['fils'] as Map? ?? const {}).entries) {
        _fils['${e.key}'] = [for (final x in e.value as List) List<dynamic>.from(x as List)];
      }
      _annonces.addAll([for (final x in j['annonces'] as List? ?? const []) '$x']);
      for (final e in (j['cles'] as Map? ?? const {}).entries) {
        _cles['${e.key}'] = '${e.value}';
      }
      _reconcilie = DateTime.tryParse('${j['reconcilie'] ?? ''}');
    } catch (_) {
      // Fichier illisible : on repart de zéro, sans bloquer l'app.
    }
  }

  void _sauverPlusTard() {
    if (!(Platform.isAndroid || Platform.isIOS)) return; // rien à écrire hors téléphone
    _sauvegarde?.cancel();
    _sauvegarde = Timer(const Duration(seconds: 2), sauver);
  }

  Future<void> sauver() async {
    final f = await _fichier();
    if (f == null) return;
    final j = {
      'rev': rev,
      'evites': octetsEvites,
      'posts': {
        for (final e in _posts.entries)
          e.key: {'v': e.value.v, if (e.value.noyau != null) 'n': e.value.noyau, 't': e.value.trace.enJson(), if (e.value.etat != null) 'e': e.value.etat},
      },
      'auteurs': _auteurs,
      'medias': {for (final e in _medias.entries) e.key: e.value.enJson()},
      'fils': _fils,
      'annonces': _annonces.take(200).toList(),
      'cles': _cles,
      if (_reconcilie != null) 'reconcilie': _reconcilie!.toIso8601String(),
    };
    try {
      await f.writeAsString(jsonEncode(j), flush: true);
    } catch (_) {}
  }

  // ─── Médias ──────────────────────────────────────────────────────────────

  /// Retient les variantes et BlurHash fournis par le serveur (`ntn_media`).
  void retenirMedias(Object? carte) {
    if (carte is! Map) return;
    for (final e in carte.entries) {
      if (e.value is Map) _medias['${e.key}'] = MediaNtn.depuisJson(e.value as Map);
    }
  }

  String? blurhash(String? url) => url == null ? null : _medias[url]?.blurhash;

  /// Largeur d'image à demander pour une cible en pixels : la taille permise la plus proche
  /// (au-delà de 2× la densité, l'œil ne voit plus la différence ; la donnée, si).
  static int largeurPour(double pixels) {
    final cible = economie() ? math.min(pixels, 480.0) : pixels;
    var meilleure = 320;
    for (final w in const [320, 480, 720, 1080]) {
      if ((w - cible).abs() < (meilleure - cible).abs()) meilleure = w;
    }
    return meilleure;
  }

  /// Client API de la session (réglé à l'ouverture de session).
  YannApi? api;

  static double _largeurEcran() {
    try {
      final v = PlatformDispatcher.instance.views.first;
      final logique = v.physicalSize.width / v.devicePixelRatio;
      return logique * math.min(v.devicePixelRatio, 2.0);
    } catch (_) {
      return 720;
    }
  }

  String imageOu(String Function(String) absolue, String url) {
    final a = api;
    return a == null ? absolue(url) : image(a, url, largeurEcran: _largeurEcran());
  }

  String videoOu(String Function(String) absolue, String url) {
    final a = api;
    return a == null ? absolue(url) : video(a, url);
  }

  /// URL d'image adaptée à l'écran : variante connue, sinon variante produite à la demande.
  String image(YannApi api, String url, {double largeurEcran = 720}) {
    if (!_variable(url)) return api.mediaUrl(url);
    final w = largeurPour(largeurEcran);
    final connue = _medias[url]?.largeurs[w];
    if (connue != null) return connue;
    return '${api.baseUrl}/api/media/v?src=${Uri.encodeQueryComponent(url)}&w=$w';
  }

  /// Vidéo : rendu 360p en données mobiles ou en économie de données, original en Wi-Fi.
  String video(YannApi api, String url) {
    if (!_variable(url) || (_wifi && !economie())) return api.mediaUrl(url);
    final connue = _medias[url]?.hauteurs[360];
    if (connue != null) return connue;
    return '${api.baseUrl}/api/media/v?src=${Uri.encodeQueryComponent(url)}&h=360';
  }

  /// Seuls nos médias publics (R2, /uploads) ont des variantes.
  static bool _variable(String url) {
    final u = url.trim();
    if (u.startsWith('/uploads/')) return true;
    return u.startsWith('https://') && (u.contains('.r2.dev/') || u.contains('/uploads/'));
  }

  // ─── Fil par delta ───────────────────────────────────────────────────────

  static String _cle(Map<String, dynamic> q) {
    final c = Map.of(q)..remove('userId')..remove('userType');
    final k = c.keys.toList()..sort();
    return k.map((x) => '$x=${c[x]}').join('&');
  }

  /// Dernier fil affiché pour cette requête, recomposé depuis le stockage local (0 octet).
  List<Map<String, dynamic>> dernierFil(Map<String, dynamic> q) {
    final ordre = _fils[_cle(q)];
    if (ordre == null) return const [];
    return [
      for (final o in ordre)
        if (_recomposer('${o[0]}', null) case final p?) p,
    ];
  }

  Map<String, dynamic>? _recomposer(String id, List<dynamic>? etat) {
    final local = _posts[id];
    final noyau = local?.noyau;
    if (noyau == null) return null;
    final p = Map<String, dynamic>.from(noyau);
    final ref = p['author_ref'];
    if (ref != null && _auteurs['$ref'] != null) p['author'] = _auteurs['$ref'];
    final e = etat ?? local!.etat;
    if (e != null && e.length >= 7) {
      p['likes_count'] = e[1];
      p['comments_count'] = e[2];
      p['shares_count'] = e[3];
      p['reposts_count'] = e[4];
      p['views_count'] = e[5];
      final m = (e[6] as num).toInt();
      p['is_liked'] = m & 1 != 0;
      p['is_bookmarked'] = m & 2 != 0;
      p['is_following'] = m & 4 != 0;
    }
    final medias = <String, dynamic>{};
    for (final u in _urls(p)) {
      if (_medias[u] case final m?) medias[u] = m.enJson();
    }
    if (medias.isNotEmpty) p['ntn_media'] = medias;
    return p;
  }

  static Iterable<String> _urls(Map<String, dynamic> p) sync* {
    final brut = '${p['media_url'] ?? ''}'.trim();
    if (brut.startsWith('[') || brut.startsWith('{')) {
      try {
        final j = jsonDecode(brut);
        final liste = j is List ? j : (j is Map && j['parts'] is List ? j['parts'] as List : [j]);
        for (final x in liste) {
          final u = x is String ? x : (x is Map ? (x['url'] ?? x['src']) : null);
          if (u != null) yield '$u';
        }
      } catch (_) {}
    } else if (brut.isNotEmpty) {
      yield brut;
    }
    if ('${p['cover_url'] ?? ''}'.isNotEmpty) yield '${p['cover_url']}';
  }

  /// Prépare le client : dictionnaire de compression commun avec le serveur.
  Future<void> preparer(YannApi client) async {
    if (_dictionnaire == null) {
      try {
        final d = await rootBundle.load('assets/ntn/dictionnaire-v1.txt');
        _dictionnaire = d.buffer.asUint8List(d.offsetInBytes, d.lengthInBytes);
      } catch (_) {}
    }
    client.dictionnaire ??= _dictionnaire;
  }

  /// Le fil par delta. Repli transparent sur l'ancien format si le serveur ne connaît pas NTN.
  Future<List<Map<String, dynamic>>> fil(YannApi api, Map<String, dynamic> q) async {
    await charger();
    await preparer(api);
    final r = await api.get('/api/social/feed', {...q, 'forme': 'ntn'});
    if (r is! Map || r['ordre'] is! List) {
      final liste = rows(r);
      retenir(liste);
      return liste;
    }
    final ordre = [for (final o in r['ordre'] as List) if (o is List && o.isNotEmpty) o];
    final etats = {for (final e in r['etats'] as List? ?? const []) if (e is List && e.isNotEmpty) '${e[0]}': e};
    final manquants = <String>[];
    for (final o in ordre) {
      final id = '${o[0]}';
      final v = (o.length > 1 ? o[1] as num? : 0)?.toInt() ?? 0;
      final local = _posts[id];
      if (local?.noyau == null || local!.v < v) {
        manquants.add(id);
      } else {
        octetsEvites += 1700; // taille moyenne mesurée d'un post JSON complet
      }
    }
    final absents = <String>{};
    for (var i = 0; i < manquants.length; i += 50) {
      absents.addAll(await _demander(api, manquants.sublist(i, math.min(i + 50, manquants.length)), q));
    }
    for (final id in absents) {
      _posts.remove(id);
    }
    for (final e in etats.entries) {
      _posts[e.key]?.etat = e.value;
    }
    final visibles = [for (final o in ordre) if (!absents.contains('${o[0]}')) o];
    _fils[_cle(q)] = [for (final o in visibles) ['${o[0]}', o.length > 1 ? o[1] : 0]];
    _annonces.removeAll(visibles.map((o) => '${o[0]}'));
    _sauverPlusTard();
    return [
      for (final o in visibles)
        if (_recomposer('${o[0]}', etats['${o[0]}']) case final p?) p,
    ];
  }

  /// Récupère des noyaux ; renvoie les ids absents (supprimés ou invisibles).
  Future<List<String>> _demander(YannApi api, List<String> ids, Map<String, dynamic> q) async {
    if (ids.isEmpty) return const [];
    final r = await api.request('POST', '/api/ntn/demande', body: {'ids': ids, 'userId': q['userId'], 'userType': q['userType']});
    if (r is! Map) return const [];
    for (final e in (r['auteurs'] as Map? ?? const {}).entries) {
      _auteurs['${e.key}'] = Map<String, dynamic>.from(e.value as Map);
    }
    for (final p in r['posts'] as List? ?? const []) {
      if (p is! Map) continue;
      final noyau = Map<String, dynamic>.from(p);
      final id = '${noyau['id']}';
      retenirMedias(noyau['ntn_media']);
      final trace = _posts[id]?.trace ?? TraceLocale();
      _posts[id] = _PostLocal((noyau['v'] as num?)?.toInt() ?? 0, noyau, trace);
    }
    for (final e in r['etats'] as List? ?? const []) {
      if (e is List && e.isNotEmpty) _posts['${e[0]}']?.etat = e;
    }
    return [for (final a in r['absents'] as List? ?? const []) '$a'];
  }

  /// Retient des posts reçus au format complet (anciens écrans, détail d'un post).
  void retenir(List<Map<String, dynamic>> posts) {
    for (final p in posts) {
      final id = '${p['id'] ?? ''}';
      if (id.isEmpty) continue;
      retenirMedias(p['ntn_media']);
      final local = _posts[id];
      if (local != null && local.noyau != null) continue;
      final noyau = Map<String, dynamic>.from(p);
      if (noyau['author'] is Map) {
        final a = Map<String, dynamic>.from(noyau.remove('author') as Map);
        final ref = '${a['id'] ?? noyau['author_id']}';
        _auteurs[ref] = a;
        noyau['author_ref'] = ref;
      }
      _posts[id] = _PostLocal(0, noyau, local?.trace ?? TraceLocale());
    }
    _sauverPlusTard();
  }

  // ─── Traces ──────────────────────────────────────────────────────────────

  /// Le lecteur a vu le post (force faible) ou interagi (aimer, commenter : force forte).
  void renforcer(String id, {double force = 0.3}) {
    final p = _posts[id];
    if (p == null) return;
    p.trace.renforcer(force);
    _sauverPlusTard();
  }

  final Set<String> _vusSession = {};

  /// Post vu à l’écran : renforcement au-dessus du seuil (0,3 > 0,2), une fois par ouverture de l'app.
  void vu(String id) {
    if (_vusSession.add(id)) renforcer(id, force: 0.3);
  }

  /// Fait vieillir toutes les traces ; libère la charge lourde des traces éteintes.
  Future<int> entretenir({DateTime? maintenant}) async {
    final t = maintenant ?? DateTime.now();
    var liberes = 0;
    final ancres = {for (final f in _fils.values) for (final o in f) '${o[0]}'};
    for (final e in _posts.entries.toList()) {
      final p = e.value;
      p.trace.avancer(t);
      if (!p.trace.eteinte || p.noyau == null || ancres.contains(e.key)) continue;
      // Empreinte résiduelle : on garde v (et le BlurHash dans _medias), on libère le reste.
      for (final u in _urls(p.noyau!)) {
        for (final variante in [u, ...?_medias[u]?.largeurs.values, ...?_medias[u]?.hauteurs.values]) {
          try {
            await DefaultCacheManager().removeFile(variante);
          } catch (_) {}
        }
      }
      p.noyau = null;
      p.etat = null;
      liberes++;
    }
    // Les empreintes très anciennes (90 jours) disparaissent tout à fait.
    _posts.removeWhere((_, p) => p.noyau == null && t.difference(p.trace.vue).inDays > 90);
    if (liberes > 0) _sauverPlusTard();
    return liberes;
  }

  // ─── Annonces et préchargement ───────────────────────────────────────────

  /// Applique les annonces depuis le curseur : retraits immédiats, nouveautés notées.
  Future<void> synchroniser(YannApi api, Map<String, dynamic> identite) async {
    await charger();
    try {
      final r = await api.get('/api/ntn/annonces', {...identite, 'depuis': rev});
      if (r is! Map) return;
      if (r['reinit'] == true) {
        for (final p in _posts.values) {
          p.v = -1; // tout sera revérifié au prochain affichage
        }
      }
      for (final a in r['a'] as List? ?? const []) {
        if (a is! List || a.length < 4) continue;
        final genre = '${a[1]}', id = '${a[2]}', op = '${a[3]}';
        if (genre == 'p' && op == 'R') {
          _posts.remove(id);
          _annonces.remove(id);
          for (final f in _fils.values) {
            f.removeWhere((o) => '${o[0]}' == id);
          }
        } else if (genre == 'p' && op == 'A') {
          final local = _posts[id];
          if (local == null) {
            _annonces.add(id);
          } else {
            local.v = -1; // version changée : noyau redemandé à l'affichage
          }
        } else if (genre == 'u' && op == 'R') {
          _auteurs.remove(id);
        }
      }
      rev = (r['rev'] as num?)?.toInt() ?? rev;
      _sauverPlusTard();
    } catch (_) {}
  }

  /// Au démarrage et au retour dans l'app : vieillir les traces, appliquer les annonces,
  /// puis précharger en Wi-Fi. Jamais bloquant, jamais d'erreur visible.
  Future<void> entretien(YannApi client, Map<String, dynamic> identite) async {
    api = client;
    try {
      await charger();
      await preparer(client);
      await entretenir();
      await _rafraichirCle(client);
      await synchroniser(client, identite);
      await reconcilier(client, identite);
      await precharger(client, identite);
    } catch (_) {}
  }

  Future<void> _rafraichirCle(YannApi client) async {
    try {
      final r = await client.get('/api/ntn/cle');
      if (r is Map && r['kid'] != null && r['cle'] != null) _cles['${r['kid']}'] = '${r['cle']}';
      // Les clés précédentes restent connues : un post signé hier se vérifie encore aujourd'hui.
      while (_cles.length > 8) {
        _cles.remove(_cles.keys.first);
      }
    } catch (_) {}
  }

  /// Un noyau reçu d'ailleurs (autre téléphone) vient-il bien du serveur, intact ?
  Future<bool> verifier(Map<String, dynamic> noyau) async {
    final sig = '${noyau['sig'] ?? ''}';
    final cle = _cles[sig.split('.').first];
    return cle != null && await verifierNoyau(noyau, sig, cle);
  }

  /// Réconciliation IBLT (au plus toutes les 6 h) : le téléphone envoie un résumé de ses posts
  /// des 7 derniers jours ; le serveur ne renvoie que les différences.
  Future<void> reconcilier(YannApi client, Map<String, dynamic> identite, {DateTime? maintenant}) async {
    final t = maintenant ?? DateTime.now();
    if (_reconcilie != null && t.difference(_reconcilie!).inHours < 6) return;
    final depuis = t.subtract(const Duration(days: 7));
    final mes = <(String, int)>[];
    for (final e in _posts.entries) {
      final n = e.value.noyau;
      final cree = DateTime.tryParse('${n?['created_at'] ?? ''}');
      if (n == null || e.value.v < 0 || cree == null || cree.isBefore(depuis)) continue;
      if (!RegExp(r'^[0-9a-fA-F-]{36}$').hasMatch(e.key)) continue;
      mes.add((e.key, e.value.v));
    }
    if (mes.isEmpty) return;
    final resume = Iblt.pour(math.min(200, math.max(10, mes.length ~/ 5)));
    for (final (id, v) in mes) {
      resume.ajouter(id, v);
    }
    try {
      final r = await client.request('POST', '/api/ntn/reconcilier', body: {
        'iblt': resume.enBase64(),
        'depuis': depuis.toUtc().toIso8601String(),
        ...identite,
      });
      _reconcilie = t;
      if (r is! Map || r['complet'] != true) return; // trop d'écarts : le fil normal s'en charge
      for (final p in r['perimes'] as List? ?? const []) {
        final id = '${(p as List)[0]}';
        final local = _posts[id];
        if (local != null && local.v == (p[1] as num).toInt()) local.v = -1; // revérifié à l'affichage
      }
      for (final p in r['manquants'] as List? ?? const []) {
        final id = '${(p as List)[0]}';
        if (_posts[id]?.noyau == null) _annonces.add(id);
      }
      _sauverPlusTard();
    } catch (_) {}
  }

  /// Champ A1 local : potentiel des auteurs = diffusion des traces de leurs posts.
  /// Renvoie les auteurs classés par potentiel décroissant.
  @visibleForTesting
  Map<String, double> potentielsAuteurs({double amortissement = 0.6}) {
    final source = <String, double>{};
    for (final p in _posts.values) {
      final a = p.noyau?['author_ref'] ?? p.noyau?['author_id'];
      if (a == null) continue;
      source['$a'] = (source['$a'] ?? 0) + p.trace.intensite;
    }
    // Une étape de diffusion sur le graphe biparti post–auteur, puis saturation dans [0, 1).
    return {for (final e in source.entries) e.key: 1 - math.exp(-amortissement * e.value)};
  }

  /// Octets estimés d'un post préchargé (moyennes mesurées sur Yann : WebP 720 px ≈ 40 Ko, 480 px ≈ 21 Ko).
  static int octetsEstimes(Map<String, dynamic> noyau) {
    final images = _urls(noyau).where((u) => !u.toLowerCase().contains('.mp4')).length;
    return 2000 + images * (economie() ? 21000 : 40000);
  }

  /// En Wi-Fi et hors économie de données : récupère les nouveaux posts annoncés, puis choisit
  /// lesquels mettre en cache par sac à dos glouton (potentiel ÷ octets, budget fixe).
  Future<int> precharger(YannApi api, Map<String, dynamic> identite, {int budget = 8 * 1024 * 1024, double seuil = 0.05}) async {
    if (!_wifi || economie() || _annonces.isEmpty) return 0;
    final ids = _annonces.take(50).toList();
    await _demander(api, ids, identite);
    _annonces.removeAll(ids);
    final potentiel = potentielsAuteurs();
    final candidats = [
      for (final id in ids)
        if (_posts[id]?.noyau case final n?)
          if ((potentiel['${n['author_ref'] ?? n['author_id']}'] ?? 0) >= seuil)
            (id: id, p: potentiel['${n['author_ref'] ?? n['author_id']}']!, o: octetsEstimes(n)),
    ];
    final choix = choisirSousBudget(candidats, (c) => c.p, (c) => c.o, budget);
    var faits = 0;
    for (final c in choix) {
      for (final u in _urls(_posts[c.id]!.noyau!)) {
        if (u.toLowerCase().contains('.mp4')) continue; // les vidéos ne se préchargent jamais
        try {
          await DefaultCacheManager().downloadFile(image(api, u));
          faits++;
        } catch (_) {}
      }
    }
    _sauverPlusTard();
    return faits;
  }

  // ─── Partage entre téléphones (sans Internet) ─────────────────────────────

  /// Résumé IBLT des posts signés en cache (ce que ce téléphone peut offrir).
  Iblt resumeSignes({int capacite = 60}) {
    final r = Iblt.pour(capacite);
    for (final e in _posts.entries) {
      final n = e.value.noyau;
      if (n == null || n['sig'] == null || e.value.v < 0) continue;
      if (!RegExp(r'^[0-9a-fA-F-]{36}$').hasMatch(e.key)) continue;
      r.ajouter(e.key, e.value.v);
    }
    return r;
  }

  /// Noyau signé + auteur, prêt à être transmis à un autre téléphone.
  Map<String, dynamic>? paquet(String id) {
    final n = _posts[id]?.noyau;
    if (n == null || n['sig'] == null) return null;
    final ref = n['author_ref'];
    return {'noyau': n, if (ref != null && _auteurs['$ref'] != null) 'auteur': _auteurs['$ref']};
  }

  /// Médias d'un post à transmettre : la variante en cache (720/480) de préférence à l'original.
  List<String> mediasATransmettre(String id) {
    final n = _posts[id]?.noyau;
    if (n == null) return const [];
    return [
      for (final u in _urls(n))
        if (!u.toLowerCase().contains('.mp4')) _medias[u]?.largeurs[720] ?? _medias[u]?.largeurs[480] ?? u,
    ];
  }

  /// Intègre un noyau reçu d'un autre téléphone, seulement si la signature du serveur est valide.
  Future<bool> integrerRecu(Map<String, dynamic> noyau, Map<String, dynamic>? auteur) async {
    final id = '${noyau['id'] ?? ''}';
    if (id.isEmpty || !await verifier(noyau)) return false;
    final v = (noyau['v'] as num?)?.toInt() ?? 0;
    final local = _posts[id];
    if (local != null && local.noyau != null && local.v >= v) return true;
    _posts[id] = _PostLocal(v, Map<String, dynamic>.from(noyau), local?.trace ?? TraceLocale());
    retenirMedias(noyau['ntn_media']);
    final ref = noyau['author_ref'];
    if (ref != null && auteur != null && '${auteur['id'] ?? ref}' == '$ref') _auteurs['$ref'] = auteur;
    _annonces.add(id); // à montrer dans le fil dès qu'il est demandé
    _sauverPlusTard();
    return true;
  }

  @visibleForTesting
  void ajouterCle(String kid, String cle) => _cles[kid] = cle;

  @visibleForTesting
  void reinitialiserPourTests() {
    _posts.clear();
    _auteurs.clear();
    _medias.clear();
    _fils.clear();
    _annonces.clear();
    _cles.clear();
    _reconcilie = null;
    rev = 0;
    octetsEvites = 0;
    _charge = true;
    _wifi = false;
  }

  @visibleForTesting
  void forcerWifi(bool v) => _wifi = v;

  @visibleForTesting
  TraceLocale? trace(String id) => _posts[id]?.trace;

  @visibleForTesting
  bool aLeNoyau(String id) => _posts[id]?.noyau != null;
}
