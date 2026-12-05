// 08A — section 88 « Mon profil » (et base des profils de membres).
import 'package:cached_network_image/cached_network_image.dart';
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/pictos.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import '../messages/messages_en_direct.dart' show demarrerConversation;
import '../fil/detail.dart' show DetailPublication, chargerParties;
import '../fil/fil_screen.dart' show publicationDepuisApi;
import '../fil/lecture_combine.dart';
import '../../core/suivis.dart';
import '../parametres/parcours_parametres.dart';
import 'contenus.dart';
import 'menu_profil.dart';
import 'modifier.dart';
import 'personnes.dart';

/// Profil tel qu'affiché.
class ProfilVue {
  const ProfilVue({
    required this.id,
    required this.pseudo,
    required this.nom,
    this.initiales = '',
    this.avatar,
    this.publications = 0,
    this.abonnes = 0,
    this.abonnements = 0,
    this.bio = '',
    this.infos = '',
    this.liens = const [],
    this.badge = false,
    this.momentActif = false,
    this.restreint = false,
  });
  final String id, pseudo, nom, initiales, bio, infos;
  final ImageProvider? avatar;
  final int publications, abonnes, abonnements;
  /// (libellé, url)
  final List<(String, String)> liens;
  final bool badge, momentActif, restreint;
}

enum FormatTuile { photo, carrousel, video, memo, combine }

class TuileVue {
  const TuileVue({required this.id, this.image, this.format = FormatTuile.photo, this.extrait = '', this.auteur = '', this.haute = false});
  /// Tuile double hauteur (grille Explorer).
  final bool haute;
  final String id;
  final ImageProvider? image;
  final FormatTuile format;
  final String extrait, auteur;
}

enum EtatProfil { charge, chargement, erreur, indisponible }

/// Relation avec un membre (profil d'un membre).
enum Relation { nonSuivi, suivi, demandeEnvoyee, bloque }

enum VueProfil { normale, enteteReduit, avatarAgrandi, liens, defile }

enum OngletProfil { publications, reels, combines, identifications }

ProfilVue profilDepuisApi(Map<String, dynamic> p, String Function(String) absolue) {
  final nom = '${p['displayName'] ?? p['name'] ?? [p['first_name'], p['last_name']].where((e) => e != null && '$e'.isNotEmpty).join(' ')}'.trim();
  final st = p['stats'] is Map ? Map<String, dynamic>.from(p['stats']) : <String, dynamic>{};
  int n(Object? v) => v is num ? v.toInt() : int.tryParse('${v ?? 0}') ?? 0;
  final av = p['avatar_url'] ?? p['avatarUrl'];
  final url = '${p['website_url'] ?? ''}'.trim();
  return ProfilVue(
    id: '${p['id'] ?? ''}',
    pseudo: '${p['username'] ?? ''}',
    nom: nom.isEmpty ? 'Membre Yann' : nom,
    initiales: initialesDe(nom),
    avatar: av is String && av.isNotEmpty ? CachedNetworkImageProvider(absolue(av)) : null,
    publications: n(st['postsCount'] ?? st['posts']),
    abonnes: n(st['followersCount'] ?? st['followers']),
    abonnements: n(st['followingCount'] ?? st['following']),
    bio: '${p['bio'] ?? ''}'.trim(),
    infos: [p['pronouns'], p['location']].where((e) => e != null && '$e'.trim().isNotEmpty).join(' · '),
    liens: url.isEmpty ? const [] : [('${p['website_label'] ?? ''}'.trim().isEmpty ? url.replaceFirst(RegExp(r'^https?://(www\.)?'), '') : '${p['website_label']}', url)],
    badge: p['is_verified'] == true || p['isVerified'] == true,
    restreint: p['is_restricted'] == true,
  );
}

/// Écran « Mon profil » : en-tête 56, portrait et compteurs, identité, bio, liens, actions, onglets, grille.
class ProfilScreen extends StatefulWidget {
  const ProfilScreen({
    super.key,
    this.profil,
    this.tuiles,
    this.etat,
    this.vue = VueProfil.normale,
    this.onCreer,
    this.onNotifications,
    this.onParametres,
    this.onModifier,
    this.onPartager,
    this.onTuile,
    this.membreId,
    this.relation = Relation.nonSuivi,
    this.prive = false,
    this.vousSuit = false,
    this.messageAutorise = true,
    this.onSuivre,
    this.onMessage,
    this.onOptions,
  });
  /// Profil d'un membre (sinon : mon profil).
  final String? membreId;
  final Relation relation;
  final bool prive, vousSuit, messageAutorise;
  final VoidCallback? onSuivre, onMessage, onOptions;
  /// Captures : profil et tuiles imposés (sinon chargés).
  final ProfilVue? profil;
  final List<TuileVue>? tuiles;
  final EtatProfil? etat;
  final VueProfil vue;
  final VoidCallback? onCreer, onNotifications, onParametres, onModifier, onPartager;
  final void Function(TuileVue t)? onTuile;

  @override
  State<ProfilScreen> createState() => ProfilScreenState();
}

class ProfilScreenState extends State<ProfilScreen> {
  late ProfilVue? profil = widget.profil;
  late List<TuileVue> tuiles = widget.tuiles ?? const [];
  /// Contenus chargés depuis l'API (onglets Reels et Combinés) ; null pour les captures.
  List<Map<String, dynamic>>? _lignes;
  List<TuileVue>? _identifications;
  late EtatProfil etat = widget.etat ?? (widget.profil == null ? EtatProfil.chargement : EtatProfil.charge);
  late VueProfil vue = widget.vue;
  OngletProfil onglet = OngletProfil.publications;
  late Relation relation = widget.relation;
  /// Mon propre profil ouvert depuis le fil, une recherche… : jamais « Suivre » ni « Ne plus suivre ».
  /// Le serveur a reconnu mon propre profil (autre clé que celle de la session).
  bool _soi = false;

  bool get moiMeme {
    final id = widget.membreId;
    if (id == null) return false;
    if (_soi) return true;
    final s = SessionScope.of(context);
    return id == s.id || id == '${s.user?['uid'] ?? ''}' || id == '${s.user?['id'] ?? ''}';
  }

  bool get membre => widget.membreId != null && !moiMeme;

  @override
  void initState() {
    super.initState();
    if (widget.profil == null) WidgetsBinding.instance.addPostFrameCallback((_) => unawaited(charger()));
  }

  Session get _s => SessionScope.of(context);

  Future<void> charger() async {
    setState(() => etat = EtatProfil.chargement);
    try {
      final cible = widget.membreId ?? _s.id;
      final r = await _s.api.get('/api/social/profile/$cible', {'userType': 'student', 'viewerId': _s.id});
      if (r is! Map) throw StateError('profil');
      final p = profilDepuisApi(Map<String, dynamic>.from(r), _s.api.mediaUrl);
      if (r['isSelf'] == true) _soi = true;
      if (r['isFollowing'] == true) {
        relation = Relation.suivi;
      } else if (r['followRequested'] == true || r['isRequested'] == true) {
        relation = Relation.demandeEnvoyee;
      } else if (relation == Relation.suivi) {
        relation = Relation.nonSuivi;
      }
      final f = await _s.api.get('/api/social/feed', {..._s.identity, 'profileUserId': cible, 'limit': 60});
      // Identifications : chargées à part, un échec ne bloque pas le profil.
      _s.api.get('/api/social/profile/$cible/tagged', {'viewerId': _s.id, 'viewerType': _s.identity['userType'] ?? 'student'}).then((t) {
        if (!mounted) return;
        final liste = [for (final l in (t is List ? t : const [])) if (l is Map) Map<String, dynamic>.from(l)];
        for (final l in liste) {
          _bruts['${l['id']}'] = l;
        }
        setState(() => _identifications = [for (final l in liste) tuileDepuisApi(l, _s.api.mediaUrl)]);
      }, onError: (_) {
        if (mounted) setState(() => _identifications = const []);
      });
      final lignes = f is List ? f : const [];
      if (!mounted) return;
      setState(() {
        profil = ProfilVue(
          id: p.id,
          pseudo: p.pseudo.isEmpty ? _s.username : p.pseudo,
          nom: p.nom,
          initiales: p.initiales,
          avatar: p.avatar,
          publications: p.publications == 0 ? lignes.length : p.publications,
          abonnes: p.abonnes,
          abonnements: p.abonnements,
          bio: p.bio,
          infos: p.infos,
          liens: p.liens,
          badge: p.badge,
          restreint: p.restreint,
        );
        _lignes = [for (final l in lignes) if (l is Map) Map<String, dynamic>.from(l)];
        for (final l in _lignes!) {
          _bruts['${l['id']}'] = l;
        }
        tuiles = [for (final l in _lignes!) if ('${l['media_type']}' != 'reel') tuileDepuisApi(l, _s.api.mediaUrl)];
        etat = EtatProfil.charge;
      });
    } catch (_) {
      if (mounted) setState(() => etat = EtatProfil.erreur);
    }
  }

  /// Publications chargées (grille, Reels, Combinés, identifications), par identifiant.
  final _bruts = <String, Map<String, dynamic>>{};

  /// Appui sur une tuile : la publication s'ouvre (Combiné : directement en lecture).
  void _ouvrirTuile(TuileVue t) {
    final f = widget.onTuile;
    if (f != null) {
      f(t);
      return;
    }
    final b = _bruts[t.id];
    if (b == null) return;
    final pub = publicationDepuisApi(b, _s.api.mediaUrl);
    if (pub == null) return;
    if (pub.format == FormatPublication.combine) {
      unawaited(chargerParties(_s, b, pub.id).then((parties) {
        if (!mounted) return;
        if (parties.isEmpty) {
          DetailPublication.ouvrir(context, pub, actif: Destination.profil);
          return;
        }
        Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => Scaffold(body: LectureCombineEnDirect(parties: parties, titre: pub.titre.isEmpty ? 'Combiné' : pub.titre))));
      }));
      return;
    }
    DetailPublication.ouvrir(context, pub, actif: Destination.profil);
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final p = profil;
    return ColoredBox(
      color: c.fond,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        SizedBox(height: MediaQuery.paddingOf(context).top),
        if (widget.membreId != null)
          _EnTeteMembre(titre: p == null ? '' : '@${p.pseudo}', onOptions: widget.onOptions ?? (p == null ? null : () => _menu(p)))
        else
          EnTeteMonProfil(
            bordure: vue == VueProfil.defile,
            titre: p == null ? '@${_pseudoSession(context)}' : '@${p.pseudo}',
            onCreer: widget.onCreer,
            onNotifications: widget.onNotifications,
            onParametres: widget.onParametres,
          ),
        Expanded(child: _corps(c, p)),
      ]),
    );
  }

  String _pseudoSession(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<SessionScope>()?.notifier?.username ?? '';

  Widget _corps(YannColors c, ProfilVue? p) {
    if (etat == EtatProfil.chargement) {
      return ListView(padding: const EdgeInsets.fromLTRB(16, 24, 16, 16), physics: const NeverScrollableScrollPhysics(), children: [
        for (var i = 0; i < 6; i++) ...[
          if (i > 0) const SizedBox(height: 16),
          Semantics(
            label: i == 0 ? 'Chargement du profil' : null,
            child: Container(height: 64, decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8))),
          ),
        ],
      ]);
    }
    if (etat == EtatProfil.indisponible) {
      return Align(
        alignment: Alignment.topCenter,
        child: EtatProfilVide(titre: 'Ce profil n’est pas disponible.', action: 'Retour', onAction: () => Navigator.maybePop(context)),
      );
    }
    if (etat == EtatProfil.erreur || p == null) {
      return Align(
        alignment: Alignment.topCenter,
        child: membre
            ? EtatProfilVide(titre: 'Impossible de charger ce profil', texte: 'Réessayez dans un instant.', action: 'Réessayer', onAction: charger)
            : EtatProfilVide(titre: 'Impossible de charger votre profil', texte: 'Vérifiez votre connexion et réessayez.', action: 'Réessayer', onAction: charger),
      );
    }
    switch (vue) {
      case VueProfil.avatarAgrandi:
        return Padding(
          padding: const EdgeInsets.only(top: 64),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Center(
              child: Container(
                width: 260,
                height: 260,
                decoration: BoxDecoration(shape: BoxShape.circle, color: c.surface, image: p.avatar == null ? null : DecorationImage(image: p.avatar!, fit: BoxFit.cover)),
              ),
            ),
            const SizedBox(height: 24),
            Padding(padding: const EdgeInsets.symmetric(horizontal: 24), child: Text(p.nom, style: YannText.titre20Serre.copyWith(color: c.texte))),
            const SizedBox(height: 24),
            Padding(padding: const EdgeInsets.symmetric(horizontal: 24), child: BoutonProfil('Fermer', onTap: () => setState(() => vue = VueProfil.normale))),
          ]),
        );
      case VueProfil.liens:
        return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          EtatProfilVide(titre: 'Liens de ${p.nom.split(' ').first}', texte: 'Choisissez un lien public.'),
          for (final (libelle, url) in p.liens) BoutonProfil(libelle, padding: 12, onTap: () => ouvrirLien(context, url)),
        ]);
      case VueProfil.defile:
        // Trois colonnes de même largeur, même taille de chiffre et de libellé.
        Widget stat(String v, String l) => SizedBox(
              width: 62,
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                Text(v, maxLines: 1, style: YannText.valeur14.copyWith(color: c.texte)),
                const SizedBox(height: 2),
                Text(l, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.legende9.copyWith(color: c.texteSecondaire)),
              ]),
            );
        return ListView(padding: EdgeInsets.zero, children: [
          SizedBox(
            height: 60,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
              child: Row(children: [
                AvatarYann(taille: 36, image: p.avatar, initiales: p.initiales, styleInitiales: YannText.medium13),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(p.nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.semi14Serre.copyWith(color: c.texte)),
                    const SizedBox(height: 2),
                    Text('@${p.pseudo}', maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.pseudo12Serre.copyWith(color: c.texteSecondaire)),
                  ]),
                ),
                const SizedBox(width: 12),
                stat(milliers(p.publications), 'Publications'),
                stat(milliers(p.abonnes), 'Abonnés'),
                stat(milliers(p.abonnements), 'Abonnements'),
              ]),
            ),
          ),
          SizedBox(
            height: 56,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
              child: Row(children: [
                Expanded(child: BoutonProfil('Modifier le profil', compact: true, onTap: widget.onModifier)),
                const SizedBox(width: 8),
                Expanded(child: BoutonProfil('Partager le profil', compact: true, onTap: widget.onPartager)),
              ]),
            ),
          ),
          OngletsProfil(actif: onglet, onChoisir: (o) => setState(() => onglet = o)),
          GrilleProfil(tuiles: tuiles, onTuile: _ouvrirTuile, compacte: true),
        ]);
      case VueProfil.enteteReduit:
        return ListView(padding: EdgeInsets.zero, children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 42, 20),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              SizedBox(width: 40, child: Text(p.initiales, style: YannText.titre18.copyWith(color: c.texte))),
              const SizedBox(width: 12),
              Expanded(child: Text('${p.nom}\n@${p.pseudo}', style: YannText.texte14.copyWith(color: c.texte))),
            ]),
          ),
          OngletsProfil(actif: onglet, onChoisir: (o) => setState(() => onglet = o)),
          GrilleProfil(tuiles: tuiles.take(6).toList(), onTuile: _ouvrirTuile),
        ]);
      case VueProfil.normale:
        final cache = membre && (relation == Relation.bloque || (widget.prive && relation != Relation.suivi));
        return ListView(padding: EdgeInsets.zero, children: [
          EnTeteProfil(
            p: p,
            onAvatar: () => setState(() => vue = VueProfil.avatarAgrandi),
            onLiens: p.liens.length > 1 ? () => setState(() => vue = VueProfil.liens) : null,
            onAbonnes: cache ? null : () => _liste(false, p.abonnes),
            onAbonnements: cache ? null : () => _liste(true, p.abonnements),
            note: membre
                ? (p.momentActif ? ('Moment actif', true) : (widget.vousSuit ? (relation == Relation.suivi ? ('Vous vous suivez', false) : ('Vous suit', false)) : null))
                : (p.momentActif ? ('Votre Moment est actif', false) : null),
            actions: membre ? _actionsMembre() : [
              BoutonProfil(
                'Modifier le profil',
                compact: true,
                onTap: widget.onModifier ??
                    () => Navigator.of(context)
                        .push(MaterialPageRoute(builder: (_) => Scaffold(body: ModifierProfil(profil: p))))
                        .then((_) => widget.profil == null ? charger() : null),
              ),
              BoutonProfil('Partager le profil', compact: true, onTap: widget.onPartager ?? () => _menu(p)),
            ],
          ),
          if (relation == Relation.bloque && membre)
            const EtatPrive(icone: YannIcons.utilisateurBloque, titre: 'Vous avez bloqué ce compte.')
          else if (cache)
            const EtatPrive(icone: YannIcons.cadenas, titre: 'Ce compte est privé', texte: 'Suivez ce compte pour voir ses publications et ses Reels.')
          else ...[
            OngletsProfil(actif: onglet, onChoisir: (o) => setState(() => onglet = o)),
            if (_lignes != null && onglet != OngletProfil.publications && !p.restreint)
              ..._ongletEnDirect(membre)
            else if (p.restreint)
              EtatProfilVide(titre: 'Compte temporairement restreint', texte: 'Certaines actions sont temporairement indisponibles.', action: 'Voir les informations', onAction: () {})
            else if (tuiles.isEmpty)
              membre
                  ? const EtatProfilVide(titre: 'Aucune publication pour le moment', texte: 'Les publications publiques apparaîtront ici.')
                  : EtatProfilVide(titre: 'Aucune publication pour le moment', texte: 'Partagez votre première publication.', action: 'Créer une publication', onAction: widget.onCreer)
            else
              GrilleProfil(tuiles: tuiles, onTuile: _ouvrirTuile),
          ],
        ]);
    }
  }

  List<Widget> _ongletEnDirect(bool membre) {
    final l = _lignes!;
    final absolue = _s.api.mediaUrl;
    ImageProvider? img(dynamic u) => u is String && u.isNotEmpty && !u.startsWith('[') ? CachedNetworkImageProvider(absolue(u)) : null;
    switch (onglet) {
      case OngletProfil.reels:
        final reels = [
          for (final r in l)
            if ('${r['media_type']}' == 'reel') ReelTuileVue(id: '${r['id']}', image: img(r['cover_url']), vues: vuesCourtes(int.tryParse('${r['views_count'] ?? r['views'] ?? 0}') ?? 0)),
        ];
        if (reels.isEmpty) return [_videOnglet(membre, 'Aucun Reel pour le moment', 'Créer un Reel')];
        return [GrilleReels(reels, onTap: (r) => _ouvrirTuile(TuileVue(id: r.id, image: r.image, format: FormatTuile.video)))];
      case OngletProfil.combines:
        final combines = <CombineCarteVue>[];
        for (final r in l) {
          if ('${r['media_type']}' != 'combined') continue;
          final extra = r['extra'] is Map ? Map<String, dynamic>.from(r['extra']) : const <String, dynamic>{};
          final parts = extra['parts'] is List ? extra['parts'] as List : const [];
          final premiere = parts.whereType<Map>().map((m) => m['url'] ?? m['media_url']).whereType<String>().firstOrNull;
          combines.add(CombineCarteVue(
            id: '${r['id']}',
            titre: '${extra['title'] ?? '${r['content'] ?? 'Combiné'}'.split('\n').first}',
            parties: parts.length,
            couverture: img(extra['cover'] ?? premiere),
          ));
        }
        if (combines.isEmpty) return [_videOnglet(membre, 'Aucun Combiné pour le moment', 'Créer un Combiné')];
        return [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Column(children: [
              for (final (i, k) in combines.indexed) ...[
                if (i > 0) const SizedBox(height: 12),
                CarteCombine(k, onTap: () => _ouvrirTuile(TuileVue(id: k.id, image: k.couverture))),
              ],
            ]),
          ),
        ];
      case OngletProfil.identifications:
      case OngletProfil.publications:
        final ids = _identifications;
        if (ids == null) return [const Padding(padding: EdgeInsets.all(24), child: Center(child: CircularProgressIndicator.adaptive()))];
        if (ids.isEmpty) {
          return [
            EtatProfilVide(
              titre: 'Aucune identification visible',
              texte: membre ? 'Les publications où ce compte est identifié apparaîtront ici.' : 'Les publications où vous êtes identifié apparaîtront ici.',
            ),
          ];
        }
        return [GrilleProfil(tuiles: ids, onTuile: _ouvrirTuile)];
    }
  }

  Widget _videOnglet(bool membre, String titre, String action) => EtatProfilVide(
        titre: titre,
        texte: membre ? 'Les contenus accessibles apparaîtront ici.' : 'Vos contenus apparaîtront ici.',
        action: membre ? null : action,
        onAction: membre ? null : widget.onCreer,
      );

  void _menu(ProfilVue p) => MenuProfil.ouvrir(
        context,
        moiMeme
            ? MenuProfil(
                pseudo: p.pseudo,
                lien: 'https://yann.horyzonshq.tech/profil/${p.pseudo}',
                etape: EtapeMenu.moi,
                onParametres: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const ParcoursParametres())),
              )
            : MenuProfil(
          pseudo: p.pseudo,
          lien: 'https://yann.horyzonshq.tech/profil/${p.pseudo}',
          etape: relation == Relation.bloque ? EtapeMenu.bloque : (widget.prive && relation != Relation.suivi ? EtapeMenu.prive : EtapeMenu.compact),
          suivi: relation == Relation.suivi,
          demande: relation == Relation.demandeEnvoyee,
          onSuivre: _basculerSuivi,
          onNePlusSuivre: () async {
            await _s.api.post('/api/social/follow', {'followerId': _s.id, 'followerType': _s.identity['userType'], 'followingId': widget.membreId, 'followingType': 'student'});
            if (mounted) setState(() => relation = Relation.nonSuivi);
          },
          onBloquer: () async {
            await _s.api.post('/api/social/block', {..._s.identity, 'blockedId': widget.membreId});
            if (mounted) setState(() => relation = Relation.bloque);
          },
          onDebloquer: () async {
            await _s.api.post('/api/social/unblock', {..._s.identity, 'blockedId': widget.membreId});
            if (mounted) setState(() => relation = Relation.nonSuivi);
          },
          onSignaler: (motif, precisions) => _s.api.post('/api/reports', {..._s.identity, 'targetType': 'user', 'targetId': widget.membreId, 'reason': motif, 'details': precisions}),
        ),
      );

  void _liste(bool abonnements, int total) => Navigator.of(context).push(MaterialPageRoute(
        builder: (_) => Scaffold(body: ListePersonnes(abonnements: abonnements, total: total, userId: widget.membreId)),
      ));

  List<Widget> _actionsMembre() {
    if (relation == Relation.bloque) {
      return [
        BoutonProfil('Débloquer', compact: true, principal: true, onTap: widget.onSuivre),
        BoutonProfil('Retour', compact: true, onTap: () => Navigator.maybePop(context)),
      ];
    }
    // Libellés et styles du design system (Yann/Recherche/Résultat personne) :
    // Suivre / Demander en bouton plein ; Abonné / Demandé en bouton surface.
    final (libelle, principal) = switch (relation) {
      Relation.suivi => ('Abonné  ⌄', false),
      Relation.demandeEnvoyee => ('Demandé', false),
      _ => (widget.prive ? 'Demander' : 'Suivre', true),
    };
    final suivre = BoutonProfil(libelle, compact: true, principal: principal, onTap: _basculerSuivi);
    final message = widget.messageAutorise && !(widget.prive && relation != Relation.suivi);
    return [suivre, if (message) BoutonProfil('Message', compact: true, onTap: widget.onMessage ?? (widget.membreId == null ? null : () => demarrerConversation(context, {'id': widget.membreId, 'name': profil?.nom ?? '', 'username': (profil?.pseudo ?? '').replaceFirst('@', '')})))];
  }

  Future<void> _basculerSuivi() async {
    widget.onSuivre?.call();
    if (widget.membreId == null || widget.profil != null) return;
    final avant = relation;
    setState(() => relation = relation == Relation.nonSuivi ? (widget.prive ? Relation.demandeEnvoyee : Relation.suivi) : Relation.nonSuivi);
    try {
      final r = await _s.api.post('/api/social/follow', {'followerId': _s.id, 'followerType': _s.identity['userType'], 'followingId': widget.membreId, 'followingType': 'student'});
      if (r is Map && r.containsKey('followed') && mounted) {
        final suivi = r['followed'] == true;
        Suivis.instance.maj([widget.membreId, profil?.id], suivi);
        setState(() => relation = suivi ? Relation.suivi : (r['requested'] == true ? Relation.demandeEnvoyee : Relation.nonSuivi));
      }
    } catch (_) {
      if (mounted) setState(() => relation = avant);
    }
  }
}

TuileVue tuileDepuisApi(Map<String, dynamic> p, String Function(String) absolue) {
  final type = '${p['media_type'] ?? ''}'.toLowerCase();
  final url = p['media_url'];
  String? premiere;
  var plusieurs = false;
  if (url is List && url.isNotEmpty) {
    premiere = '${url.first is Map ? (url.first as Map)['url'] : url.first}';
    plusieurs = url.length > 1;
  } else if (url is String && url.isNotEmpty) {
    premiere = url.startsWith('[') ? null : url;
  }
  final video = type.contains('video') || type == 'reel';
  final image = video ? p['cover_url'] as String? : premiere;
  return TuileVue(
    id: '${p['id']}',
    image: image == null || image.isEmpty ? null : CachedNetworkImageProvider(absolue(image)),
    format: image == null && !video ? FormatTuile.memo : (video ? FormatTuile.video : (plusieurs ? FormatTuile.carrousel : FormatTuile.photo)),
    extrait: '${p['content'] ?? ''}'.trim(),
    auteur: '${(p['author'] is Map ? (p['author'] as Map)['username'] : null) ?? ''}',
  );
}

class EnTeteMonProfil extends StatelessWidget {
  const EnTeteMonProfil({super.key, required this.titre, this.onCreer, this.onNotifications, this.onParametres, this.creer = true, this.bordure = false});
  final String titre;
  /// Filet bas (en-tête compact quand le profil défile).
  final bool bordure;
  /// Bouton « Créer » (absent sur les contenus d'un membre).
  final bool creer;
  final VoidCallback? onCreer, onNotifications, onParametres;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Container(
      height: 56,
      foregroundDecoration: bordure ? BoxDecoration(border: Border.all(color: c.bordure)) : null,
      child: Row(children: [
        const SizedBox(width: 16),
        Expanded(child: Semantics(header: true, child: Text(titre, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.semi16.copyWith(color: c.texte)))),
        const SizedBox(width: 4),
        // Même gabarit que l'en-tête du fil : zones 36-38, pictogrammes 17-19.
        if (creer) Touche(libelle: 'Créer', onTap: onCreer, taille: 38, child: const Pictogramme(picPlus, taille: Size(17, 17))),
        Touche(libelle: 'Notifications', onTap: onNotifications, taille: 36, child: const Pictogramme(picCloche, taille: Size(19, 19))),
        Touche(libelle: 'Paramètres', onTap: onParametres, taille: 36, child: const Pictogramme(picReglages, taille: Size(19, 19))),
        const SizedBox(width: 10),
      ]),
    );
  }
}

/// « En-tête de profil » : padding 16, intervalles 12.
class EnTeteProfil extends StatelessWidget {
  const EnTeteProfil({super.key, required this.p, this.actions = const [], this.onAvatar, this.onLiens, this.onAbonnes, this.onAbonnements, this.note});
  final ProfilVue p;
  /// Ligne sous les actions (texte, en couleur du texte ?).
  final (String, bool)? note;
  final List<Widget> actions;
  final VoidCallback? onAvatar, onLiens, onAbonnes, onAbonnements;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    // Les trois libellés partagent la même taille : réduite ensemble si le plus long ne tient pas.
    const libelles = ['Publications', 'Abonnés', 'Abonnements'];
    double taille = 13.5;
    Widget compteur(int v, String l, VoidCallback? onTap) => Expanded(
          child: Semantics(
            button: onTap != null,
            label: '$v $l',
            excludeSemantics: true,
            child: GestureDetector(
              onTap: onTap,
              // Comme Instagram : chiffre 17 en gras, libellé 13.
              child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.center, children: [
                Text(milliers(v), maxLines: 1, textAlign: TextAlign.center, style: YannText.compteur18.copyWith(color: c.texte, fontSize: 18, fontWeight: FontWeight.w700, fontVariations: const [FontVariation('wght', 700)])),
                const SizedBox(height: 2),
                Text(l, maxLines: 1, softWrap: false, textAlign: TextAlign.center, overflow: TextOverflow.clip, textScaler: TextScaler.noScaling, style: YannText.regular13.copyWith(color: c.texte, fontSize: taille, height: 1.2)),
              ]),
            ),
          ),
        );
    final enfants = <Widget>[
      SizedBox(
        height: 88,
        child: Row(children: [
          Semantics(
            button: true,
            label: 'Agrandir la photo de profil',
            excludeSemantics: true,
            child: GestureDetector(
              onTap: onAvatar,
              child: AvatarYann(
                taille: 88,
                image: p.avatar,
                initiales: p.initiales,
                styleInitiales: YannText.initiales24,
                bord: p.momentActif ? c.texte : null,
                epaisseurBord: p.momentActif ? 3 : 1,
              ),
            ),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: LayoutBuilder(builder: (context, box) {
              final cellule = (box.maxWidth - 8) / 3;
              var plusLong = 0.0;
              for (final l in libelles) {
                final tp = TextPainter(text: TextSpan(text: l, style: YannText.regular13.copyWith(fontSize: 13.5, height: 1.2)), textDirection: TextDirection.ltr, maxLines: 1)..layout();
                if (tp.width > plusLong) plusLong = tp.width;
              }
              taille = plusLong > cellule - 2 ? 13.5 * (cellule - 2) / plusLong : 13.5;
              return Row(children: [
                compteur(p.publications, libelles[0], null),
                const SizedBox(width: 4),
                compteur(p.abonnes, libelles[1], onAbonnes),
                const SizedBox(width: 4),
                compteur(p.abonnements, libelles[2], onAbonnements),
              ]);
            }),
          ),
        ]),
      ),
      if (p.badge)
        SizedBox(
          height: 40,
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            SizedBox(
              height: 22,
              child: Row(children: [
                Text(p.nom, style: YannText.nom14Serre.copyWith(color: c.texte)),
                const SizedBox(width: 8),
                Semantics(
                  label: 'Badge Yann',
                  // Même badge que sur le web (« badge-check » au trait).
                  child: const ExcludeSemantics(child: Pictogramme(picBadgeOfficiel, taille: Size(19, 19))),
                ),
              ]),
            ),
            const SizedBox(height: 2),
            Text('@${p.pseudo}', style: YannText.pseudo12Serre.copyWith(color: c.texteSecondaire)),
          ]),
        )
      else
        SizedBox(
          height: 44,
          child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(p.nom, style: YannText.nom14.copyWith(color: c.texte)),
            const SizedBox(height: 4),
            Text('@${p.pseudo}', style: YannText.meta12.copyWith(color: c.texteSecondaire)),
          ]),
        ),
      if (p.bio.isNotEmpty) Text(p.bio, style: YannText.regular15.copyWith(color: c.texte)),
      if (p.infos.isNotEmpty) Text(p.infos, style: YannText.regular13.copyWith(color: c.texteSecondaire)),
      if (p.liens.isNotEmpty)
        Semantics(
          link: true,
          label: p.liens.length > 1 ? 'Liens publics : ${p.liens.first.$1} et ${p.liens.length - 1} autres' : 'Lien : ${p.liens.first.$1}',
          excludeSemantics: true,
          child: GestureDetector(
            onTap: onLiens ?? () => ouvrirLien(context, p.liens.first.$2),
            child: SizedBox(
              height: 24,
              child: Row(children: [
                SizedBox.square(dimension: 24, child: Center(child: YannIcon(YannIcons.lien, taille: 22, couleur: c.texte))),
                const SizedBox(width: 4),
                Expanded(child: Text(p.liens.first.$1, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.regular13.copyWith(color: c.texte))),
                if (p.liens.length > 1) ...[
                  const SizedBox(width: 4),
                  SizedBox(
                    width: 90,
                    child: Text('et ${p.liens.length - 1} autre${p.liens.length > 2 ? 's' : ''}', textAlign: TextAlign.right, style: YannText.meta12.copyWith(color: c.texteSecondaire)),
                  ),
                ],
              ]),
            ),
          ),
        ),
      if (actions.isNotEmpty)
        SizedBox(
          height: 44,
          child: Row(children: [
            for (var i = 0; i < actions.length; i++) ...[if (i > 0) const SizedBox(width: 8), Expanded(child: actions[i])],
          ]),
        ),
      if (note != null) Text(note!.$1, style: YannText.meta12.copyWith(color: note!.$2 ? c.texte : c.texteSecondaire)),
    ];
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        for (var i = 0; i < enfants.length; i++) ...[if (i > 0) const SizedBox(height: 12), enfants[i]],
      ]),
    );
  }
}

/// Ouvre un lien public dans le navigateur du système.
/// 2416 → « 2 416 » (séparateur des milliers du Figma).
String milliers(int v) => v.toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ' ');

Future<void> ouvrirLien(BuildContext context, String url) async {
  final u = Uri.tryParse(url.startsWith('http') ? url : 'https://$url');
  if (u != null) await launchUrl(u, mode: LaunchMode.externalApplication);
}

/// Bouton de profil : fond surface, rayon 8. [compact] : 13 Semi + bord (actions du profil).
class BoutonProfil extends StatelessWidget {
  const BoutonProfil(this.libelle, {super.key, this.onTap, this.compact = false, this.padding = 12, this.principal = false});
  final String libelle;
  final VoidCallback? onTap;
  final bool compact;
  /// Fond action (blanc en sombre), texte action.
  final bool principal;
  final double padding;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Semantics(
      button: true,
      label: libelle,
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Container(
          height: 44,
          alignment: Alignment.center,
          padding: EdgeInsets.symmetric(horizontal: padding),
          decoration: BoxDecoration(
            color: principal ? c.actionFond : (compact ? c.surface : c.surfaceSecondaire),
            border: compact ? Border.all(color: principal ? c.actionFond : c.bordure) : null,
            borderRadius: BorderRadius.circular(8),
          ),
          child: Text(libelle, maxLines: 1, overflow: TextOverflow.ellipsis, textAlign: TextAlign.center, style: (compact ? YannText.semi13 : YannText.bouton14).copyWith(color: principal ? c.actionTexte : c.texte)),
        ),
      ),
    );
  }
}

/// « État vide » du profil : padding 24/44, titre 18, texte 14, bouton 44.
class EtatProfilVide extends StatelessWidget {
  const EtatProfilVide({super.key, required this.titre, this.texte, this.action, this.onAction});
  final String titre;
  final String? texte, action;
  final VoidCallback? onAction;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 44, 24, 32),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Semantics(header: true, child: Text(titre, textAlign: TextAlign.center, style: YannText.titre18.copyWith(color: c.texte))),
        if (texte != null) ...[const SizedBox(height: 16), Text(texte!, textAlign: TextAlign.center, style: YannText.texte14.copyWith(color: c.texteSecondaire))],
        if (action != null) ...[const SizedBox(height: 16), BoutonProfil(action!, onTap: onAction)],
      ]),
    );
  }
}

/// « Onglets de contenus » : 4 × 97,5, icône 20, libellé 10 ; actif souligné de 2.
class OngletsProfil extends StatelessWidget {
  const OngletsProfil({super.key, required this.actif, required this.onChoisir, this.encadre = false});
  final OngletProfil actif;
  /// Variante « onglet encadré » (Figma, contenus) : actif 100,5 bordé de 2, autres 96,5 ;
  /// « Publications » garde sa graisse 600.
  final bool encadre;
  final ValueChanged<OngletProfil> onChoisir;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    const libelles = ['Publications', 'Reels', 'Combinés', 'Identifications'];
    const pics = [picGrille, picReelsProfil, picCombine, picIdentifications];
    return Container(
      height: 60,
      foregroundDecoration: BoxDecoration(border: Border(top: BorderSide(color: c.bordure), bottom: BorderSide(color: c.bordure))),
      child: Row(children: [
        for (final o in OngletProfil.values)
          // Largeurs proportionnelles (390 px dans le Figma) : jamais de débordement.
          Expanded(
            flex: encadre ? (o == actif ? 1005 : 965) : 1,
            child: Semantics(
              selected: o == actif,
              button: true,
              label: libelles[o.index],
              excludeSemantics: true,
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () => onChoisir(o),
                child: Container(
                  foregroundDecoration: o != actif
                      ? null
                      : BoxDecoration(border: encadre ? Border.all(color: c.texte, width: 2) : Border(bottom: BorderSide(color: c.texte, width: 2))),
                  child: Column(children: [
                    const SizedBox(height: 12),
                    SizedBox(
                      width: 20,
                      height: 20,
                      child: OverflowBox(
                        alignment: Alignment.topLeft,
                        maxWidth: 24,
                        maxHeight: 24,
                        // Combiné : symbole de 24 dans une case de 20 (Figma), toujours couleur texte.
                        child: Pictogramme(pics[o.index], couleur: o == OngletProfil.combines ? null : (o == actif ? c.texte : c.texteSecondaire)),
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      libelles[o.index],
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: ((encadre ? o == OngletProfil.publications : o == actif) ? YannText.legende10Actif : YannText.legende10)
                          .copyWith(color: o == actif ? c.texte : c.texteSecondaire),
                    ),
                  ]),
                ),
              ),
            ),
          ),
      ]),
    );
  }
}

/// Grille 3 colonnes de tuiles 127,3 × 128 (intervalle 4).
class GrilleProfil extends StatelessWidget {
  const GrilleProfil({super.key, required this.tuiles, this.onTuile, this.compacte = false});
  final List<TuileVue> tuiles;
  /// Mémo en 13/16,9 et 12/14,5 (profil défilé).
  final bool compacte;
  final void Function(TuileVue t)? onTuile;
  @override
  Widget build(BuildContext context) {
    final rangees = <List<TuileVue>>[];
    for (var i = 0; i < tuiles.length; i += 3) {
      rangees.add(tuiles.sublist(i, i + 3 > tuiles.length ? tuiles.length : i + 3));
    }
    return Column(children: [
      for (var r = 0; r < rangees.length; r++) ...[
        if (r > 0) const SizedBox(height: 4),
        SizedBox(
          height: 128,
          child: Row(children: [
            for (var i = 0; i < 3; i++) ...[
              if (i > 0) const SizedBox(width: 4),
              Expanded(child: i < rangees[r].length ? TuileProfil(rangees[r][i], compacte: compacte, onTap: onTuile == null ? null : () => onTuile!(rangees[r][i])) : const SizedBox()),
            ],
          ]),
        ),
      ],
    ]);
  }
}

class TuileProfil extends StatelessWidget {
  const TuileProfil(this.t, {super.key, this.onTap, this.compacte = false});
  final TuileVue t;
  final bool compacte;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final memo = t.format == FormatTuile.memo;
    return Semantics(
      button: true,
      label: memo ? 'Mémo : ${t.extrait}' : switch (t.format) { FormatTuile.video => 'Vidéo', FormatTuile.carrousel => 'Album', _ => 'Photo' },
      excludeSemantics: true,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          decoration: BoxDecoration(color: c.surface, image: memo || t.image == null ? null : DecorationImage(image: t.image!, fit: BoxFit.cover)),
          child: memo
              ? Padding(
                  padding: const EdgeInsets.all(12),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    SizedBox(
                      height: compacte ? 51 : 72,
                      child: Text(
                        t.extrait,
                        maxLines: compacte ? 3 : 4,
                        overflow: TextOverflow.ellipsis,
                        style: compacte ? YannText.semi13.copyWith(height: 16.9 / 13, color: c.texte) : YannText.semi14.copyWith(height: 18.2 / 14, color: c.texte),
                      ),
                    ),
                    SizedBox(height: compacte ? 8 : 12),
                    Text(t.auteur, maxLines: 1, overflow: TextOverflow.ellipsis, style: (compacte ? YannText.semi12Auto.copyWith(fontVariations: const [FontVariation.weight(400)]) : YannText.regular13).copyWith(color: c.texteSecondaire)),
                  ]),
                )
              : (t.format == FormatTuile.photo
                  ? null
                  : Align(
                      alignment: Alignment.topRight,
                      child: Container(
                        margin: const EdgeInsets.all(8),
                        width: 24,
                        height: 24,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(color: YannColors.mediaNoir.withValues(alpha: 0.7), borderRadius: BorderRadius.circular(4)),
                        child: YannIcon(t.format == FormatTuile.video ? YannIcons.lecture : YannIcons.copier, taille: 16, couleur: YannColors.mediaBlanc),
                      ),
                    )),
        ),
      ),
    );
  }
}

/// En-tête d'un membre : retour (44), @pseudo 17 Semi, options (44).
class _EnTeteMembre extends StatelessWidget {
  const _EnTeteMembre({required this.titre, this.onOptions});
  final String titre;
  final VoidCallback? onOptions;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return SizedBox(
      height: 56,
      child: Row(children: [
        const SizedBox(width: 8),
        Touche(libelle: 'Retour', onTap: () => Navigator.maybePop(context), child: YannIcon(YannIcons.retour, taille: 22, epaisseur: 1.6, couleur: c.texte)),
        const SizedBox(width: 4),
        Expanded(child: Semantics(header: true, child: Text(titre, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.titre17.copyWith(height: 20.6 / 17, color: c.texte)))),
        const SizedBox(width: 8),
        Touche(libelle: 'Options du profil', onTap: onOptions, child: YannIcon(YannIcons.options, taille: 22, couleur: c.texte)),
      ]),
    );
  }
}

/// État d'un compte privé ou bloqué : icône 22, titre 15 Semi, texte 15.
class EtatPrive extends StatelessWidget {
  const EtatPrive({super.key, required this.icone, required this.titre, this.texte});
  final YannIconData icone;
  final String titre;
  final String? texte;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 48, 24, 48),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        SizedBox(height: 44, child: Center(child: YannIcon(icone, taille: 22, couleur: c.texte))),
        const SizedBox(height: 16),
        Semantics(header: true, child: Text(titre, textAlign: TextAlign.center, style: YannText.semi15.copyWith(color: c.texte))),
        if (texte != null) ...[
          const SizedBox(height: 16),
          Text(texte!, textAlign: TextAlign.center, style: YannText.regular15.copyWith(color: c.texteSecondaire)),
        ],
      ]),
    );
  }
}
