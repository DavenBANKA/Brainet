// Langue de l'interface (français par défaut, anglais disponible), comme sur le web :
// la traduction est appliquée à l'affichage, à partir d'un dictionnaire (assets/i18n/en.json)
// et de quelques règles pour les textes à valeurs (compteurs, durées). Les champs de saisie
// (contenus des membres en cours d'écriture) ne sont jamais traduits.
import 'dart:async';
import 'dart:convert';

import 'package:flutter/rendering.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:shared_preferences/shared_preferences.dart';

class Traduction extends ChangeNotifier {
  Traduction._();
  static final instance = Traduction._();
  static const _cle = 'yann.langue';

  String langue = 'fr';
  Map<String, String> _dico = const {};
  final _cache = <String, String>{};

  bool get anglais => langue == 'en';

  /// Langue enregistrée sur l'appareil (au démarrage).
  Future<void> charger() async {
    try {
      final p = await SharedPreferences.getInstance();
      final l = p.getString(_cle);
      if (l != null) await definir(l, enregistrer: false);
    } catch (_) {}
  }

  /// Change la langue de toute l'application, immédiatement.
  Future<void> definir(String l, {bool enregistrer = true}) async {
    final code = l == 'en' ? 'en' : 'fr';
    if (code == 'en' && _dico.isEmpty) {
      try {
        _dico = Map<String, String>.from(jsonDecode(await rootBundle.loadString('assets/i18n/en.json')) as Map);
      } catch (_) {
        _dico = const {};
      }
    }
    if (enregistrer) {
      try {
        (await SharedPreferences.getInstance()).setString(_cle, code);
      } catch (_) {}
    }
    if (code == langue) return;
    langue = code;
    _cache.clear();
    notifyListeners();
  }

  static String _pluriel(String n, String un, String plusieurs) => n == '1' ? un : plusieurs;
  static final _regles = <(RegExp, String Function(RegExpMatch))>[
    (RegExp(r'^il y a (\d+) ?(min|h|j|s)$', caseSensitive: false), (m) => '${m[1]}${m[2] == 'j' ? 'd' : m[2]} ago'),
    (RegExp(r'^(\d+) (min|h|j|sem)$'), (m) => '${m[1]}${m[2] == 'j' ? 'd' : m[2] == 'sem' ? 'w' : m[2]}'),
    (RegExp(r'^hier$', caseSensitive: false), (_) => 'yesterday'),
    (RegExp(r"^aujourd’hui$", caseSensitive: false), (_) => 'today'),
    (RegExp(r'^(\d[\d  ,k]*) membres?$'), (m) => '${m[1]} ${_pluriel(m[1]!, 'member', 'members')}'),
    (RegExp(r'^(\d[\d  ,k]*) abonnés?$'), (m) => '${m[1]} ${_pluriel(m[1]!, 'follower', 'followers')}'),
    (RegExp(r'^(\d[\d  ,k]*) publications?$'), (m) => '${m[1]} ${_pluriel(m[1]!, 'post', 'posts')}'),
    (RegExp(r'^(\d[\d  ,k]*) commentaires?$'), (m) => '${m[1]} ${_pluriel(m[1]!, 'comment', 'comments')}'),
    (RegExp(r"^(\d[\d  ,k]*) j’aime$"), (m) => '${m[1]} ${_pluriel(m[1]!, 'like', 'likes')}'),
    (RegExp(r'^Voir les (\d+) commentaires$'), (m) => 'View all ${m[1]} comments'),
    (RegExp(r'^Partie (\d+) sur (\d+)$'), (m) => 'Part ${m[1]} of ${m[2]}'),
    (RegExp(r'^COMBINÉ · (\d+) PARTIES$'), (m) => 'COMBINÉ · ${m[1]} PARTS'),
    (RegExp(r'^Combiné · (\d+) parties$'), (m) => 'Combiné · ${m[1]} parts'),
    (RegExp(r'^Version (.+)$'), (m) => 'Version ${m[1]}'),
    (RegExp(r"^(\d[\d  ,k]*) J’aime$"), (m) => '${m[1]} ${_pluriel(m[1]!, 'like', 'likes')}'),
    (RegExp(r'^Voir les (\d+) réponses$'), (m) => 'See ${m[1]} replies'),
    (RegExp(r'^Masquer les réponses$'), (_) => 'Hide replies'),
    (RegExp(r'^Répondre à @(.+)…$'), (m) => 'Reply to @${m[1]}…'),
    (RegExp(r'^Réponse à @(.+)$'), (m) => 'Replying to @${m[1]}'),
    (RegExp(r'^(.+) est en train d’écrire…$'), (m) => '${m[1]} is typing…'),
    (RegExp(r'^(\d[\d  ,k]*) abonnements?$'), (m) => '${m[1]} following'),
    (RegExp(r'^(\d[\d  ,k]*) vues?$'), (m) => '${m[1]} ${_pluriel(m[1]!, 'view', 'views')}'),
    (RegExp(r'^(\d[\d  ,k]*) spectateurs?$'), (m) => '${m[1]} ${_pluriel(m[1]!, 'viewer', 'viewers')}'),
    (RegExp(r'^(\d[\d  ,k]*) réponses?$'), (m) => '${m[1]} ${_pluriel(m[1]!, 'reply', 'replies')}'),
    (RegExp(r'^(\d[\d  ,k]*) parties?$'), (m) => '${m[1]} ${_pluriel(m[1]!, 'part', 'parts')}'),
    (RegExp(r'^(\d[\d  ,k]*) caractères$'), (m) => '${m[1]} characters'),
    (RegExp(r'^(\d+) sélectionnés$'), (m) => '${m[1]} selected'),
    (RegExp(r'^(.+) en cours… (\d+) %$'), (m) => '${_dicoSimple(m[1]!)} in progress… ${m[2]}%'),
    (RegExp(r'^Durée (.+)$'), (m) => 'Duration ${m[1]}'),
    (RegExp(r'^Début (.+)$'), (m) => 'Start ${m[1]}'),
    (RegExp(r'^Fin (.+)$'), (m) => 'End ${m[1]}'),
    (RegExp(r'^Durée de la vidéo : (.+)$'), (m) => 'Video length: ${m[1]}'),
    (RegExp(r'^Médias? (\d+) · (.+)$'), (m) => 'Media ${m[1]} · ${m[2]}'),
    (RegExp(r'^Partie (\d+)$'), (m) => 'Part ${m[1]}'),
    (RegExp(r'^Règle (\d+)$'), (m) => 'Rule ${m[1]}'),
    (RegExp(r'^(\d+) / (\d+)$'), (m) => '${m[1]} / ${m[2]}'),
    (RegExp(r'^Supprimer (.+) \?$'), (m) => 'Delete ${m[1]}?'),
    (RegExp(r'^Quitter (.+) \?$'), (m) => 'Leave ${m[1]}?'),
    (RegExp(r'^Débloquer (.+) \?$'), (m) => 'Unblock ${m[1]}?'),
    (RegExp(r'^Suivre (.+)$'), (m) => 'Follow ${m[1]}'),
    (RegExp(r'^Options pour (.+)$'), (m) => 'Options for ${m[1]}'),
    (RegExp(r'^Réagir (.+)$'), (m) => 'React ${m[1]}'),
    (RegExp(r'^Répondre à (.+)…$'), (m) => 'Reply to ${m[1]}…'),
    (RegExp(r'^Réponse envoyée à (.+)$'), (m) => 'Reply sent to ${m[1]}'),
    (RegExp(r'^il y a (\d+) (minutes?|heures?|jours?|semaines?)$', caseSensitive: false), (m) => '${m[1]} ${{'minute': 'minute', 'minutes': 'minutes', 'heure': 'hour', 'heures': 'hours', 'jour': 'day', 'jours': 'days', 'semaine': 'week', 'semaines': 'weeks'}[m[2]!.toLowerCase()]} ago'),
  ];

  static String _dicoSimple(String t) => instance._dico[t] ?? t;

  /// Texte affiché → anglais (inchangé s'il n'est pas connu).
  String tr(String texte) {
    if (!anglais) return texte;
    final cle = texte.trim();
    if (cle.isEmpty || !RegExp(r'[A-Za-zÀ-ÿ]').hasMatch(cle)) return texte;
    final deja = _cache[cle];
    if (deja != null) return deja == cle ? texte : deja;
    String? sortie = _dico[cle];
    if (sortie == null) {
      for (final (re, f) in _regles) {
        final m = re.firstMatch(cle);
        if (m != null) {
          sortie = f(m);
          break;
        }
      }
    }
    if (sortie == null && cle.contains(' · ')) {
      final parties = cle.split(' · ');
      final faites = [for (final p in parties) _dico[p.trim()] ?? p];
      if (faites.indexed.any((e) => e.$2 != parties[e.$1])) sortie = faites.join(' · ');
    }
    if (sortie == null && RegExp(r'[.!?…:]$').hasMatch(cle)) {
      final base = _dico[cle.substring(0, cle.length - 1)];
      if (base != null) sortie = base + cle.substring(cle.length - 1);
    }
    _cache[cle] = sortie ?? cle;
    return sortie ?? texte;
  }
}

/// Raccourci : `tr('Paramètres')`.
String tr(String texte) => Traduction.instance.tr(texte);

/// Applique la langue à tout ce qui est affiché sous lui (textes, indications des champs),
/// après chaque image, comme la traduction du DOM sur le web.
class TraducteurRendu extends StatefulWidget {
  const TraducteurRendu({super.key, required this.child});
  final Widget child;
  @override
  State<TraducteurRendu> createState() => _TraducteurRenduState();
}

class _TraducteurRenduState extends State<TraducteurRendu> {
  static bool _enregistre = false;
  static _TraducteurRenduState? _actif;
  final _traites = Expando<bool>('traduit');
  bool _prevu = false;
  DateTime _derniere = DateTime(0);
  Timer? _rattrapage;

  @override
  void initState() {
    super.initState();
    _actif = this;
    Traduction.instance.addListener(_changement);
    if (!_enregistre) {
      _enregistre = true;
      // Après chaque image : une passe (au plus toutes les 80 ms) si l'anglais est actif.
      SchedulerBinding.instance.addPersistentFrameCallback((_) => _actif?._planifier());
    }
  }

  void _changement() {
    if (!mounted) return;
    // Retour au français : on reconstruit tout pour retrouver les textes d'origine.
    setState(() {});
    if (!Traduction.instance.anglais) (context as Element).visitChildren(_reconstruire);
  }

  static void _reconstruire(Element e) {
    e.markNeedsBuild();
    e.visitChildren(_reconstruire);
  }

  void _planifier() {
    if (!Traduction.instance.anglais || _prevu) return;
    _prevu = true;
    SchedulerBinding.instance.addPostFrameCallback((_) {
      _prevu = false;
      final ecart = DateTime.now().difference(_derniere).inMilliseconds;
      if (ecart < 80) {
        _rattrapage?.cancel();
        _rattrapage = Timer(Duration(milliseconds: 80 - ecart), _passe);
        return;
      }
      _passe();
    });
  }

  void _passe() {
    if (!mounted || !Traduction.instance.anglais) return;
    _derniere = DateTime.now();
    final racine = context.findRenderObject();
    if (racine != null) _visiter(racine);
  }

  void _visiter(RenderObject r) {
    if (r is RenderEditable) return; // saisie en cours : jamais traduite
    if (r is RenderParagraph) {
      final t = r.text;
      if (_traites[t] != true) {
        final n = _span(t);
        if (!identical(n, t)) r.text = n;
        _traites[n] = true;
      }
    }
    r.visitChildren(_visiter);
  }

  InlineSpan _span(InlineSpan s) {
    if (s is! TextSpan) return s;
    final texte = s.text;
    final nouveau = texte == null ? null : tr(texte);
    List<InlineSpan>? enfants;
    var change = nouveau != texte;
    final e = s.children;
    if (e != null) {
      enfants = [for (final c in e) _span(c)];
      for (var i = 0; i < e.length; i++) {
        if (!identical(enfants[i], e[i])) change = true;
      }
    }
    if (!change) return s;
    return TextSpan(
      text: nouveau,
      children: enfants ?? e,
      style: s.style,
      recognizer: s.recognizer,
      mouseCursor: s.mouseCursor,
      onEnter: s.onEnter,
      onExit: s.onExit,
      semanticsLabel: s.semanticsLabel == null ? null : tr(s.semanticsLabel!),
      locale: s.locale,
      spellOut: s.spellOut,
    );
  }

  @override
  void dispose() {
    Traduction.instance.removeListener(_changement);
    _rattrapage?.cancel();
    if (identical(_actif, this)) _actif = null;
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}
