// Figma 03A — 13 Fil d'actualité : fil, chargement, vide, erreur, création
// ouverte, publication enregistrée, informations ouvertes, republier,
// publication republiée, J'aime actif (sombre et clair) ; 14 Menu Yann.
import 'package:cached_network_image/cached_network_image.dart';
import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/ntn.dart';

import '../../core/session.dart';
import '../../core/temps_reel.dart';
import '../../ui/icons.dart';
import '../../ui/pictos.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import '../messages/messages_en_direct.dart' show CommunauteEnDirect, CommunautesEnDirect;
import '../profil/profil_screen.dart' show ProfilScreen;
import '../appels/lives.dart' show LiveSpectateur;
import 'detail.dart' show chargerParties;
import 'lecture_combine.dart';
import 'moments_visionneuse.dart';
import 'suggestions.dart';
import 'visionneuse.dart';

enum EtatFil { charge, chargement, vide, erreur }

enum SuperpositionFil { aucune, creation, menuYann, informations, republier, options }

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
    this.signaler,
    this.connexion,
  });
  final void Function(String format)? creer;
  final VoidCallback? notifications, parametres, favoris, badge, aide, regles, conditions;
  final void Function(int index)? moment;
  final void Function(PublicationVue p)? publication, commentaires, partager, profil, signaler;
  /// Visiteur sans compte : toute action qui en demande un ouvre la connexion.
  final VoidCallback? connexion;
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
    this.avecMoments = true,
    this.separateurs = false,
    this.navigation = const NavigationFil(),
  });

  /// Pour les captures : état et données imposés (sinon chargés depuis l'API).
  final EtatFil? etat;
  final SuperpositionFil superposition;
  final ToastFil toast;
  final List<PublicationVue>? publications;
  final List<MomentApercu>? moments;
  /// Publication visée par « Republier » ou par le menu d'options (captures).
  final int? republiee;
  /// Barre des Moments en tête de liste.
  final bool avecMoments;
  /// Filet entre les publications.
  final bool separateurs;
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
  final _cartes = <String, GlobalKey>{};
  final _pile = GlobalKey();
  /// Haut du menu d'options (repère de la pile), calculé depuis la carte visée.
  double? _hautOptions;

  /// Fil en direct : recommandations, défilement infini.
  RecommandationsFil? _reco;
  final _defilement = ScrollController();
  bool _fin = false, _suite = false;
  static const _page = 20;
  /// Temps réel : nouvelles publications annoncées, compteurs mis à jour.
  StreamSubscription<EvenementTempsReel>? _direct;
  int _nouvelles = 0;
  /// Moments regroupés par auteur (visionneuse) ; ordre de la barre (moi puis les autres).
  List<HistoireMoments> _histoires = const [];

  /// Visiteur sans compte (fil public en lecture seule, comme TikTok).
  bool get _invite => widget.etat == null && _s.user == null && _s.api.token == null;
  /// true si l'action demande un compte (et ouvre alors la connexion).
  bool _exigeCompte() {
    if (!_invite) return false;
    widget.navigation.connexion?.call();
    return true;
  }

  void _ouvrirMoment(int i) {
    if (i == 0 && _invite) {
      _exigeCompte();
      return;
    }
    final moi = _histoires.where((h) => h.moi).toList();
    final autres = _histoires.where((h) => !h.moi).toList();
    if (i == 0) {
      if (moi.isEmpty) {
        widget.navigation.creer?.call('moment');
        return;
      }
      VisionneuseMoments.ouvrir(context, [...moi, ...autres], 0);
      return;
    }
    if (i - 1 >= autres.length) return;
    VisionneuseMoments.ouvrir(context, autres, i - 1);
  }

  @override
  void initState() {
    super.initState();
    if (widget.etat == null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        charger();
        if (!mounted) return;
        _direct = _s.tempsReel.ecouter(['post:new', 'post:counts', 'comment:new'], _evenement);
      });
      _defilement.addListener(() {
        final pos = _defilement.position;
        if (pos.pixels > pos.maxScrollExtent - 1200) chargerSuite();
      });
    }
  }

  void _evenement(EvenementTempsReel e) {
    final d = e.donnees;
    if (e.type == 'post:new') {
      setState(() => _nouvelles++);
      return;
    }
    final id = '${d['id'] ?? d['postId']}';
    final i = publications.indexWhere((p) => p.id == id);
    if (i < 0) return;
    final n = d[e.type == 'post:counts' ? 'likes_count' : 'comments_count'];
    if (n is! num) return;
    _maj(i, e.type == 'post:counts' ? publications[i].copie(jaime: n.toInt()) : publications[i].copie(commentaires: n.toInt()));
  }

  Future<void> _voirNouvelles() async {
    setState(() => _nouvelles = 0);
    if (_defilement.hasClients) _defilement.animateTo(0, duration: const Duration(milliseconds: 300), curve: Curves.easeOut);
    await charger();
  }

  @override
  void dispose() {
    _direct?.cancel();
    _toast?.cancel();
    _defilement.dispose();
    _reco?.dispose();
    super.dispose();
  }

  void _recharger() {
    if (mounted) setState(() {});
  }

  /// Page suivante du fil (« Pour vous » est classé côté serveur sur un vivier élargi).
  Future<void> chargerSuite() async {
    if (_fin || _suite || etat != EtatFil.charge) return;
    setState(() => _suite = true);
    try {
      final api = _s.api;
      final r = await Ntn.instance.fil(api, {..._s.identity, 'limit': _page, 'offset': publications.length});
      if (!mounted) return;
      final vus = {for (final p in publications) p.id};
      final nouvelles = [for (final p in lignes(r)) publicationDepuisApi(p, api.mediaUrl)].whereType<PublicationVue>().where((p) => !vus.contains(p.id)).toList();
      setState(() {
        publications = [...publications, ...nouvelles];
        _fin = nouvelles.isEmpty;
      });
    } catch (_) {
      // Nouvelle tentative au prochain défilement.
    } finally {
      if (mounted) setState(() => _suite = false);
    }
  }

  void _ouvrirProfil(String id) => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => Scaffold(body: ProfilScreen(membreId: id))));

  Widget? _encart(int apres) {
    final r = _reco;
    if (r == null) return null;
    if (apres == 2 && r.comptes.isNotEmpty) {
      return CarrouselComptes(
        comptes: r.comptes,
        onSuivre: r.suivre,
        onRetirer: r.retirer,
        onProfil: (p) => _ouvrirProfil(p.id),
        onVoirTout: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => Scaffold(body: ToutesLesSuggestions(reco: r, onProfil: _ouvrirProfil)))),
      );
    }
    if (apres == 4 && r.lives.isNotEmpty) {
      return CarrouselLives(
        lives: r.lives,
        session: _s,
        onOuvrir: (id) => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => LiveSpectateur(liveId: id))),
      );
    }
    if (apres == 7 && r.communautes.isNotEmpty) {
      return CarrouselCommunautes(
        communautes: r.communautes,
        onRejoindre: r.rejoindre,
        onOuvrir: (g) => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => Scaffold(body: CommunauteEnDirect(groupe: {'id': g.id, 'name': g.nom})))),
        onVoirTout: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const Scaffold(body: CommunautesEnDirect(onglet: 1)))),
      );
    }
    // Plus bas dans le fil : nouvelles suggestions de comptes, sans répéter les premières.
    if (apres > 7 && apres % 15 == 2 && r.comptes.length > 6) {
      return CarrouselComptes(titre: 'D’autres comptes à découvrir', comptes: r.comptes.skip(6).toList(), onSuivre: r.suivre, onRetirer: r.retirer, onProfil: (p) => _ouvrirProfil(p.id));
    }
    return null;
  }

  Session get _s => SessionScope.of(context);

  /// Combiné : un appui ouvre directement la lecture, partie par partie (glissement).
  Future<void> _lireCombine(PublicationVue p) async {
    final parties = await chargerParties(_s, p.source, p.id);
    if (!mounted) return;
    if (parties.isEmpty) {
      widget.navigation.publication?.call(p);
      return;
    }
    Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => Scaffold(body: LectureCombineEnDirect(parties: parties, titre: p.titre.isEmpty ? 'Combiné' : p.titre))));
  }

  Future<void> charger() async {
    setState(() => etat = EtatFil.chargement);
    try {
      final api = _s.api;
      final requete = {..._s.identity, 'limit': 20, 'offset': 0};
      // Local d'abord : le dernier fil connu s'affiche tout de suite, sans réseau.
      await Ntn.instance.charger();
      final cache = Ntn.instance.dernierFil(requete);
      if (cache.isNotEmpty && publications.isEmpty && mounted) {
        setState(() {
          publications = [for (final p in cache) publicationDepuisApi(p, api.mediaUrl)].whereType<PublicationVue>().toList();
          etat = EtatFil.charge;
        });
      }
      final r = await Ntn.instance.fil(api, requete);
      final mr = await Future.wait([
        api.get('/api/social/feed', {..._s.identity, 'mediaType': 'moment', 'limit': 30}).catchError((_) => const []),
        // Ses propres Moments, chargés à part : la bulle « Votre Moment » sait s'il y en a un.
        if (!_invite)
          api.get('/api/social/feed', {..._s.identity, 'mediaType': 'moment', 'profileUserId': _s.id, 'limit': 10}).catchError((_) => const [])
        else
          Future<dynamic>.value(const []),
      ]);
      if (!mounted) return;
      final vusM = <String>{};
      final m = [
        for (final l in [...lignes(mr[1]), ...lignes(mr[0])])
          if ('${l['media_type'] ?? 'moment'}' == 'moment' && _recent(l) && vusM.add('${l['id']}')) l,
      ];
      final pubs = [for (final p in lignes(r)) publicationDepuisApi(p, api.mediaUrl)];
      if (widget.etat == null && !_invite) {
        _reco ??= RecommandationsFil(_s)..addListener(_recharger);
        _reco!.charger().catchError((_) {});
      }
      setState(() {
        _fin = pubs.length < _page;
        publications = pubs.whereType<PublicationVue>().toList();
        moments = momentsDepuisApi(m, _s, api.mediaUrl);
        _histoires = histoiresDepuisApi(m, _s, api.mediaUrl);
        etat = publications.isEmpty ? EtatFil.vide : EtatFil.charge;
      });
    } catch (_) {
      if (mounted) setState(() => etat = EtatFil.erreur);
    }
  }

  /// Un Moment reste visible 24 h.
  static bool _recent(Map<String, dynamic> l) {
    final d = DateTime.tryParse('${l['created_at'] ?? ''}');
    return d == null || DateTime.now().difference(d.toLocal()) < const Duration(hours: 24);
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
    if (_exigeCompte()) return;
    final p = publications[i];
    Ntn.instance.renforcer(p.id, force: 0.6);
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
    if (_exigeCompte()) return;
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
    if (_exigeCompte()) return;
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

  void ouvrirMedia(int i) {
    final p = publications[i];
    switch (p.format) {
      case FormatPublication.video:
        final src = p.source;
        final url = src is Map ? src['media_url'] : null;
        LecteurVideo.ouvrir(context, p, url is String && url.isNotEmpty ? _s.api.mediaUrl(url) : null);
      case FormatPublication.photo || FormatPublication.carrousel:
        VisionneusePhoto.ouvrir(
          context,
          p,
          onJaime: () => jaime(i),
          onCommenter: () => widget.navigation.commentaires?.call(publications[i]),
          onPartager: () => widget.navigation.partager?.call(publications[i]),
          onEnregistrer: () => enregistrer(i),
        );
      default:
        widget.navigation.publication?.call(p);
    }
  }

  void ouvrirOptions(int i) {
    if (_exigeCompte()) return;
    final carte = _cartes[publications[i].id]?.currentContext?.findRenderObject() as RenderBox?;
    final pile = _pile.currentContext?.findRenderObject() as RenderBox?;
    setState(() {
      cible = i;
      _hautOptions = carte != null && pile != null ? carte.localToGlobal(Offset.zero, ancestor: pile).dy + 14 + 44 + 2 : null;
      superposition = SuperpositionFil.options;
    });
  }

  Future<void> copierLien(int i) async {
    fermer();
    await Clipboard.setData(ClipboardData(text: '$siteYannFil/publication/${publications[i].id}'));
  }

  bool _estMienne(PublicationVue p) {
    final src = p.source;
    if (src is! Map) return false;
    final a = src['author'] is Map ? src['author'] as Map : const {};
    final id = '${a['id'] ?? src['author_id'] ?? ''}';
    return id.isNotEmpty && (id == _s.id || id == '${_s.user?['uid'] ?? ''}' || '${a['uid'] ?? ''}' == _s.id);
  }

  /// Masquer : retirée du fil tout de suite et enregistrée côté serveur (elle ne revient pas).
  Future<void> masquer(int i) async {
    fermer();
    final p = publications[i];
    setState(() => publications = [...publications]..removeAt(i));
    try {
      await _s.api.request('PUT', '/api/me/hidden-posts/${p.id}');
      _info('Publication masquée', annuler: () async {
        await _s.api.request('DELETE', '/api/me/hidden-posts/${p.id}');
        if (mounted) setState(() => publications = [...publications]..insert(i.clamp(0, publications.length), p));
      });
    } catch (_) {
      if (mounted) setState(() => publications = [...publications]..insert(i.clamp(0, publications.length), p));
      _info('Impossible de masquer cette publication.');
    }
  }

  Future<void> supprimer(int i) async {
    fermer();
    final p = publications[i];
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Supprimer la publication ?'),
        content: const Text('Elle sera retirée de votre profil et du fil. Cette action est définitive.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Annuler')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Supprimer', style: TextStyle(color: Color(0xFFED4956)))),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    setState(() => publications = [...publications]..remove(p));
    try {
      await _s.api.request('DELETE', '/api/social/posts/${p.id}', query: _s.identity, body: _s.identity);
      _info('Publication supprimée');
    } catch (_) {
      if (mounted) setState(() => publications = [...publications]..insert(i.clamp(0, publications.length), p));
      _info('La suppression a échoué.');
    }
  }

  Future<void> modifier(int i) async {
    fermer();
    final p = publications[i];
    final champ = TextEditingController(text: p.texte);
    final t = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Modifier la légende'),
        content: TextField(controller: champ, maxLines: 6, minLines: 2, autofocus: true, maxLength: 5000),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Annuler')),
          TextButton(onPressed: () => Navigator.pop(ctx, champ.text.trim()), child: const Text('Enregistrer')),
        ],
      ),
    );
    champ.dispose();
    if (t == null || t == p.texte || !mounted) return;
    try {
      await _s.api.request('PATCH', '/api/social/posts/${p.id}', body: {'authorId': _s.id, 'content': t});
      await charger();
      _info('Légende modifiée');
    } catch (_) {
      _info('La modification a échoué.');
    }
  }

  void _info(String t, {Future<void> Function()? annuler}) => ScaffoldMessenger.maybeOf(context)?.showSnackBar(SnackBar(
        content: Text(t),
        behavior: SnackBarBehavior.floating,
        action: annuler == null ? null : SnackBarAction(label: 'Annuler', onPressed: () => annuler().catchError((_) {})),
      ));

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final nav = widget.navigation;
    final List<Widget> contenu = switch (etat) {
      EtatFil.chargement => const [SqueletteFil()],
      EtatFil.vide => [
          SizedBox(
            height: 450,
            child: Center(
              child: EtatContenu(
                icone: YannIcons.personnes,
                titre: 'Votre fil prend vie ici',
                texte: 'Suivez des personnes qui vous inspirent pour découvrir leurs publications.',
              ),
            ),
          ),
          if (_reco != null && _reco!.comptes.isNotEmpty)
            CarrouselComptes(titre: 'Commencez par suivre', comptes: _reco!.comptes, onSuivre: _reco!.suivre, onRetirer: _reco!.retirer, onProfil: (p) => _ouvrirProfil(p.id)),
          if (_reco != null && _reco!.communautes.isNotEmpty) ...[
            const SizedBox(height: 16),
            CarrouselCommunautes(communautes: _reco!.communautes, onRejoindre: _reco!.rejoindre),
          ],
        ],
      EtatFil.erreur => [
          SizedBox(
            height: 450,
            child: Center(
              child: EtatContenu(
                icone: YannIcons.wifiCoupe,
                titre: 'Le fil n’a pas pu être chargé',
                alerte: 'Vérifiez votre connexion et réessayez.',
                action: 'Réessayer',
                onAction: charger,
              ),
            ),
          ),
        ],
      EtatFil.charge => [
          for (var i = 0; i < publications.length; i++) ...[
            VuNtn(
              id: publications[i].id,
              child: CartePublication(
              key: _cartes.putIfAbsent(publications[i].id, GlobalKey.new),
              p: publications[i],
              separateur: widget.separateurs,
              optionsOuvertes: superposition == SuperpositionFil.options && cible == i,
              onOptions: () => ouvrirOptions(i),
              onSon: () => _maj(i, publications[i].copie(sonActif: !publications[i].sonActif)),
              onAuteur: () => nav.profil?.call(publications[i]),
              onOuvrir: () {
                if (publications[i].format == FormatPublication.combine) {
                  unawaited(_lireCombine(publications[i]));
                } else {
                  nav.publication?.call(publications[i]);
                }
              },
              onMedia: () => ouvrirMedia(i),
              onJaime: () => jaime(i),
              onCommenter: () => nav.commentaires?.call(publications[i]),
              onRepublier: () => demanderRepublication(i),
              onPartager: () => nav.partager?.call(publications[i]),
              onEnregistrer: () => enregistrer(i),
            )),
            if (_encart(i) case final e?) Padding(padding: const EdgeInsets.symmetric(vertical: 8), child: e),
          ],
          if (_suite) const Padding(padding: EdgeInsets.all(24), child: Center(child: CircularProgressIndicator.adaptive())),
        ],
    };
    final ouvert = superposition != SuperpositionFil.aucune;
    final haut = MediaQuery.paddingOf(context).top;
    return ColoredBox(
      color: c.fond,
      child: Stack(
        key: _pile,
        children: [
          Column(
            children: [
              SizedBox(height: MediaQuery.paddingOf(context).top),
              EnTeteFil(
                onCreer: () => _exigeCompte() ? null : _creer('publication'),
                onYann: () => _exigeCompte() ? null : setState(() => superposition = superposition == SuperpositionFil.menuYann ? SuperpositionFil.aucune : SuperpositionFil.menuYann),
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
                    controller: widget.etat == null ? _defilement : null,
                    padding: EdgeInsets.zero,
                    physics: const AlwaysScrollableScrollPhysics(),
                    children: [
                      if (widget.avecMoments) BarreMoments(moments: moments, onOuvrir: nav.moment ?? (widget.etat == null ? _ouvrirMoment : null), onAjouter: () => nav.creer?.call('moment')),
                      ...contenu,
                    ],
                  ),
                ),
              ),
            ],
          ),
          if (_nouvelles > 0 && !ouvert)
            Positioned(
              top: MediaQuery.paddingOf(context).top + 64,
              left: 0,
              right: 0,
              child: Center(
                child: Semantics(
                  button: true,
                  liveRegion: true,
                  child: Material(
                    color: c.actionFond,
                    shape: const StadiumBorder(),
                    elevation: 6,
                    child: InkWell(
                      customBorder: const StadiumBorder(),
                      onTap: _voirNouvelles,
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                        child: Row(mainAxisSize: MainAxisSize.min, children: [
                          YannIcon(YannIcons.flecheHaut, taille: 16, couleur: c.actionTexte),
                          const SizedBox(width: 6),
                          Text(_nouvelles > 1 ? '$_nouvelles nouvelles publications' : 'Nouvelle publication', style: YannText.semi13.copyWith(color: c.actionTexte)),
                        ]),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          if (ouvert) Positioned.fill(child: GestureDetector(behavior: HitTestBehavior.opaque, onTap: fermer)),
          if (superposition == SuperpositionFil.creation)
            Positioned(
              left: 16,
              top: MediaQuery.paddingOf(context).top + 56,
              child: MenuFlottant(largeur: 210, elements: [
                ElementMenu('Publication', icone: YannIcons.image, onTap: () => _creer('publication')),
                ElementMenu('Moment', icone: YannIcons.cerclePlus, onTap: () => _creer('moment')),
                ElementMenu('Reel', icone: YannIcons.clap, onTap: () => _creer('reel')),
                ElementMenu('Combiné', icone: YannIcons.calques, onTap: () => _creer('combine')),
              ]),
            ),
          if (superposition == SuperpositionFil.menuYann)
            Positioned(
              left: 0,
              right: 0,
              top: MediaQuery.paddingOf(context).top + 56,
              child: Center(
                child: MenuFlottant(largeur: 244, retraitTexte: 8, elements: [
                  ElementMenu('Favoris', picto: picFavori, onTap: () => _aller(nav.favoris)),
                  ElementMenu('S’abonner au badge', icone: YannIcons.badgeCoche, onTap: () => _aller(nav.badge)),
                ]),
              ),
            ),
          if (superposition == SuperpositionFil.informations)
            Positioned(
              left: 16,
              right: 16,
              top: MediaQuery.paddingOf(context).top + 56,
              child: Panneau(enfants: [
                EnTetePanneau('À propos de Yann', onFermer: fermer),
                Text(
                  'Yann vous rapproche. Partagez vos publications, Moments, Reels et Combinés, et créez des connexions autour de ce qui vous inspire.',
                  style: YannText.regular13.copyWith(color: c.texteSecondaire),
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
                Text('Partagez cette publication avec vos abonnés.', style: YannText.regular13.copyWith(color: c.texteSecondaire)),
                BoutonPlein('Republier', onTap: republier),
                BoutonPlein('Annuler', secondaire: true, onTap: fermer),
              ]),
            ),
          if (superposition == SuperpositionFil.options && cible != null && cible! < publications.length)
            Positioned(
              right: 16,
              top: _hautOptions ?? haut + 56 + 60,
              child: MenuOptionsPublication(
                enregistree: publications[cible!].enregistre,
                mien: _estMienne(publications[cible!]),
                onModifier: () => unawaited(modifier(cible!)),
                onSupprimer: () => unawaited(supprimer(cible!)),
                onEnregistrer: () {
                  fermer();
                  enregistrer(cible!);
                },
                onPartager: () {
                  fermer();
                  nav.partager?.call(publications[cible!]);
                },
                onCopier: () => copierLien(cible!),
                onMasquer: () => unawaited(masquer(cible!)),
                onSignaler: () {
                  fermer();
                  nav.signaler?.call(publications[cible!]);
                },
              ),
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

/// Site public (liens de partage).
const siteYannFil = String.fromEnvironment('YANN_SITE_URL', defaultValue: 'https://yann.horyzonshq.tech');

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
    url == null || url.isEmpty ? null : CachedNetworkImageProvider(absolue(url));

/// Image d'une publication à la largeur de l'écran (variante NTN), pas l'original 1600 px.
ImageProvider? _imageAdaptee(String? url, String Function(String) absolue) =>
    url == null || url.isEmpty ? null : CachedNetworkImageProvider(Ntn.instance.imageOu(absolue, url));

/// Toutes les URL de média d'une publication (albums : tableau JSON).
List<String> _medias(Map<String, dynamic> p) {
  final brut = p['media_url'];
  if (brut is List) return [for (final e in brut) if (e is String) e else if (e is Map && e['url'] is String) e['url'] as String];
  if (brut is! String || brut.isEmpty) return const [];
  final t = brut.trim();
  if (t.startsWith('[') || t.startsWith('{')) {
    try {
      var l = jsonDecode(t);
      // Album : {"slides": [{"mediaUrl": …}], "coverIndex": 0}
      if (l is Map) l = l['slides'] ?? l['parts'] ?? l['items'];
      if (l is List) {
        return [
          for (final e in l)
            if (e is String) e else if (e is Map && (e['mediaUrl'] ?? e['url']) is String) (e['mediaUrl'] ?? e['url']) as String,
        ];
      }
    } catch (_) {}
  }
  return [t];
}

Map<String, dynamic>? _extra(Map<String, dynamic> p) {
  final x = p['extra'];
  try {
    final v = x is String ? jsonDecode(x) : x;
    return v is Map ? Map<String, dynamic>.from(v) : null;
  } catch (_) {
    return null;
  }
}

final _video = RegExp(r'\.(mp4|mov|webm|m4v|mkv)(\?|#|$)', caseSensitive: false);

/// Publication de l'API → vue (republication : publication d'origine), même lecture que le web.
PublicationVue? publicationDepuisApi(Map<String, dynamic> p, String Function(String) absolue) {
  Ntn.instance.retenirMedias(p['ntn_media']);
  if (p['media_type'] == 'repost' && p['original_post'] is Map) {
    final o = Map<String, dynamic>.from(p['original_post']);
    if (o['id'] != null) return publicationDepuisApi(o, absolue);
  }
  final a = p['author'] is Map ? Map<String, dynamic>.from(p['author']) : <String, dynamic>{};
  final nom = '${a['displayName'] ?? a['name'] ?? [a['first_name'], a['last_name']].where((e) => e != null && '$e'.isNotEmpty).join(' ')}'.trim();
  final affiche = nom.isEmpty ? 'Membre Yann' : nom;
  final cree = DateTime.tryParse('${p['created_at'] ?? ''}')?.toLocal() ?? DateTime.now();
  final type = '${p['media_type'] ?? ''}'.toLowerCase();
  final urls = _medias(p);
  final texte = '${p['content'] ?? ''}'.trim();
  int n(Object? v) => v is num ? v.toInt() : int.tryParse('${v ?? 0}') ?? 0;
  final extra = _extra(p);
  final parties = extra?['parts'] is List ? (extra!['parts'] as List).whereType<Map>().toList() : const <Map>[];
  final estVideo = type.contains('video') || type == 'reel' || (urls.isNotEmpty && _video.hasMatch(urls.first));
  final format = type == 'combined'
      ? FormatPublication.combine
      : estVideo
          ? FormatPublication.video
          : urls.length > 1
              ? FormatPublication.carrousel
              : urls.isEmpty
                  ? FormatPublication.texte
                  : FormatPublication.photo;
  String titre = '';
  String corps = texte;
  if (format == FormatPublication.texte) {
    final blocs = texte.split(RegExp(r'\n\s*\n'));
    if (blocs.length > 1 && blocs.first.length <= 90 && !blocs.first.contains('\n')) {
      titre = blocs.first.trim();
      corps = blocs.skip(1).join('\n\n');
    }
  }
  String? couverture = urls.isEmpty ? null : urls.first;
  if (estVideo) couverture = p['cover_url'] as String?;
  if (format == FormatPublication.combine) {
    final images = parties.map((e) => e['url']).whereType<String>().where((u) => !_video.hasMatch(u));
    if (images.isNotEmpty) couverture = images.first;
    titre = '${extra?['title'] ?? ''}';
  }
  final textes = parties.map((e) => e['text']).whereType<String>().where((t) => t.trim().isNotEmpty);
  final suite = textes.isEmpty ? null : textes.first;
  return PublicationVue(
    id: '${p['id']}',
    nom: affiche,
    pseudo: '${a['username'] ?? affiche.toLowerCase().replaceAll(RegExp(r'[^a-z0-9]+'), '.')}',
    date: dateRelative(cree),
    dateLongue: dateLongue(cree),
    format: format,
    avatar: _image(a['avatar_url'] as String? ?? a['avatarUrl'] as String?, absolue),
    initiales: initialesDe(affiche),
    officiel: a['is_verified'] == true || a['isVerified'] == true,
    texte: format == FormatPublication.combine ? '' : corps,
    titre: titre,
    media: _imageAdaptee(couverture, absolue),
    medias: format == FormatPublication.carrousel ? [for (final u in urls) _imageAdaptee(u, absolue)!] : const [],
    blurhash: Ntn.instance.blurhash(couverture),
    mediaPleineLargeur: format == FormatPublication.photo && texte.isEmpty,
    etatVideo: estVideo && urls.isEmpty ? EtatVideo.indisponible : EtatVideo.lecture,
    surtitre: format == FormatPublication.combine ? 'Combiné · ${parties.length} parties' : '',
    sousTitre: suite == null ? '' : 'À suivre · ${suite.length > 48 ? '${suite.substring(0, 47)}…' : suite}',
    legende: format == FormatPublication.combine ? texte : '',
    jaime: n(p['likes_count']),
    commentaires: n(p['comments_count']),
    republications: n(p['reposts_count']),
    aime: p['is_liked'] == true,
    republie: p['is_reposted'] == true,
    enregistre: p['is_bookmarked'] == true || p['is_favorited'] == true,
    source: p,
    videoUrl: estVideo && urls.isNotEmpty ? Ntn.instance.videoOu(absolue, urls.first) : null,
    lieu: '${p['location'] ?? ''}'.trim(),
    collaborateurs: [
      for (final c in (p['collaborators'] is List ? p['collaborators'] as List : const []))
        if (c is Map) '${c['username'] ?? c['displayName'] ?? c['name'] ?? ''}'.trim(),
    ].where((n) => n.isNotEmpty).toList(),
  );
}

/// Moments de l'API → bulles (le sien en premier).
List<MomentApercu> momentsDepuisApi(List<Map<String, dynamic>> rows, Session s, String Function(String) absolue) {
  final moiIds = {'${s.id}', '${s.user?['uid'] ?? ''}'};
  final aMoment = rows.any((p) => moiIds.contains('${(p['author'] is Map ? p['author']['id'] : null) ?? p['author_id']}'));
  final moi = MomentApercu(
    nom: 'Votre Moment',
    personnel: true,
    actif: aMoment,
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


/// Marque un post comme vu (trace NTN renforcée) quand la liste le construit réellement :
/// les listes Flutter ne construisent que ce qui approche de l'écran.
class VuNtn extends StatefulWidget {
  const VuNtn({super.key, required this.id, required this.child});
  final String id;
  final Widget child;
  @override
  State<VuNtn> createState() => _VuNtnState();
}

class _VuNtnState extends State<VuNtn> {
  @override
  void initState() {
    super.initState();
    Ntn.instance.vu(widget.id);
  }

  @override
  Widget build(BuildContext context) => widget.child;
}
