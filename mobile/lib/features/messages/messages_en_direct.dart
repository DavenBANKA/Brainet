// Messages (05) branchés sur l'API : hub, conversations, échange (texte, photo,
// vocal, blocage, suppression), nouveau message, groupes privés et communautés.
import 'package:cached_network_image/cached_network_image.dart';
import '../appels/appels.dart';
import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:share_plus/share_plus.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'package:path_provider/path_provider.dart';
import 'package:record/record.dart';

import '../../core/api.dart';
import '../../core/boite_envoi.dart';
import '../../core/session.dart';
import '../../core/temps_reel.dart';
import '../../ui/icons.dart';
import '../../ui/social_kit.dart' show PublicationVue, FormatPublication;
import '../../ui/widgets.dart' show showError, showMessage;
import '../media.dart' show MediaView;
import 'communautes.dart';
import 'conversation.dart';
import 'creation_espaces.dart';
import 'groupes.dart';
import 'messages_screen.dart';
import 'nouveau_message.dart';
import '../profil/profil_screen.dart' show ProfilScreen;
import 'reglages_espace.dart';

Future<T?> _ouvrir<T>(BuildContext context, Widget ecran) =>
    Navigator.of(context).push<T>(MaterialPageRoute(builder: (_) => Scaffold(body: ecran)));

/// Panneau bas transparent (le widget Figma dessine sa propre surface).
Future<T?> _panneau<T>(BuildContext context, Widget Function(BuildContext) contenu) => showModalBottomSheet<T>(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      builder: (c) => SafeArea(top: false, child: contenu(c)),
    );

Future<bool> _confirmer(BuildContext context, {required String titre, required String texte, required String action}) async =>
    await _panneau<bool>(
      context,
      (c) => DialogueBas(titre: titre, texte: texte, principal: action, danger: true, onPrincipal: () => Navigator.pop(c, true), onAnnuler: () => Navigator.pop(c, false)),
    ) ??
    false;

DateTime? _date(dynamic v) => v == null ? null : DateTime.tryParse('$v')?.toLocal();

String _deux(int n) => n.toString().padLeft(2, '0');

/// Heure d'une ligne de liste : « 14:32 », « Hier » ou « 12/03 ».
String heureCourte(dynamic v, {DateTime? maintenant}) {
  final d = _date(v);
  if (d == null) return '';
  final n = maintenant ?? DateTime.now();
  final jour = DateTime(d.year, d.month, d.day), auj = DateTime(n.year, n.month, n.day);
  final ecart = auj.difference(jour).inDays;
  if (ecart == 0) return '${_deux(d.hour)}:${_deux(d.minute)}';
  if (ecart == 1) return 'Hier';
  return '${_deux(d.day)}/${_deux(d.month)}';
}

String _jour(DateTime d, DateTime n) {
  final ecart = DateTime(n.year, n.month, n.day).difference(DateTime(d.year, d.month, d.day)).inDays;
  if (ecart == 0) return 'Aujourd’hui';
  if (ecart == 1) return 'Hier';
  const mois = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  return '${d.day} ${mois[d.month - 1]}${d.year == n.year ? '' : ' ${d.year}'}';
}

String _initiales(String nom) => nom.split(RegExp(r'\s+')).where((w) => w.isNotEmpty).take(2).map((w) => w[0].toUpperCase()).join();

ImageProvider? _image(Session s, dynamic url) {
  final u = '${url ?? ''}'.trim();
  return u.isEmpty ? null : CachedNetworkImageProvider(s.api.mediaUrl(u));
}

String _apercuMedia(String? type, String contenu) => switch (type) {
      'image' => '📷 Photo',
      'video' => '🎬 Vidéo',
      'audio' => '🎤 Message vocal',
      'moment_reply' => 'Réponse à un Moment : $contenu',
      _ => contenu,
    };

Map<String, dynamic> _carte(dynamic v) => v is Map ? Map<String, dynamic>.from(v) : <String, dynamic>{};

/// Conversation de l'API prête pour la liste.
class _Conv {
  _Conv(this.brut, this.vue);
  final Map<String, dynamic> brut;
  final ConversationVue vue;
  Map<String, dynamic> get autre => _carte(brut['otherParticipant']);
}

_Conv _conversationDe(Session s, Map<String, dynamic> m) {
  final autre = _carte(m['otherParticipant']);
  final nom = displayName(autre).trim().isEmpty ? '${autre['name'] ?? 'Membre'}' : displayName(autre);
  final dernier = _carte(m['lastMessage']);
  final pseudo = '${autre['username'] ?? ''}';
  return _Conv(
    m,
    ConversationVue(
      id: '${m['id']}',
      nom: nom,
      apercu: dernier.isEmpty ? 'Nouvelle conversation' : _apercuMedia(dernier['media_type'] as String?, '${dernier['content'] ?? ''}'),
      heure: heureCourte(dernier['created_at'] ?? m['updated_at']),
      pseudo: pseudo.isEmpty ? null : '@$pseudo',
      initiales: _initiales(nom),
      avatar: _image(s, autre['avatar_url'] ?? autre['avatarUrl'] ?? autre['profile_picture']),
      nonLus: int.tryParse('${m['unreadCount'] ?? m['unread_count'] ?? 0}') ?? 0,
      statut: m['blockedByMe'] == true ? 'Bloqué' : null,
    ),
  );
}

Future<List<_Conv>> _conversations(Session s) async =>
    rows(await s.api.get('/api/messages/conversations/${s.id}')).map((m) => _conversationDe(s, m)).toList();

Future<void> _ouvrirConversation(BuildContext context, _Conv c) => _ouvrir(
      context,
      ConversationEnDirect(
        conversationId: c.vue.id,
        nom: c.vue.nom,
        pseudo: c.vue.pseudo,
        bloquee: c.brut['blockedByMe'] == true,
        autreId: c.autre['id'] == null ? null : '${c.autre['id']}',
      ),
    );

/// Ouvre (ou crée) la conversation avec [personne] (`id`, nom, `user_type`).
Future<void> demarrerConversation(BuildContext context, Map<String, dynamic> personne) async {
  final s = SessionScope.of(context);
  try {
    final r = await s.api.post('/api/messages/conversations/init', {
      'userId1': s.id,
      'type1': s.role,
      'userId2': personne['id'] ?? personne['uid'],
      'type2': personne['user_type'] ?? personne['author_type'] ?? personne['type'] ?? 'student',
    });
    if (!context.mounted) return;
    final nom = displayName(personne).trim().isEmpty ? '${personne['name'] ?? 'Membre'}' : displayName(personne);
    final pseudo = '${personne['username'] ?? ''}';
    await _ouvrir(context, ConversationEnDirect(conversationId: '${r['conversationId'] ?? r['id']}', nom: nom, pseudo: pseudo.isEmpty ? null : '@$pseudo', autreId: '${personne['id'] ?? personne['uid']}'));
  } catch (e) {
    if (context.mounted) showError(context, e);
  }
}

/// Conversation existante ouverte depuis une notification.
Widget conversationDepuisApi(BuildContext context, Map<String, dynamic> ligne) {
  final c = _conversationDe(SessionScope.of(context), ligne);
  return Scaffold(body: ConversationEnDirect(conversationId: c.vue.id, nom: c.vue.nom, pseudo: c.vue.pseudo, bloquee: ligne['blockedByMe'] == true, autreId: c.autre['id'] == null ? null : '${c.autre['id']}'));
}

// ───────────────────────────── Hub ─────────────────────────────

class MessagesEnDirect extends StatefulWidget {
  const MessagesEnDirect({super.key});
  @override
  State<MessagesEnDirect> createState() => _MessagesEnDirectState();
}

class _MessagesEnDirectState extends State<MessagesEnDirect> {
  late final Session _s = SessionScope.of(context);
  List<_Conv>? _convs;
  bool _erreur = false;
  StreamSubscription<EvenementTempsReel>? _direct;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_convs == null && !_erreur) _charger();
    _direct ??= _s.tempsReel.ecouter(['message:new'], (_) => _charger());
  }

  @override
  void dispose() {
    _direct?.cancel();
    super.dispose();
  }

  Future<void> _charger() async {
    setState(() => _erreur = false);
    try {
      final l = await _conversations(_s);
      if (mounted) setState(() => _convs = l);
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    }
  }

  Future<void> _apres(Future<void> f) async {
    await f;
    if (mounted) _charger();
  }

  @override
  Widget build(BuildContext context) {
    final convs = _convs ?? const <_Conv>[];
    final nonLus = convs.fold<int>(0, (t, c) => t + c.vue.nonLus);
    final recentes = convs.take(5).toList();
    return HubMessages(
      etat: _erreur
          ? EtatHub.erreur
          : _convs == null
              ? EtatHub.chargement
              : convs.isEmpty
                  ? EtatHub.vide
                  : EtatHub.activite,
      espaces: [
        EspaceHub(
          icone: YannIcons.bulle,
          titre: 'Conversations',
          description: 'Échangez directement avec vos contacts.',
          derniere: convs.isEmpty ? null : '${convs.first.vue.nom} : ${convs.first.vue.apercu}',
          nonLus: nonLus,
        ),
        const EspaceHub(icone: YannIcons.personnes, titre: 'Groupes privés', description: 'Discutez dans des espaces sur invitation.'),
        const EspaceHub(icone: YannIcons.boussole, titre: 'Communautés', description: 'Rejoignez des espaces autour de vos centres d’intérêt.'),
      ],
      activites: [
        for (final c in recentes) ActiviteHub(icone: YannIcons.bulle, type: 'Conversation', titre: c.vue.nom, message: c.vue.apercu, heure: c.vue.heure),
      ],
      onReessayer: _charger,
      onNouveau: () => _apres(_ouvrir(context, const NouveauMessageEnDirect())),
      onRecherche: () => _apres(_ouvrir(context, const ConversationsEnDirect(recherche: true))),
      onActivite: (i) => _apres(_ouvrirConversation(context, recentes[i])),
      onEspace: (i) => _apres(_ouvrir(
        context,
        switch (i) {
          0 => const ConversationsEnDirect(),
          1 => const GroupesEnDirect(),
          _ => const CommunautesEnDirect(),
        },
      )),
    );
  }
}

// ───────────────────────── Conversations ─────────────────────────

class ConversationsEnDirect extends StatefulWidget {
  const ConversationsEnDirect({super.key, this.recherche = false});
  final bool recherche;
  @override
  State<ConversationsEnDirect> createState() => _ConversationsEnDirectState();
}

class _ConversationsEnDirectState extends State<ConversationsEnDirect> {
  late final Session _s = SessionScope.of(context);
  final _champ = TextEditingController();
  List<_Conv>? _convs;
  bool _erreur = false;
  _Conv? _actions;
  StreamSubscription<EvenementTempsReel>? _direct;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_convs == null && !_erreur) _charger();
    _direct ??= _s.tempsReel.ecouter(['message:new'], (_) => _charger());
  }

  @override
  void dispose() {
    _direct?.cancel();
    _champ.dispose();
    super.dispose();
  }

  Future<void> _charger() async {
    setState(() => _erreur = false);
    try {
      final l = await _conversations(_s);
      if (mounted) setState(() => _convs = l);
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    }
  }

  Future<void> _action(ConversationVue v, String libelle) async {
    final c = _actions;
    setState(() => _actions = null);
    if (c == null || libelle != 'Supprimer') return;
    if (!await _confirmer(context, titre: 'Supprimer la conversation ?', texte: 'Elle sera retirée de votre liste.', action: 'Supprimer')) return;
    try {
      await _s.api.delete('/api/messages/conversations/${v.id}', _s.identity);
      if (mounted) setState(() => _convs?.remove(c));
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  @override
  Widget build(BuildContext context) {
    final q = _champ.text.trim().toLowerCase();
    final tous = _convs ?? const <_Conv>[];
    final l = q.isEmpty ? tous : tous.where((c) => c.vue.nom.toLowerCase().contains(q) || (c.vue.pseudo ?? '').toLowerCase().contains(q)).toList();
    return ConversationsScreen(
      etat: _erreur
          ? EtatConversations.erreur
          : _convs == null
              ? EtatConversations.chargement
              : tous.isEmpty
                  ? EtatConversations.vide
                  : l.isEmpty
                      ? EtatConversations.aucunResultat
                      : EtatConversations.liste,
      conversations: [for (final c in l) c.vue],
      controleur: _champ,
      onChanged: (_) => setState(() {}),
      actionsPour: _actions?.vue,
      onAction: _action,
      onRetour: () => Navigator.maybePop(context),
      onReessayer: _charger,
      onNouveau: () async {
        await _ouvrir(context, const NouveauMessageEnDirect());
        if (mounted) _charger();
      },
      onOuvrir: (v) async {
        await _ouvrirConversation(context, l.firstWhere((c) => c.vue.id == v.id));
        if (mounted) _charger();
      },
    );
  }
}

// ───────────────────────── Échange ─────────────────────────

/// Fond sombre d'une vidéo sans aperçu (PNG 1 × 1).
final _fondVideo = base64Decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMQEBACAABmADOIwFX+AAAAAElFTkSuQmCC');

/// Messages de l'API → bulles Figma, avec séparateurs de jour.
/// [distribue] : l'interlocuteur a reçu ce message (en ligne depuis) → ✓✓ ;
/// [nouveaux] : identifiants à faire apparaître avec une animation.
List<MessageVue> messagesDepuisApi(Session s, List<Map<String, dynamic>> lignes, {DateTime? maintenant, bool Function(Map<String, dynamic>)? distribue, Set<String> nouveaux = const {}}) {
  final n = maintenant ?? DateTime.now();
  final moiIds = {'${s.id}', '${s.user?['uid'] ?? ''}'}..remove('');
  final sortie = <MessageVue>[];
  String? jourPrecedent;
  for (final m in lignes) {
    final d = _date(m['created_at']);
    if (d != null) {
      final j = _jour(d, n);
      if (j != jourPrecedent) sortie.add(MessageVue.date(j));
      jourPrecedent = j;
    }
    final moi = moiIds.contains('${m['sender_id']}');
    final heure = d == null ? '' : '${_deux(d.hour)}:${_deux(d.minute)}';
    final contenu = '${m['content'] ?? ''}';
    final id = '${m['id'] ?? ''}';
    final etatLocal = m['_etat'];
    final statut = !moi
        ? 0
        : etatLocal == 'envoi'
            ? -1
            : etatLocal == 'echec'
                ? -2
                : m['read'] == true
                    ? 3
                    : (distribue?.call(m) ?? false)
                        ? 2
                        : 1;
    final progres = etatLocal == 'envoi' && m['media_type'] != 'text' ? (m['_progres'] as double? ?? 0) : null;
    final anime = nouveaux.contains(id);
    final apercu = m['_apercu'];
    sortie.add(switch (m['media_type']) {
      'image' => MessageVue.photo(apercu is ImageProvider ? apercu : CachedNetworkImageProvider(s.api.mediaUrl(contenu)), texte: '', heure: heure, moi: moi, id: id, statut: statut, progression: progres, anime: anime, hauteur: 220),
      'audio' => MessageVue.vocal(heure: heure, moi: moi, source: etatLocal == null ? s.api.mediaUrl(contenu) : null, id: id, statut: statut, progression: progres, anime: anime),
      'video' => MessageVue.photo(apercu is ImageProvider ? apercu : MemoryImage(_fondVideo), texte: '', heure: heure, moi: moi, id: id, statut: statut, progression: progres, anime: anime, hauteur: 200, video: s.api.mediaUrl(contenu)),
      'moment_reply' => MessageVue.texte(contenu, heure: heure, moi: moi, contexte: moi ? 'Vous avez répondu à son Moment' : 'A répondu à votre Moment', id: id, statut: statut, anime: anime),
      _ => MessageVue.texte(contenu, heure: heure, moi: moi, id: id, statut: statut, anime: anime),
    });
  }
  return sortie;
}

class ConversationEnDirect extends StatefulWidget {
  const ConversationEnDirect({super.key, required this.conversationId, required this.nom, this.pseudo, this.bloquee = false, this.intervalle = const Duration(seconds: 5), this.autreId});
  final String conversationId, nom;
  /// Identifiant de l'interlocuteur : ouvre son profil depuis l'en-tête.
  final String? autreId;
  final String? pseudo;
  final bool bloquee;
  final Duration intervalle;
  @override
  State<ConversationEnDirect> createState() => _ConversationEnDirectState();
}

class _ConversationEnDirectState extends State<ConversationEnDirect> {
  late final Session _s = SessionScope.of(context);
  final _champ = TextEditingController();
  final _defilement = ScrollController();
  AudioRecorder? _micro;
  Timer? _minuterie;
  StreamSubscription<EvenementTempsReel>? _direct;
  List<Map<String, dynamic>>? _lignes;
  bool _erreur = false, _echec = false, _enregistre = false, _lecture = false;
  late bool _bloquee = widget.bloquee;
  String? _brouillonEchoue;
  /// Messages en cours d'envoi (affichés tout de suite, avec progression).
  final _attente = <Map<String, dynamic>>[];
  /// Identifiants déjà affichés : les autres apparaissent avec une animation.
  Set<String>? _connus;
  final _nouveaux = <String>{};
  /// Présence de l'interlocuteur (coches ✓✓ « distribué »).
  bool _enLigne = false;
  int? _vuA;
  Timer? _presence;
  int _local = 0;
  /// « Est en train d'écrire… » (comme WhatsApp) : reçu en temps réel, s'efface seul.
  bool _ecrit = false;
  Timer? _finEcrit;
  DateTime _dernierSignal = DateTime(0);

  void _signalerSaisie() {
    if (_champ.text.trim().isEmpty) return;
    final t = DateTime.now();
    if (t.difference(_dernierSignal) < const Duration(seconds: 3)) return;
    _dernierSignal = t;
    _s.api.post('/api/messages/conversations/${widget.conversationId}/typing', {'active': true}).catchError((_) => null);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_lignes == null && !_lecture) {
      _charger();
      // Temps réel : nouveau message, message lu (coches bleues), message supprimé.
      _champ.addListener(_signalerSaisie);
      _direct = _s.tempsReel.ecouter(['message:new', 'message:read', 'message:deleted', 'message:typing'], (e) {
        if ('${e.donnees['conversationId']}' != widget.conversationId) return;
        if (e.type == 'message:typing') {
          _finEcrit?.cancel();
          final actif = e.donnees['active'] != false;
          if (mounted) setState(() => _ecrit = actif);
          if (actif) {
            _finEcrit = Timer(const Duration(seconds: 6), () {
              if (mounted) setState(() => _ecrit = false);
            });
          }
          return;
        }
        if (e.type == 'message:new' && _ecrit) {
          _finEcrit?.cancel();
          setState(() => _ecrit = false);
        }
        _charger();
        if (e.type == 'message:new') _lirePresence();
      });
      _minuterie = Timer.periodic(widget.intervalle * 6, (_) => _charger());
      _lirePresence();
      _presence = Timer.periodic(const Duration(seconds: 20), (_) => _lirePresence());
    }
  }

  Future<void> _lirePresence() async {
    final autre = widget.autreId;
    if (autre == null || autre.isEmpty) return;
    try {
      final r = await _s.api.get('/api/realtime/presence', {'ids': autre}) as Map;
      final p = r[autre] as Map?;
      if (!mounted || p == null) return;
      setState(() {
        _enLigne = p['online'] == true;
        _vuA = (p['lastSeen'] as num?)?.toInt();
      });
    } catch (_) {}
  }

  bool _distribue(Map<String, dynamic> m) {
    if (_enLigne) return true;
    final d = _date(m['created_at']);
    return d != null && _vuA != null && _vuA! >= d.millisecondsSinceEpoch;
  }

  @override
  void dispose() {
    _direct?.cancel();
    _minuterie?.cancel();
    _presence?.cancel();
    _finEcrit?.cancel();
    _champ.dispose();
    _defilement.dispose();
    _micro?.dispose();
    super.dispose();
  }

  void _versLeBas() => WidgetsBinding.instance.addPostFrameCallback((_) {
        if (_defilement.hasClients) _defilement.jumpTo(_defilement.position.maxScrollExtent);
      });

  Future<void> _charger() async {
    if (_lecture) return;
    _lecture = true;
    try {
      await BoiteEnvoi.instance.vider(_s.api);
      final l = rows(await _s.api.get('/api/messages/messages/${widget.conversationId}'));
      if (!mounted) return;
      final change = l.length != (_lignes?.length ?? -1);
      final ids = {for (final m in l) '${m['id']}'};
      setState(() {
        // Union G-Set : les bulles confirmées par le serveur disparaissent, celles d'avant
        // un redémarrage de l'app (encore en boîte d'envoi) réapparaissent.
        final confirmes = {for (final x in l) if (x['client_id'] != null) '${x['client_id']}'};
        _attente.removeWhere((a) => a['client_id'] != null && confirmes.contains('${a['client_id']}'));
        final presents = {for (final a in _attente) '${a['client_id']}'};
        for (final h in BoiteEnvoi.instance.pour(widget.conversationId)) {
          if (!confirmes.contains(h.clientId) && !presents.contains(h.clientId)) _attente.add(h.enBulle());
        }
        final connus = _connus;
        if (connus == null) {
          _connus = ids;
        } else {
          _nouveaux.addAll(ids.difference(connus));
          connus.addAll(ids);
        }
        _lignes = l;
        _erreur = false;
      });
      if (change) _versLeBas();
    } catch (_) {
      if (mounted && _lignes == null) setState(() => _erreur = true);
    } finally {
      _lecture = false;
    }
  }

  /// Ajoute un message « en cours d'envoi » visible tout de suite (horloge, progression).
  Map<String, dynamic> _enAttente(String type, String contenu, {ImageProvider? apercu}) {
    final m = <String, dynamic>{
      'id': 'local-${_local++}',
      'sender_id': _s.id,
      'content': contenu,
      'media_type': type,
      'created_at': DateTime.now().toUtc().toIso8601String(),
      '_etat': 'envoi',
      '_progres': 0.0,
      if (apercu != null) '_apercu': apercu,
    };
    setState(() {
      _attente.add(m);
      _nouveaux.add('${m['id']}');
    });
    _versLeBas();
    return m;
  }

  Future<void> _envoyer({String? contenu, String type = 'text', Map<String, dynamic>? attente}) async {
    if (_bloquee) return;
    final texte = (contenu ?? _champ.text).trim();
    if (texte.isEmpty) return;
    if (contenu == null) _champ.clear();
    final m = attente ?? _enAttente(type, texte);
    setState(() => _echec = false);
    try {
      // Boîte d'envoi CRDT : identifiant choisi ici, renvoi sans doublon après une coupure.
      final hl = await BoiteEnvoi.instance.preparer(conversationId: widget.conversationId, senderId: '${_s.id}', senderType: _s.role, contenu: texte, type: type);
      m['client_id'] = hl.clientId;
      final r = await BoiteEnvoi.instance.envoyer(_s.api, hl);
      if (r == null) {
        // Hors ligne : la bulle garde son horloge ; le message part tout seul au retour du réseau.
        if (mounted) setState(() => m['_etat'] = 'envoi');
        return;
      }
      _brouillonEchoue = null;
      // Le vrai message remplace la bulle provisoire sans rejouer l'animation.
      final id = r is Map ? '${r['id'] ?? (r['message'] is Map ? r['message']['id'] : '')}' : '';
      if (id.isNotEmpty) _connus?.add(id);
      await _charger();
      if (mounted) setState(() => _attente.remove(m));
    } catch (_) {
      if (mounted) {
        setState(() {
          m['_etat'] = 'echec';
          _echec = true;
          _brouillonEchoue = type == 'text' ? texte : null;
        });
      }
    }
  }

  /// Envoi d'une pièce jointe : bulle visible tout de suite avec sa progression.
  Future<void> _envoyerFichier(Uint8List octets, String nom, String type, {String? mime, ImageProvider? apercu, String route = 'post'}) async {
    final m = _enAttente(type, '', apercu: apercu);
    var dernier = DateTime(0);
    try {
      final r = await _s.api.upload(octets, nom, mime: mime, type: route, progression: (p) {
        final t = DateTime.now();
        if (p < 1 && t.difference(dernier).inMilliseconds < 120) return;
        dernier = t;
        if (mounted) setState(() => m['_progres'] = p * .95);
      });
      if (!mounted) return;
      await _envoyer(contenu: '${r['url']}', type: type == 'image' || type == 'audio' ? type : '${r['type'] ?? type}', attente: m);
    } catch (e) {
      if (mounted) {
        setState(() => m['_etat'] = 'echec');
        showError(context, e);
      }
    }
  }

  /// Appui long sur une bulle : copier, partager, supprimer (ses propres messages).
  Future<void> _optionsMessage(MessageVue v) async {
    final id = v.id;
    if (id == null || id.startsWith('local-')) return;
    final ligne = (_lignes ?? const []).firstWhere((m) => '${m['id']}' == id, orElse: () => const {});
    final contenu = '${ligne['content'] ?? ''}';
    final type = '${ligne['media_type'] ?? 'text'}';
    final moi = v.moi;
    final choix = await _panneau<String>(
      context,
      (c) => PanneauLignes(titre: 'Message', lignes: [
        if (type == 'text' || type == 'moment_reply') LigneAction('Copier', YannIcons.copier, onTap: () => Navigator.pop(c, 'copier')),
        LigneAction('Partager', YannIcons.partagerSysteme, onTap: () => Navigator.pop(c, 'partager')),
        if (moi) LigneAction('Supprimer', YannIcons.poubelle, danger: true, onTap: () => Navigator.pop(c, 'supprimer')),
      ]),
    );
    if (!mounted || choix == null) return;
    final texte = type == 'text' || type == 'moment_reply' ? contenu : _s.api.mediaUrl(contenu);
    switch (choix) {
      case 'copier':
        await Clipboard.setData(ClipboardData(text: texte));
        if (mounted) showMessage(context, 'Message copié');
      case 'partager':
        await SharePlus.instance.share(ShareParams(text: texte));
      case 'supprimer':
        if (!await _confirmer(context, titre: 'Supprimer ce message ?', texte: 'Il sera supprimé pour tout le monde.', action: 'Supprimer')) return;
        try {
          await _s.api.delete('/api/messages/message/$id', {..._s.identity, 'userId': _s.id});
          await _charger();
        } catch (e) {
          if (mounted) showError(context, e);
        }
    }
  }

  void _ouvrirMedia(MessageVue v) {
    final video = v.video;
    final image = v.image;
    Navigator.of(context).push(MaterialPageRoute<void>(
      builder: (_) => Scaffold(
        backgroundColor: Colors.black,
        appBar: AppBar(backgroundColor: Colors.black, foregroundColor: Colors.white),
        body: Center(
          child: video != null
              ? MediaView(source: video, type: 'video', active: true)
              : (image == null ? const SizedBox() : InteractiveViewer(child: Image(image: image))),
        ),
      ),
    ));
  }

  Future<void> _piece([String? direct]) async {
    final choix = direct ?? await _panneau<String>(
      context,
      (c) => PanneauLignes(titre: 'Ajouter', lignes: [
        LigneAction('Photo de la galerie', YannIcons.image, onTap: () => Navigator.pop(c, 'galerie')),
        LigneAction('Prendre une photo', YannIcons.appareilPhoto, onTap: () => Navigator.pop(c, 'camera')),
        LigneAction('Vidéo', YannIcons.video, onTap: () => Navigator.pop(c, 'video')),
      ]),
    );
    if (choix == null) return;
    try {
      final p = ImagePicker();
      final f = choix == 'video' ? await p.pickVideo(source: ImageSource.gallery) : await p.pickImage(source: choix == 'camera' ? ImageSource.camera : ImageSource.gallery);
      if (f == null) return;
      final octets = await f.readAsBytes();
      if (!mounted) return;
      final video = choix == 'video';
      await _envoyerFichier(octets, f.name, video ? 'video' : 'image', mime: f.mimeType, apercu: video ? null : MemoryImage(octets));
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  Future<void> _vocal() async {
    final micro = _micro ??= AudioRecorder();
    try {
      if (_enregistre) {
        final chemin = await micro.stop();
        if (!mounted) return;
        setState(() => _enregistre = false);
        if (chemin == null) return;
        await _envoyerFichier(await XFile(chemin).readAsBytes(), kIsWeb ? 'message.webm' : 'message.m4a', 'audio', route: 'audio');
        return;
      }
      if (!await micro.hasPermission()) {
        if (mounted) showMessage(context, 'Autorisez le microphone pour enregistrer un message vocal.');
        return;
      }
      final chemin = kIsWeb ? 'message.webm' : '${(await getTemporaryDirectory()).path}/yann-vocal-${DateTime.now().millisecondsSinceEpoch}.m4a';
      await micro.start(RecordConfig(encoder: kIsWeb ? AudioEncoder.opus : AudioEncoder.aacLc), path: chemin);
      if (mounted) setState(() => _enregistre = true);
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  Future<void> _menu() async {
    final choix = await _panneau<String>(
      context,
      (c) => PanneauLignes(titre: widget.nom, lignes: [
        LigneAction(_bloquee ? 'Débloquer ce contact' : 'Bloquer ce contact', YannIcons.cadenas, onTap: () => Navigator.pop(c, 'bloquer')),
        LigneAction('Supprimer la conversation', YannIcons.poubelle, danger: true, onTap: () => Navigator.pop(c, 'supprimer')),
      ]),
    );
    if (!mounted || choix == null) return;
    try {
      if (choix == 'bloquer') {
        if (!_bloquee &&
            !await _confirmer(context, titre: 'Bloquer ${widget.nom} ?', texte: 'Vous ne pourrez plus échanger de messages dans cette conversation.', action: 'Bloquer')) {
          return;
        }
        await _s.api.post('/api/messages/conversations/${widget.conversationId}/${_bloquee ? 'unblock' : 'block'}', _s.identity);
        if (mounted) setState(() => _bloquee = !_bloquee);
      } else if (await _confirmer(context, titre: 'Supprimer la conversation ?', texte: 'Elle sera retirée de votre liste.', action: 'Supprimer')) {
        await _s.api.delete('/api/messages/conversations/${widget.conversationId}', _s.identity);
        if (mounted) Navigator.maybePop(context);
      }
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  void _action(String a) {
    switch (a) {
      case 'envoyer':
        _envoyer();
      case 'piece':
        _piece();
      case 'camera':
        _piece('camera');
      case 'vocal':
        _vocal();
      case 'menu':
        _menu();
      case 'appel' || 'video':
        CentreAppels.lancer(context, conversationId: widget.conversationId, video: a == 'video', nom: widget.nom);
      case 'emoji':
        _champ.text += '🙂';
      case 'profil':
        final id = widget.autreId;
        if (id != null && id.isNotEmpty) Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => Scaffold(body: ProfilScreen(membreId: id))));
    }
  }

  @override
  Widget build(BuildContext context) {
    final lignes = _lignes;
    final prenom = widget.nom.split(' ').first;
    return ConversationScreen(
      nom: widget.nom,
      sousTitre: _ecrit ? 'est en train d’écrire…' : (_enLigne ? 'En ligne' : widget.pseudo),
      sousTitreActif: _ecrit,
      prenom: prenom,
      etat: _erreur ? EtatConversation.inaccessible : (lignes != null && lignes.isEmpty ? EtatConversation.vide : EtatConversation.echanges),
      inaccessible: _erreur ? ('Conversation indisponible', 'Elle n’a pas pu être chargée. Vérifiez votre connexion.', 'Retour aux conversations') : null,
      chargementAnciens: lignes == null && !_erreur,
      messages: lignes == null ? const [] : messagesDepuisApi(_s, [...lignes, ..._attente], distribue: _distribue, nouveaux: _nouveaux),
      composeur: _bloquee ? Composeur.bloque : Composeur.normal,
      controleur: _champ,
      defilement: _defilement,
      enregistrement: _enregistre,
      echec: _echec,
      onAppuiLongMessage: _optionsMessage,
      onOuvrirMedia: _ouvrirMedia,
      onReessayer: () => _envoyer(contenu: _brouillonEchoue),
      onRetour: () => Navigator.maybePop(context),
      onAction: _action,
    );
  }
}

// ───────────────────────── Nouveau message ─────────────────────────

class NouveauMessageEnDirect extends StatefulWidget {
  const NouveauMessageEnDirect({super.key});
  @override
  State<NouveauMessageEnDirect> createState() => _NouveauMessageEnDirectState();
}

class _NouveauMessageEnDirectState extends State<NouveauMessageEnDirect> {
  late final Session _s = SessionScope.of(context);
  final _champ = TextEditingController();
  final _bruts = <String, Map<String, dynamic>>{};
  List<PersonneVue>? _recents, _suivis;
  List<PersonneVue> _resultats = const [];
  bool _erreur = false, _recherche = false, _ouverture = false;
  String? _choisi;
  Timer? _attente;
  int _requete = 0;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_suivis == null && !_erreur) _charger();
  }

  @override
  void dispose() {
    _attente?.cancel();
    _champ.dispose();
    super.dispose();
  }

  PersonneVue _personne(Map<String, dynamic> m) {
    final p = personneDe(m);
    _bruts[p.id] = m;
    return PersonneVue(id: p.id, nom: p.nom, pseudo: p.pseudo, initiales: p.initiales, avatar: _image(_s, m['avatar_url'] ?? m['avatarUrl']));
  }

  Future<void> _charger() async {
    setState(() => _erreur = false);
    try {
      final r = await Future.wait([
        _s.api.get('/api/messages/conversations/${_s.id}'),
        _s.api.get('/api/social/profile/${_s.id}/following'),
      ]);
      if (!mounted) return;
      final recents = rows(r[0]).map((c) => _carte(c['otherParticipant'])).where((m) => m.isNotEmpty).take(3).map(_personne).toList();
      final ids = recents.map((p) => p.id).toSet();
      setState(() {
        _recents = recents;
        _suivis = rows(r[1]).map((m) => _carte(m['profile'] ?? m['following'] ?? m['user'] ?? m)).where((m) => m.isNotEmpty).map(_personne).where((p) => p.id.isNotEmpty && !ids.contains(p.id)).toList();
      });
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    }
  }

  void _saisie(String v) {
    _attente?.cancel();
    final q = v.trim();
    if (q.isEmpty) {
      setState(() => _recherche = false);
      return;
    }
    setState(() => _recherche = true);
    _attente = Timer(const Duration(milliseconds: 300), () async {
      final n = ++_requete;
      try {
        final r = rows(await _s.api.get('/api/social/search/users', {'q': q}), 'users').map(_personne).where((p) => p.id != '${_s.id}').toList();
        if (mounted && n == _requete) setState(() => _resultats = r);
      } catch (_) {
        if (mounted && n == _requete) setState(() => _resultats = const []);
      }
    });
  }

  Future<void> _ouvrirAvec(PersonneVue p) async {
    if (_ouverture) return;
    _ouverture = true;
    final m = _bruts[p.id] ?? const {};
    try {
      final r = await _s.api.post('/api/messages/conversations/init', {
        'userId1': _s.id,
        'type1': _s.role,
        'userId2': p.id,
        'type2': m['user_type'] ?? m['author_type'] ?? m['type'] ?? 'student',
      });
      if (!mounted) return;
      await Navigator.of(context).pushReplacement(MaterialPageRoute(
        builder: (_) => Scaffold(body: ConversationEnDirect(conversationId: '${r['conversationId'] ?? r['id']}', nom: p.nom, pseudo: p.pseudo.isEmpty ? null : p.pseudo, autreId: p.id)),
      ));
    } catch (e) {
      if (mounted) showError(context, e);
    } finally {
      _ouverture = false;
    }
  }

  @override
  Widget build(BuildContext context) {
    return NouveauMessage(
      etat: _erreur
          ? EtatNouveau.erreur
          : _suivis == null
              ? EtatNouveau.chargement
              : _recherche
                  ? (_resultats.isEmpty ? EtatNouveau.aucunResultat : EtatNouveau.recherche)
                  : EtatNouveau.contacts,
      recents: _recents ?? const [],
      suivis: _suivis ?? const [],
      resultats: _resultats,
      choisi: _choisi,
      controleur: _champ,
      onChanged: _saisie,
      onRetour: () => Navigator.maybePop(context),
      onReessayer: _charger,
      onChoisir: (p) => _recherche ? _ouvrirAvec(p) : setState(() => _choisi = _choisi == p.id ? null : p.id),
      onSuivant: () {
        final p = [...?_recents, ...?_suivis].where((p) => p.id == _choisi).firstOrNull;
        if (p != null) _ouvrirAvec(p);
      },
    );
  }
}

// ───────────────────────── Groupes et communautés ─────────────────────────

Map<String, dynamic> _groupe(Map<String, dynamic> g) => g['group'] is Map
    ? _carte(g['group'])
    : g['organization_groups'] is Map
        ? _carte(g['organization_groups'])
        : g;

String _membres(Map<String, dynamic> g) {
  final n = int.tryParse('${g['member_count'] ?? g['members_count'] ?? g['membersCount'] ?? ''}');
  return n == null ? '' : '$n membre${n > 1 ? 's' : ''}';
}

bool _prive(Map<String, dynamic> g) => g['type'] == 'closed' || g['type'] == 'private' || g['kind'] == 'private_group';

Future<List<Map<String, dynamic>>> _mesGroupes(Session s) async => rows(await s.api.get('/api/students/${s.id}/groups')).map(_groupe).where((g) => g['id'] != null).toList();

class GroupesEnDirect extends StatefulWidget {
  const GroupesEnDirect({super.key});
  @override
  State<GroupesEnDirect> createState() => _GroupesEnDirectState();
}

class _GroupesEnDirectState extends State<GroupesEnDirect> {
  late final Session _s = SessionScope.of(context);
  final _champ = TextEditingController();
  List<Map<String, dynamic>>? _groupes;
  bool _erreur = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_groupes == null && !_erreur) _charger();
  }

  @override
  void dispose() {
    _champ.dispose();
    super.dispose();
  }

  Future<void> _charger() async {
    setState(() => _erreur = false);
    try {
      final l = (await _mesGroupes(_s)).where(_prive).toList();
      if (mounted) setState(() => _groupes = l);
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    }
  }

  Future<void> _creer() async {
    await Navigator.of(context).push(MaterialPageRoute(builder: (_) => const ParcoursCreationGroupe()));
    if (mounted) _charger();
  }

  @override
  Widget build(BuildContext context) {
    final q = _champ.text.trim().toLowerCase();
    final tous = _groupes ?? const <Map<String, dynamic>>[];
    final l = q.isEmpty ? tous : tous.where((g) => '${g['name']}'.toLowerCase().contains(q)).toList();
    return GroupesScreen(
      etat: _erreur
          ? EtatGroupes.erreur
          : _groupes == null
              ? EtatGroupes.chargement
              : tous.isEmpty
                  ? EtatGroupes.vide
                  : l.isEmpty
                      ? EtatGroupes.aucunResultat
                      : EtatGroupes.liste,
      groupes: [
        for (final g in l)
          GroupeVue(nom: '${g['name'] ?? 'Groupe'}', apercu: '${g['description'] ?? ''}', membres: _membres(g), heure: heureCourte(g['updated_at'] ?? g['created_at']), image: _image(_s, g['avatar_url'])),
      ],
      controleur: _champ,
      onChanged: (_) => setState(() {}),
      onRetour: () => Navigator.maybePop(context),
      onReessayer: _charger,
      onCreer: _creer,
      onOuvrir: (v) async {
        final g = l.firstWhere((g) => '${g['name'] ?? 'Groupe'}' == v.nom);
        await _ouvrir(context, EspaceEnDirect(groupe: g));
        if (mounted) _charger();
      },
    );
  }
}

class CommunautesEnDirect extends StatefulWidget {
  const CommunautesEnDirect({super.key, this.onglet = 0});
  final int onglet;
  @override
  State<CommunautesEnDirect> createState() => _CommunautesEnDirectState();
}

class _CommunautesEnDirectState extends State<CommunautesEnDirect> {
  late final Session _s = SessionScope.of(context);
  final _champ = TextEditingController();
  List<Map<String, dynamic>>? _miennes, _publiques;
  bool _erreur = false;
  late int _onglet = widget.onglet;
  final _brut = <CommunauteVue, Map<String, dynamic>>{};
  final _rejointes = <String>{};

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_miennes == null && !_erreur) _charger();
  }

  @override
  void dispose() {
    _champ.dispose();
    super.dispose();
  }

  Future<void> _charger() async {
    setState(() => _erreur = false);
    try {
      final r = await Future.wait([_mesGroupes(_s), _s.api.get('/api/students/groups/public')]);
      final miennes = (r[0] as List<Map<String, dynamic>>).where((g) => !_prive(g)).toList();
      final ids = miennes.map((g) => '${g['id']}').toSet();
      if (mounted) {
        setState(() {
          _miennes = miennes;
          _publiques = rows(r[1]).map(_groupe).where((g) => g['id'] != null && !ids.contains('${g['id']}')).toList();
        });
      }
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    }
  }

  CommunauteVue _vue(Map<String, dynamic> g, {required bool membre}) {
    final v = CommunauteVue(
      nom: '${g['name'] ?? 'Communauté'}',
      type: '${g['category'] ?? 'Communauté publique'}',
      description: '${g['description'] ?? ''}',
      membres: _membres(g),
      avatar: _image(_s, g['avatar_url']),
      action: membre || _rejointes.contains('${g['id']}') ? 'Voir' : (g['join_policy'] == 'approval' ? 'Demander' : 'Rejoindre'),
    );
    _brut[v] = g;
    return v;
  }

  Future<void> _rejoindre(Map<String, dynamic> g) async {
    try {
      await _s.api.post('/api/groups/${g['id']}/join', _s.identity);
      if (!mounted) return;
      setState(() => _rejointes.add('${g['id']}'));
      showMessage(context, g['join_policy'] == 'approval' ? 'Demande envoyée.' : 'Vous avez rejoint ${g['name']}.');
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  Future<void> _voir(Map<String, dynamic> g) async {
    await _ouvrir(context, CommunauteEnDirect(groupe: g));
    if (mounted) _charger();
  }

  @override
  Widget build(BuildContext context) {
    _brut.clear();
    final q = _champ.text.trim().toLowerCase();
    bool garde(Map<String, dynamic> g) => q.isEmpty || '${g['name']} ${g['description'] ?? ''} ${g['category'] ?? ''}'.toLowerCase().contains(q);
    final miennes = (_miennes ?? const <Map<String, dynamic>>[]).where(garde).toList();
    final publiques = (_publiques ?? const <Map<String, dynamic>>[]).where(garde).toList();
    final liste = _onglet == 0 ? miennes : publiques;
    final aucune = _onglet == 0 && (_miennes?.isEmpty ?? false) && q.isEmpty;
    return CommunautesScreen(
      etat: _erreur
          ? EtatCommunautes.erreur
          : _miennes == null
              ? EtatCommunautes.chargement
              : aucune
                  ? EtatCommunautes.aucune
                  : liste.isEmpty
                      ? EtatCommunautes.aucunResultat
                      : EtatCommunautes.liste,
      onglet: _onglet,
      communautes: [for (final g in liste) _vue(g, membre: _onglet == 0)],
      decouvrir: [for (final g in publiques.take(3)) _vue(g, membre: false)],
      controleur: _champ,
      onChanged: (_) => setState(() {}),
      onOnglet: (i) => setState(() => _onglet = i),
      onRetour: () => Navigator.maybePop(context),
      onReessayer: _charger,
      onCreer: () async {
        await Navigator.of(context).push(MaterialPageRoute(builder: (_) => const ParcoursCreationCommunaute()));
        if (mounted) _charger();
      },
      onOuvrir: (v) {
        final g = _brut[v];
        if (g != null) _voir(g);
      },
      onAction: (v) {
        final g = _brut[v];
        if (g == null) return;
        v.action == 'Voir' ? _voir(g) : _rejoindre(g);
      },
    );
  }
}

/// Discussion d'un groupe privé ou d'une communauté : les publications du flux
/// du groupe affichées en séries de messages.
class EspaceEnDirect extends StatefulWidget {
  const EspaceEnDirect({super.key, required this.groupe});
  final Map<String, dynamic> groupe;
  @override
  State<EspaceEnDirect> createState() => _EspaceEnDirectState();
}

class _EspaceEnDirectState extends State<EspaceEnDirect> with _OptionsGroupe {
  @override
  late final Session _s = SessionScope.of(context);
  final _champ = TextEditingController();
  final _defilement = ScrollController();
  List<Map<String, dynamic>>? _posts;
  bool _erreur = false, _envoi = false, _echec = false, _lecture = false;
  AudioRecorder? _micro;
  bool _enregistre = false;
  Timer? _minuterie;
  StreamSubscription<EvenementTempsReel>? _direct;

  @override
  String get _id => '${widget.groupe['id']}';

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_minuterie == null) {
      _charger();
      _direct = _s.tempsReel.ecouter(['group:post', 'group:typing'], (e) {
        if ('${e.donnees['groupId']}' != _id) return;
        if (e.type == 'group:typing') return _quelquUnEcrit('${e.donnees['name'] ?? ''}');
        _charger();
      });
      _champ.addListener(() => _signalerSaisie(_champ.text));
      _minuterie = Timer.periodic(const Duration(seconds: 45), (_) => _charger());
    }
  }

  @override
  void dispose() {
    _direct?.cancel();
    _minuterie?.cancel();
    _finEcrit?.cancel();
    _micro?.dispose();
    _champ.dispose();
    _defilement.dispose();
    super.dispose();
  }

  @override
  Future<void> _charger() async {
    if (_lecture) return;
    _lecture = true;
    try {
      // Le flux arrive du plus récent au plus ancien.
      final l = rows(await _s.api.get('/api/students/${_s.id}/groups/$_id/feed')).reversed.toList();
      if (!mounted) return;
      final change = l.length != (_posts?.length ?? -1);
      setState(() {
        _posts = l;
        _erreur = false;
      });
      if (change) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (_defilement.hasClients) _defilement.jumpTo(_defilement.position.maxScrollExtent);
        });
      }
    } catch (_) {
      if (mounted && _posts == null) setState(() => _erreur = true);
    } finally {
      _lecture = false;
    }
  }

  /// Pièce jointe dans un espace : photo, vidéo ou message vocal.
  Future<void> _envoyerMedia(Uint8List octets, String nom, String type, {String? mime, String route = 'post'}) async {
    setState(() => _envoi = true);
    try {
      final r = await _s.api.upload(octets, nom, mime: mime, type: route);
      await _s.api.post('/api/students/${_s.id}/groups/$_id/feed', {'content': '', 'postType': type, 'resourceUrl': '${r['url']}'});
      await _charger();
    } catch (e) {
      if (mounted) showError(context, e);
    } finally {
      if (mounted) setState(() => _envoi = false);
    }
  }

  Future<void> _pieceEspace([String? direct]) async {
    final choix = direct ?? await _panneau<String>(
      context,
      (c) => PanneauLignes(titre: 'Ajouter', lignes: [
        LigneAction('Photo de la galerie', YannIcons.image, onTap: () => Navigator.pop(c, 'galerie')),
        LigneAction('Prendre une photo', YannIcons.appareilPhoto, onTap: () => Navigator.pop(c, 'camera')),
        LigneAction('Vidéo', YannIcons.video, onTap: () => Navigator.pop(c, 'video')),
      ]),
    );
    if (choix == null) return;
    try {
      final p = ImagePicker();
      final f = choix == 'video' ? await p.pickVideo(source: ImageSource.gallery) : await p.pickImage(source: choix == 'camera' ? ImageSource.camera : ImageSource.gallery, maxWidth: 2048, imageQuality: 82);
      if (f == null || !mounted) return;
      await _envoyerMedia(await f.readAsBytes(), f.name, choix == 'video' ? 'video' : 'image', mime: f.mimeType);
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  Future<void> _vocalEspace() async {
    final micro = _micro ??= AudioRecorder();
    try {
      if (_enregistre) {
        final chemin = await micro.stop();
        if (!mounted) return;
        setState(() => _enregistre = false);
        if (chemin == null) return;
        await _envoyerMedia(await XFile(chemin).readAsBytes(), kIsWeb ? 'message.webm' : 'message.m4a', 'audio', route: 'audio');
        return;
      }
      if (!await micro.hasPermission()) {
        if (mounted) showMessage(context, 'Autorisez le microphone pour enregistrer un message vocal.');
        return;
      }
      final chemin = kIsWeb ? 'message.webm' : '${(await getTemporaryDirectory()).path}/yann-vocal-${DateTime.now().millisecondsSinceEpoch}.m4a';
      await micro.start(RecordConfig(encoder: kIsWeb ? AudioEncoder.opus : AudioEncoder.aacLc), path: chemin);
      if (mounted) setState(() => _enregistre = true);
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  void _ouvrirMediaEspace(MessageVue v) {
    final video = v.video;
    final image = v.image;
    Navigator.of(context).push(MaterialPageRoute<void>(
      builder: (_) => Scaffold(
        backgroundColor: Colors.black,
        appBar: AppBar(backgroundColor: Colors.black, foregroundColor: Colors.white),
        body: Center(child: video != null ? MediaView(source: video, type: 'video', active: true) : (image == null ? const SizedBox() : InteractiveViewer(child: Image(image: image)))),
      ),
    ));
  }

  Future<void> _envoyer() async {
    final t = _champ.text.trim();
    if (t.isEmpty || _envoi) return;
    setState(() {
      _envoi = true;
      _echec = false;
    });
    try {
      await _s.api.post('/api/students/${_s.id}/groups/$_id/feed', {'content': t});
      _champ.clear();
      await _charger();
    } catch (_) {
      if (mounted) setState(() => _echec = true);
    } finally {
      if (mounted) setState(() => _envoi = false);
    }
  }

  Future<void> _menu() async {
    final choix = await _panneau<String>(
      context,
      (c) => PanneauLignes(titre: '${widget.groupe['name'] ?? ''}', lignes: [
        LigneAction('Membres', YannIcons.personnes, onTap: () => Navigator.pop(c, 'membres')),
        LigneAction('Paramètres du groupe', YannIcons.reglages, onTap: () => Navigator.pop(c, 'parametres')),
        LigneAction('Quitter', YannIcons.deconnexion, danger: true, onTap: () => Navigator.pop(c, 'quitter')),
      ]),
    );
    if (!mounted) return;
    if (choix == 'membres' || choix == 'parametres') {
      await Navigator.of(context).push(MaterialPageRoute<void>(
        builder: (_) => Scaffold(
          body: choix == 'membres'
              ? MembresEspaceEnDirect(groupeId: _id, nom: '${widget.groupe['name'] ?? ''}')
              : ReglagesEspaceEnDirect(groupeId: _id, communaute: false),
        ),
      ));
      return;
    }
    if (choix != 'quitter') return;
    if (!await _confirmer(context, titre: 'Quitter ${widget.groupe['name'] ?? 'cet espace'} ?', texte: 'Vous ne verrez plus ses échanges.', action: 'Quitter')) return;
    try {
      await _s.api.delete('/api/groups/$_id/membership');
      if (mounted) Navigator.maybePop(context);
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  List<MessageVue> _messages() {
    final n = DateTime.now();
    final moi = {'${_s.id}', '${_s.user?['uid'] ?? ''}'};
    final sortie = <MessageVue>[];
    String? jour;
    for (final p in _posts ?? const <Map<String, dynamic>>[]) {
      final d = _date(p['created_at']);
      if (d != null && _jour(d, n) != jour) sortie.add(MessageVue.date(jour = _jour(d, n)));
      final auteur = _carte(p['student_author']).isNotEmpty ? _carte(p['student_author']) : _carte(p['org_author']);
      final nom = auteur['name'] != null ? '${auteur['name']}' : displayName(auteur);
      final heure = d == null ? '' : '${_deux(d.hour)}:${_deux(d.minute)}';
      final mien = moi.contains('${p['author_id']}');
      final url = '${p['resource_url'] ?? ''}';
      final ident = '${p['id'] ?? ''}';
      final bulle = switch (url.isEmpty ? 'text' : '${p['post_type'] ?? 'text'}') {
        'image' => MessageVue.photo(CachedNetworkImageProvider(_s.api.mediaUrl(url)), texte: '${p['content'] ?? ''}', heure: heure, moi: mien, id: ident, hauteur: 220),
        'video' => MessageVue.photo(MemoryImage(_fondVideo), texte: '${p['content'] ?? ''}', heure: heure, moi: mien, id: ident, hauteur: 200, video: _s.api.mediaUrl(url)),
        'audio' => MessageVue.vocal(heure: heure, moi: mien, auteur: mien ? null : nom, source: _s.api.mediaUrl(url), id: ident),
        _ => MessageVue.texte('${p['content'] ?? ''}', heure: heure, moi: mien, auteur: mien ? null : nom, id: ident),
      };
      sortie.add(mien ? bulle : MessageVue.serie([bulle], avatar: _image(_s, auteur['avatar_url'] ?? auteur['logo_url']), initiales: _initiales(nom)));
    }
    return sortie;
  }

  @override
  Widget build(BuildContext context) {
    final g = widget.groupe;
    final posts = _posts;
    return ConversationScreen(
      nom: '${g['name'] ?? 'Groupe'}',
      sousTitre: _ecrit != null ? '$_ecrit est en train d’écrire…' : (_membres(g).isEmpty ? null : _membres(g)),
      sousTitreActif: _ecrit != null,
      onAppuiLongMessage: (v) => _optionsGroupe(v.id, v.texte, v.moi),
      onOuvrirMedia: _ouvrirMediaEspace,
      enregistrement: _enregistre,
      groupe: true,
      appels: !_erreur,
      etat: _erreur ? EtatConversation.inaccessible : (posts != null && posts.isEmpty ? EtatConversation.vide : EtatConversation.echanges),
      vide: (YannIcons.personnes, 'Lancez la discussion', 'Le premier message donnera le ton de cet espace.'),
      inaccessible: _erreur ? ('Espace indisponible', 'Vous n’avez pas accès à cet espace ou il n’a pas pu être chargé.', 'Retour') : null,
      chargementAnciens: posts == null && !_erreur,
      messages: _messages(),
      controleur: _champ,
      defilement: _defilement,
      echec: _echec,
      onReessayer: _envoyer,
      onRetour: () => Navigator.maybePop(context),
      onAction: (a) => switch (a) {
        'envoyer' => _envoyer(),
        'menu' => _menu(),
        'emoji' => _champ.text += '🙂',
        'appel' || 'video' => CentreAppels.lancer(context, groupeId: _id, video: a == 'video', nom: '${g['name'] ?? 'Groupe'}', avatar: '${g['avatar_url'] ?? ''}'),
        'piece' || 'photo' || 'document' => _pieceEspace(),
        'camera' => _pieceEspace('camera'),
        'vocal' => _vocalEspace(),
        'profil' => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => Scaffold(body: MembresEspaceEnDirect(groupeId: _id, nom: '${g['name'] ?? ''}')))),
        _ => null,
      },
    );
  }
}

/// Fil d'une communauté (Figma 56) : publications du groupe, publier, infos,
/// règles, recherche, rejoindre et quitter.
class CommunauteEnDirect extends StatefulWidget {
  const CommunauteEnDirect({super.key, required this.groupe});
  final Map<String, dynamic> groupe;
  @override
  State<CommunauteEnDirect> createState() => _CommunauteEnDirectState();
}

class _CommunauteEnDirectState extends State<CommunauteEnDirect> with _OptionsGroupe {
  @override
  late final Session _s = SessionScope.of(context);
  late Map<String, dynamic> _g = widget.groupe;
  final _recherche = TextEditingController();
  List<Map<String, dynamic>>? _posts;
  bool _erreur = false, _cherche = false;
  int _onglet = 0;
  StreamSubscription<EvenementTempsReel>? _direct;

  @override
  String get _id => '${widget.groupe['id']}';
  String? get _role => _g['myRole'] as String?;
  bool get _membre => _role != null && _g['myStatus'] != 'pending';
  bool get _peutPublier => _membre && (_g['whoCanPost'] != 'admin' || ['owner', 'admin', 'moderator'].contains(_role));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_posts == null && !_erreur) _charger();
    _direct ??= _s.tempsReel.ecouter(['group:post'], (e) {
      if ('${e.donnees['groupId']}' == _id) _charger();
    });
  }

  @override
  void dispose() {
    _direct?.cancel();
    _recherche.dispose();
    super.dispose();
  }

  @override
  Future<void> _charger() async {
    setState(() => _erreur = false);
    try {
      final g = _carte(await _s.api.get('/api/groups/$_id'));
      if (g.isNotEmpty) _g = {...widget.groupe, ...g};
      List<Map<String, dynamic>> posts = const [];
      if (_membre || _g['type'] != 'closed') {
        try {
          posts = rows(await _s.api.get('/api/students/${_s.id}/groups/$_id/feed'));
        } catch (_) {
          if (_membre) rethrow;
        }
      }
      if (mounted) setState(() => _posts = posts);
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    }
  }

  PublicationVue _vue(Map<String, dynamic> p) {
    final a = _carte(p['student_author']).isNotEmpty ? _carte(p['student_author']) : _carte(p['org_author']);
    final nom = a['name'] != null ? '${a['name']}' : (displayName(a).trim().isEmpty ? 'Membre' : displayName(a));
    return PublicationVue(
      id: '${p['id']}',
      nom: nom,
      pseudo: '',
      date: heureCourte(p['created_at']),
      format: FormatPublication.texte,
      texte: '${p['content'] ?? ''}',
      initiales: _initiales(nom),
      avatar: _image(_s, a['avatar_url'] ?? a['logo_url']),
    );
  }

  Future<void> _rejoindre() async {
    try {
      final r = _carte(await _s.api.post('/api/groups/$_id/join', _s.identity));
      if (!mounted) return;
      showMessage(context, r['status'] == 'pending' || _g['joinPolicy'] == 'approval' ? 'Demande envoyée.' : 'Bienvenue dans ${_g['name']}.');
      _charger();
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  Future<void> _publier() async {
    final texte = await _panneau<String>(context, (c) => const _SaisiePublication());
    if (texte == null || texte.isEmpty) return;
    try {
      await _s.api.post('/api/students/${_s.id}/groups/$_id/feed', {'content': texte});
      if (mounted) _charger();
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  Future<void> _infos() async {
    final regles = [for (final r in (_g['rules'] as List? ?? const [])) '$r'];
    final choix = await _panneau<String>(
      context,
      (c) => ConstrainedBox(
        constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(c).height * 0.8),
        child: SingleChildScrollView(
          child: PanneauLignes(titre: '${_g['name'] ?? 'Communauté'}', lignes: [
            if ('${_g['description'] ?? ''}'.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: EncadreInfo('${_g['description']}')),
            for (final (i, r) in regles.indexed) Padding(padding: const EdgeInsets.only(top: 8), child: CarteRegle(titre: 'Règle ${i + 1}', description: r)),
            if (_membre) LigneAction('Membres', YannIcons.personnes, info: '${_g['membersCount'] ?? 0} membres', onTap: () => Navigator.pop(c, 'membres')),
            if (['owner', 'moderator'].contains(_role)) LigneAction('Paramètres de la communauté', YannIcons.reglages, onTap: () => Navigator.pop(c, 'parametres')),
            if (_membre) LigneAction('Quitter la communauté', YannIcons.deconnexion, danger: true, onTap: () => Navigator.pop(c, 'quitter')),
          ]),
        ),
      ),
    );
    if (!mounted) return;
    if (choix == 'membres' || choix == 'parametres') {
      await Navigator.of(context).push(MaterialPageRoute<void>(
        builder: (_) => Scaffold(
          body: choix == 'membres' ? MembresEspaceEnDirect(groupeId: _id, nom: '${_g['name'] ?? ''}') : ReglagesEspaceEnDirect(groupeId: _id),
        ),
      ));
      if (mounted) _charger();
      return;
    }
    if (choix != 'quitter') return;
    if (!await _confirmer(context, titre: 'Quitter ${_g['name'] ?? 'la communauté'} ?', texte: 'Vous ne verrez plus ses publications dans votre liste.', action: 'Quitter')) return;
    try {
      await _s.api.delete('/api/groups/$_id/membership');
      if (mounted) Navigator.maybePop(context);
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  @override
  Widget build(BuildContext context) {
    final q = _recherche.text.trim().toLowerCase();
    var posts = [...?_posts];
    if (_onglet == 1) {
      int score(Map<String, dynamic> p) => int.tryParse('${p['likes_count'] ?? p['likes'] ?? 0}') ?? 0;
      posts.sort((a, b) => score(b).compareTo(score(a)));
    }
    if (q.isNotEmpty) posts = posts.where((p) => '${p['content']}'.toLowerCase().contains(q)).toList();
    final membres = int.tryParse('${_g['membersCount'] ?? ''}');
    return FilCommunaute(
      nom: '${_g['name'] ?? 'Communauté'}',
      details: [
        if (membres != null) '$membres membre${membres > 1 ? 's' : ''}',
        if (_g['category'] != null) '${_g['category']}',
      ].join(' · '),
      image: _image(_s, _g['avatarUrl'] ?? _g['avatar_url']),
      etat: _erreur
          ? EtatFilCommunaute.erreur
          : _posts == null
              ? EtatFilCommunaute.chargement
              : posts.isEmpty && q.isEmpty
                  ? EtatFilCommunaute.vide
                  : EtatFilCommunaute.publications,
      texteVide: _membre ? 'Aucune publication pour le moment. Partagez la première.' : 'Rejoignez la communauté pour voir et partager des publications.',
      publications: [for (final p in posts) _vue(p)],
      peutPublier: _peutPublier,
      onglet: _onglet,
      onOnglet: (i) => setState(() => _onglet = i),
      onOptions: (p) {
        final brut = (_posts ?? const <Map<String, dynamic>>[]).firstWhere((x) => '${x['id']}' == p.id, orElse: () => const {});
        final moi = {'${_s.id}', '${_s.user?['uid'] ?? ''}'};
        _optionsGroupe(p.id, '${brut['content'] ?? p.texte}', moi.contains('${brut['author_id']}'));
      },
      avantPublications: [
        if (_cherche) ChampMessages(texte: 'Rechercher dans la communauté', actif: true, controleur: _recherche, onChanged: (_) => setState(() {})),
        if (!_membre && _posts != null)
          _g['myStatus'] == 'pending'
              ? const EncadreInfo('Votre demande d’adhésion est en attente.')
              : BoutonInverse(_g['joinPolicy'] == 'approval' ? 'Demander à rejoindre' : 'Rejoindre', onTap: _rejoindre),
      ],
      onRetour: () => Navigator.maybePop(context),
      onReessayer: _charger,
      onPublier: _publier,
      onInfos: _infos,
      onRecherche: () => setState(() {
        _cherche = !_cherche;
        if (!_cherche) _recherche.clear();
      }),
    );
  }
}

class _SaisiePublication extends StatefulWidget {
  const _SaisiePublication();
  @override
  State<_SaisiePublication> createState() => _SaisiePublicationState();
}

class _SaisiePublicationState extends State<_SaisiePublication> {
  final _champ = TextEditingController();
  @override
  void dispose() {
    _champ.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
        child: PanneauLignes(titre: 'Nouvelle publication', lignes: [
          const SizedBox(height: 8),
          ChampMessages(texte: 'Partagez avec la communauté…', controleur: _champ, lignes: 5),
          const SizedBox(height: 12),
          BoutonInverse('Publier', onTap: () => Navigator.pop(context, _champ.text.trim())),
        ]),
      );
}


/// Appui long / ⋯ sur un message de groupe ou de communauté : Copier, Partager, Supprimer (le sien),
/// et « est en train d'écrire… » des autres membres.
mixin _OptionsGroupe<T extends StatefulWidget> on State<T> {
  Session get _s;
  String get _id;
  Future<void> _charger();
  String? _ecrit;
  Timer? _finEcrit;
  DateTime _dernierSignal = DateTime(0);

  void _signalerSaisie(String texte) {
    if (texte.trim().isEmpty) return;
    final t = DateTime.now();
    if (t.difference(_dernierSignal) < const Duration(seconds: 3)) return;
    _dernierSignal = t;
    _s.api.post('/api/students/${_s.id}/groups/$_id/typing', {}).catchError((_) => null);
  }

  void _quelquUnEcrit(String nom) {
    _finEcrit?.cancel();
    if (!mounted) return;
    setState(() => _ecrit = nom.isEmpty ? 'Quelqu’un' : nom.split(' ').first);
    _finEcrit = Timer(const Duration(seconds: 6), () {
      if (mounted) setState(() => _ecrit = null);
    });
  }

  Future<void> _optionsGroupe(String? id, String texte, bool moi) async {
    if (id == null || id.isEmpty) return;
    final choix = await _panneau<String>(
      context,
      (c) => PanneauLignes(titre: 'Message', lignes: [
        LigneAction('Copier', YannIcons.copier, onTap: () => Navigator.pop(c, 'copier')),
        LigneAction('Partager', YannIcons.partagerSysteme, onTap: () => Navigator.pop(c, 'partager')),
        if (moi) LigneAction('Supprimer', YannIcons.poubelle, danger: true, onTap: () => Navigator.pop(c, 'supprimer')),
      ]),
    );
    if (!mounted || choix == null) return;
    switch (choix) {
      case 'copier':
        await Clipboard.setData(ClipboardData(text: texte));
        if (mounted) showMessage(context, 'Message copié');
      case 'partager':
        await SharePlus.instance.share(ShareParams(text: texte));
      case 'supprimer':
        if (!await _confirmer(context, titre: 'Supprimer ce message ?', texte: 'Il sera supprimé pour tous les membres.', action: 'Supprimer')) return;
        try {
          await _s.api.delete('/api/students/${_s.id}/groups/$_id/feed/$id');
          await _charger();
        } catch (e) {
          if (mounted) showError(context, e);
        }
    }
  }
}
