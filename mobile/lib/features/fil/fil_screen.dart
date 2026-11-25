// Figma 03A — 13 Fil d'actualité : fil, chargement, vide, erreur, création
// ouverte, publication enregistrée, informations ouvertes, republier,
// publication republiée, J'aime actif (sombre et clair) ; 14 Menu Brainet.
import 'dart:async';

import 'package:flutter/material.dart';

import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/pictos.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';

enum EtatFil { charge, chargement, vide, erreur }

enum SuperpositionFil { aucune, creation, menuBrainet, informations, republier }

enum ToastFil { aucun, enregistree, republiee }

/// Actions vers d'autres écrans (créées par l'accueil).
class NavigationFil {
  const NavigationFil({
    this.creer,
    this.notifications,
    this.parametres,
    this.favoris,
    this.badge,
    this.aide,
    this.regles,
    this.conditions,
    this.moment,
    this.publication,
    this.commentaires,
    this.partager,
    this.profil,
  });
  final void Function(String format)? creer;
  final VoidCallback? notifications, parametres, favoris, badge, aide, regles, conditions;
  final void Function(int index)? moment;
  final void Function(PublicationVue p)? publication, commentaires, partager, profil;
}

class FilScreen extends StatefulWidget {
  const FilScreen({
    super.key,
    this.etat,
    this.superposition = SuperpositionFil.aucune,
    this.toast = ToastFil.aucun,
    this.publications,
    this.moments,
    this.republiee,
    this.navigation = const NavigationFil(),
  });

  /// Pour les captures : état et données imposés (sinon chargés depuis l'API).
  final EtatFil? etat;
  final SuperpositionFil superposition;
  final ToastFil toast;
  final List<PublicationVue>? publications;
  final List<MomentApercu>? moments;
  /// Publication visée par « Republier » (captures).
  final int? republiee;
  final NavigationFil navigation;

  @override
  State<FilScreen> createState() => FilScreenState();
}

class FilScreenState extends State<FilScreen> {
  late EtatFil etat = widget.etat ?? EtatFil.chargement;
  late SuperpositionFil superposition = widget.superposition;
  late ToastFil toast = widget.toast;
  late List<PublicationVue> publications = widget.publications ?? const [];
  late List<MomentApercu> moments = widget.moments ?? const [];
  late int? cible = widget.republiee;
  Timer? _toast;
  /// Publication d'origine → id de la republication créée (pour l'annuler).
  final _republications = <String, String>{};

  @override
  void initState() {
    super.initState();
    if (widget.etat == null) WidgetsBinding.instance.addPostFrameCallback((_) => charger());
  }

  @override
  void dispose() {
    _toast?.cancel();
    super.dispose();
  }

  Session get _s => SessionScope.of(context);

  Future<void> charger() async {
    setState(() => etat = EtatFil.chargement);
    try {
      final api = _s.api;
      final r = await api.get('/api/social/feed', {..._s.identity, 'limit': 20, 'offset': 0});
      final m = await api.get('/api/social/feed', {..._s.identity, 'mediaType': 'moment', 'limit': 30}).catchError((_) => const []);
      if (!mounted) return;
      final pubs = [for (final p in lignes(r)) publicationDepuisApi(p, api.mediaUrl)];
      setState(() {
        publications = pubs.whereType<PublicationVue>().toList();
        moments = momentsDepuisApi(lignes(m), _s, api.mediaUrl);
        etat = publications.isEmpty ? EtatFil.vide : EtatFil.charge;
      });
    } catch (_) {
      if (mounted) setState(() => etat = EtatFil.erreur);
    }
  }

  void _montrerToast(ToastFil t) {
    _toast?.cancel();
    setState(() => toast = t);
    _toast = Timer(const Duration(seconds: 4), () {
      if (mounted) setState(() => toast = ToastFil.aucun);
    });
  }

  void _maj(int i, PublicationVue p) => setState(() => publications = [...publications]..[i] = p);

  Future<void> jaime(int i) async {
    final p = publications[i];
    _maj(i, p.copie(aime: !p.aime, jaime: p.jaime + (p.aime ? -1 : 1)));
    try {
      final r = await _s.api.post('/api/social/posts/${p.id}/like', _s.identity);
      if (!mounted || r is! Map) return;
      final aime = r['liked'] ?? r['isLiked'];
      final n = r['likes_count'] ?? r['likesCount'];
      _maj(i, publications[i].copie(aime: aime is bool ? aime : null, jaime: n is num ? n.toInt() : null));
    } catch (_) {
      if (mounted) _maj(i, p);
    }
  }

  Future<void> enregistrer(int i) async {
    final p = publications[i];
    _maj(i, p.copie(enregistre: !p.enregistre));
    try {
      await _s.api.post('/api/favorites/toggle', {..._s.identity, 'itemId': p.id, 'itemType': 'post'});
      if (mounted && !p.enregistre) _montrerToast(ToastFil.enregistree);
    } catch (_) {
      if (mounted) _maj(i, p);
    }
  }

  void demanderRepublication(int i) {
    if (publications[i].republie) {
      annulerRepublication(i);
      return;
    }
    setState(() {
      cible = i;
      superposition = SuperpositionFil.republier;
    });
  }

  Future<void> republier() async {
    final i = cible;
    if (i == null) return;
    final p = publications[i];
    setState(() => superposition = SuperpositionFil.aucune);
    _maj(i, p.copie(republie: true, republications: p.republications + 1));
    try {
      final r = await _s.api.post('/api/social/posts/${p.id}/repost', {'authorId': _s.id, 'authorType': 'student', 'content': ''});
      if (r is Map && r['id'] != null) _republications[p.id] = '${r['id']}';
      if (mounted) _montrerToast(ToastFil.republiee);
    } catch (_) {
      if (mounted) _maj(i, p);
    }
  }

  Future<void> annulerRepublication([int? index]) async {
    final i = index ?? cible;
    if (i == null) return;
    final p = publications[i];
    setState(() => toast = ToastFil.aucun);
    _maj(i, p.copie(republie: false, republications: p.republications > 0 ? p.republications - 1 : 0));
    final id = _republications.remove(p.id);
    if (id == null) return;
    try {
      await _s.api.delete('/api/social/posts/$id', _s.identity);
    } catch (_) {
      if (mounted) _maj(i, p);
    }
  }

  void fermer() => setState(() => superposition = SuperpositionFil.aucune);

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final nav = widget.navigation;
    final List<Widget> contenu = switch (etat) {
      EtatFil.chargement => const [SqueletteFil()],
      EtatFil.vide => [
          SizedBox(
            height: 450,
            child: Center(
              child: EtatContenu(
                icone: BrainetIcons.personnes,
                titre: 'Votre fil prend vie ici',
                texte: 'Suivez des personnes qui vous inspirent pour découvrir leurs publications.',
              ),
            ),
          ),
        ],
      EtatFil.erreur => [
          SizedBox(
            height: 450,
            child: Center(
              child: EtatContenu(
                icone: BrainetIcons.wifiCoupe,
                titre: 'Le fil n’a pas pu être chargé',
                alerte: 'Vérifiez votre connexion et réessayez.',
                action: 'Réessayer',
                onAction: charger,
              ),
            ),
          ),
        ],
      EtatFil.charge => [
          for (var i = 0; i < publications.length; i++)
            CartePublication(
              key: ValueKey(publications[i].id),
              p: publications[i],
              onAuteur: () => nav.profil?.call(publications[i]),
              onOuvrir: () => nav.publication?.call(publications[i]),
              onMedia: () => nav.publication?.call(publications[i]),
              onJaime: () => jaime(i),
              onCommenter: () => nav.commentaires?.call(publications[i]),
              onRepublier: () => demanderRepublication(i),
              onPartager: () => nav.partager?.call(publications[i]),
              onEnregistrer: () => enregistrer(i),
            ),
        ],
    };
    final ouvert = superposition != SuperpositionFil.aucune;
    return ColoredBox(
      color: c.fond,
      child: Stack(
        children: [
          Column(
            children: [
              SizedBox(height: MediaQuery.paddingOf(context).top),
              EnTeteFil(
                onCreer: () => setState(() => superposition = superposition == SuperpositionFil.creation ? SuperpositionFil.aucune : SuperpositionFil.creation),
                onBrainet: () => setState(() => superposition = superposition == SuperpositionFil.menuBrainet ? SuperpositionFil.aucune : SuperpositionFil.menuBrainet),
                onNotifications: nav.notifications,
                onParametres: nav.parametres,
                onInformations: () => setState(() => superposition = SuperpositionFil.informations),
              ),
              Expanded(
                child: RefreshIndicator(
                  color: c.texte,
                  backgroundColor: c.surface,
                  onRefresh: charger,
                  child: ListView(
                    padding: EdgeInsets.zero,
                    physics: const AlwaysScrollableScrollPhysics(),
                    children: [
                      BarreMoments(moments: moments, onOuvrir: nav.moment, onAjouter: () => nav.creer?.call('moment')),
                      ...contenu,
                    ],
                  ),
                ),
              ),
            ],
          ),
          if (ouvert) Positioned.fill(child: GestureDetector(behavior: HitTestBehavior.opaque, onTap: fermer)),
          if (superposition == SuperpositionFil.creation)
            Positioned(
              left: 16,
              top: MediaQuery.paddingOf(context).top + 56,
              child: MenuFlottant(largeur: 210, elements: [
                ElementMenu('Publication', icone: BrainetIcons.image, onTap: () => _creer('publication')),
                ElementMenu('Moment', icone: BrainetIcons.cerclePlus, onTap: () => _creer('moment')),
                ElementMenu('Reel', icone: BrainetIcons.clap, onTap: () => _creer('reel')),
                ElementMenu('Combiné', icone: BrainetIcons.calques, onTap: () => _creer('combine')),
              ]),
            ),
          if (superposition == SuperpositionFil.menuBrainet)
            Positioned(
              left: 0,
              right: 0,
              top: MediaQuery.paddingOf(context).top + 56,
              child: Center(
                child: MenuFlottant(largeur: 244, retraitTexte: 8, elements: [
                  ElementMenu('Favoris', picto: picFavori, onTap: () => _aller(nav.favoris)),
                  ElementMenu('S’abonner au badge', icone: BrainetIcons.badgeCoche, onTap: () => _aller(nav.badge)),
                ]),
              ),
            ),
          if (superposition == SuperpositionFil.informations)
            Positioned(
              left: 16,
              right: 16,
              top: MediaQuery.paddingOf(context).top + 56,
              child: Panneau(enfants: [
                EnTetePanneau('À propos de Brainet', onFermer: fermer),
                Text(
                  'Brainet vous rapproche. Partagez vos publications, Moments, Reels et Combinés, et créez des connexions autour de ce qui vous inspire.',
                  style: BrainetText.regular13.copyWith(color: c.texteSecondaire),
                ),
                Column(children: [
                  LienUtile('Aide', onTap: () => _aller(nav.aide)),
                  LienUtile('Règles de la communauté', onTap: () => _aller(nav.regles)),
                  LienUtile('Conditions', onTap: () => _aller(nav.conditions)),
                ]),
              ]),
            ),
          if (superposition == SuperpositionFil.republier)
            Positioned(
              left: 24,
              right: 24,
              top: MediaQuery.paddingOf(context).top + 280,
              child: Panneau(enfants: [
                EnTetePanneau('Republier', onFermer: fermer),
                Text('Partagez cette publication avec vos abonnés.', style: BrainetText.regular13.copyWith(color: c.texteSecondaire)),
                BoutonPlein('Republier', onTap: republier),
                BoutonPlein('Annuler', secondaire: true, onTap: fermer),
              ]),
            ),
          if (toast == ToastFil.enregistree)
            const Positioned(left: 16, right: 16, bottom: 8, child: Confirmation('Publication enregistrée')),
          if (toast == ToastFil.republiee)
            Positioned(
              left: 16,
              right: 16,
              bottom: 8,
              child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                const Confirmation('Publication republiée'),
                const SizedBox(height: 8),
                BoutonPlein('Annuler la republication', secondaire: true, onTap: () => annulerRepublication()),
              ]),
            ),
        ],
      ),
    );
  }

  void _creer(String format) {
    fermer();
    widget.navigation.creer?.call(format);
  }

  void _aller(VoidCallback? f) {
    fermer();
    f?.call();
  }
}

// ——————————————————————————— Données (API → vue) ———————————————————————————

List<Map<String, dynamic>> lignes(dynamic r) {
  final l = r is List ? r : (r is Map ? (r['data'] ?? r['posts'] ?? r['items'] ?? const []) : const []);
  return [for (final e in l as List) if (e is Map) Map<String, dynamic>.from(e)];
}

const _mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/// « Il y a 2 h », comme le Figma.
String dateRelative(DateTime d, [DateTime? maintenant]) {
  final n = maintenant ?? DateTime.now();
  final s = n.difference(d).inSeconds;
  if (s < 60) return 'À l’instant';
  if (s < 3600) return 'Il y a ${s ~/ 60} min';
  if (s < 86400) return 'Il y a ${s ~/ 3600} h';
  if (s < 86400 * 7) return 'Il y a ${s ~/ 86400} j';
  return dateLongue(d, n);
}

/// « 3 octobre » (année ajoutée si ce n'est pas l'année en cours).
String dateLongue(DateTime d, [DateTime? maintenant]) {
  final n = maintenant ?? DateTime.now();
  return '${d.day} ${_mois[d.month - 1]}${d.year == n.year ? '' : ' ${d.year}'}';
}

ImageProvider? _image(String? url, String Function(String) absolue) =>
    url == null || url.isEmpty ? null : NetworkImage(absolue(url));

String? _premierMedia(Map<String, dynamic> p) {
  var url = p['media_url'] as String?;
  if (url != null && url.trim().startsWith('[')) {
    final m = RegExp(r'"(?:url"\s*:\s*")?([^"]+)"').firstMatch(url);
    url = m?.group(1);
  }
  final type = '${p['media_type'] ?? ''}'.toLowerCase();
  final video = type.contains('video') || type == 'reel' || RegExp(r'\.(mp4|mov|webm|m4v|mkv)(\?|#|$)', caseSensitive: false).hasMatch(url ?? '');
  return video ? (p['cover_url'] as String? ?? url) : url;
}

/// Publication de l'API → vue (republication : publication d'origine).
PublicationVue? publicationDepuisApi(Map<String, dynamic> p, String Function(String) absolue) {
  if (p['media_type'] == 'repost' && p['original_post'] is Map) {
    final o = Map<String, dynamic>.from(p['original_post']);
    if (o['id'] != null) return publicationDepuisApi(o, absolue);
  }
  final a = p['author'] is Map ? Map<String, dynamic>.from(p['author']) : <String, dynamic>{};
  final nom = '${a['displayName'] ?? a['name'] ?? [a['first_name'], a['last_name']].where((e) => e != null && '$e'.isNotEmpty).join(' ')}'.trim();
  final affiche = nom.isEmpty ? 'Membre Brainet' : nom;
  final cree = DateTime.tryParse('${p['created_at'] ?? ''}')?.toLocal() ?? DateTime.now();
  final media = _premierMedia(p);
  final texte = '${p['content'] ?? ''}'.trim();
  int n(Object? v) => v is num ? v.toInt() : int.tryParse('${v ?? 0}') ?? 0;
  return PublicationVue(
    id: '${p['id']}',
    nom: affiche,
    pseudo: '${a['username'] ?? affiche.toLowerCase().replaceAll(RegExp(r'[^a-z0-9]+'), '.')}',
    date: dateRelative(cree),
    dateLongue: dateLongue(cree),
    avatar: _image(a['avatar_url'] as String? ?? a['avatarUrl'] as String?, absolue),
    initiales: initialesDe(affiche),
    texte: texte,
    media: _image(media, absolue),
    mediaPleineLargeur: media != null && texte.isEmpty,
    jaime: n(p['likes_count']),
    commentaires: n(p['comments_count']),
    republications: n(p['reposts_count']),
    aime: p['is_liked'] == true,
    republie: p['is_reposted'] == true,
    enregistre: p['is_bookmarked'] == true || p['is_favorited'] == true,
    source: p,
  );
}

/// Moments de l'API → bulles (le sien en premier).
List<MomentApercu> momentsDepuisApi(List<Map<String, dynamic>> rows, Session s, String Function(String) absolue) {
  final moi = MomentApercu(
    nom: 'Votre Moment',
    personnel: true,
    initiales: initialesDe(s.name),
    image: _image(s.user?['avatar_url'] as String?, absolue),
  );
  final vus = <String>{};
  final autres = <MomentApercu>[];
  for (final p in rows) {
    final a = p['author'] is Map ? Map<String, dynamic>.from(p['author']) : <String, dynamic>{};
    final id = '${a['id'] ?? p['author_id']}';
    if (id == s.id || !vus.add(id)) continue;
    final nom = '${a['username'] ?? a['first_name'] ?? 'membre'}';
    autres.add(MomentApercu(
      nom: nom,
      image: _image(a['avatar_url'] as String?, absolue),
      initiales: initialesDe('${a['first_name'] ?? nom} ${a['last_name'] ?? ''}'),
    ));
  }
  return [moi, ...autres];
}
