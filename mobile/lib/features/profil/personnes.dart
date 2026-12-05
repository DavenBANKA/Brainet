// 08A — sections 91 « Abonnés » et 92 « Abonnements » : liste, recherche, états, menus, confirmations.
import 'package:cached_network_image/cached_network_image.dart';
import 'dart:async';

import 'package:flutter/material.dart';

import '../../core/session.dart';
import '../../core/suivis.dart';
import '../../ui/icons.dart';
import '../../ui/pictos.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import 'profil_screen.dart';

/// Relation affichée sur le bouton de suivi d'une ligne.
enum SuiviLigne { suivre, abonne, demander, demande }

class PersonneVue {
  const PersonneVue({
    required this.id,
    required this.nom,
    required this.pseudo,
    this.initiales = '',
    this.avatar,
    this.officiel = false,
    this.contexte = '',
    this.suivi = SuiviLigne.suivre,
  });
  final String id, nom, pseudo, initiales;
  final ImageProvider? avatar;
  final bool officiel;
  /// « Vous suit », « Suivi par Claire »…
  final String contexte;
  final SuiviLigne suivi;

  PersonneVue avec(SuiviLigne s) => PersonneVue(id: id, nom: nom, pseudo: pseudo, initiales: initiales, avatar: avatar, officiel: officiel, contexte: contexte, suivi: s);
}

enum EtatListe { charge, chargement, pagination, erreur, inaccessible, masquee }

/// Feuille ouverte au-dessus de la liste.
enum FeuilleListe {
  aucune,
  menu,
  confirmationRetrait,
  echecRetrait,
  confirmationNePlusSuivre,
  sourdinePublications,
  sourdineMoments,
}

/// Écran « Abonnés · n » ou « Abonnements · n ».
class ListePersonnes extends StatefulWidget {
  const ListePersonnes({
    super.key,
    required this.abonnements,
    required this.total,
    this.userId,
    this.personnes,
    this.etat,
    this.recherche = '',
    this.feuille = FeuilleListe.aucune,
    this.cible,
    this.confirmation,
  });
  /// false : abonnés ; true : abonnements.
  final bool abonnements;
  final int total;
  final String? userId;
  /// Captures : liste et état imposés.
  final List<PersonneVue>? personnes;
  final EtatListe? etat;
  final String recherche;
  final FeuilleListe feuille;
  /// Pseudo visé par la feuille (sans @).
  final String? cible;
  /// Message de confirmation affiché sous la liste (après une action).
  final String? confirmation;

  @override
  State<ListePersonnes> createState() => _ListePersonnesState();
}

class _ListePersonnesState extends State<ListePersonnes> {
  late List<PersonneVue> personnes = widget.personnes ?? const [];
  late EtatListe etat = widget.etat ?? (widget.personnes == null ? EtatListe.chargement : EtatListe.charge);
  late final recherche = TextEditingController(text: widget.recherche)..addListener(() => setState(() {}));
  late FeuilleListe feuille = widget.feuille;
  late String? cible = widget.cible;
  late String? confirmation = widget.confirmation;
  late int total = widget.total;

  @override
  void initState() {
    super.initState();
    if (widget.personnes == null) WidgetsBinding.instance.addPostFrameCallback((_) => unawaited(charger()));
  }

  @override
  void dispose() {
    recherche.dispose();
    super.dispose();
  }

  Session get _s => SessionScope.of(context);

  Future<void> charger() async {
    setState(() => etat = EtatListe.chargement);
    try {
      final id = widget.userId ?? _s.id;
      final r = await _s.api.get('/api/social/profile/$id/${widget.abonnements ? 'following' : 'followers'}');
      final cle = widget.abonnements ? 'following' : 'follower';
      final l = <PersonneVue>[];
      for (final row in (r is List ? r : const [])) {
        if (row is! Map) continue;
        // L'API renvoie { follower_id | following_id, profile: {…}, isFollowing }.
        final a = row['profile'] is Map ? Map<String, dynamic>.from(row['profile']) : (row[cle] is Map ? Map<String, dynamic>.from(row[cle]) : Map<String, dynamic>.from(row));
        final nom = '${a['displayName'] ?? a['name'] ?? [a['first_name'], a['last_name']].where((e) => e != null && '$e'.isNotEmpty).join(' ')}'.trim();
        final av = a['avatar_url'] ?? a['avatarUrl'];
        l.add(PersonneVue(
          id: '${a['id'] ?? row['${cle}_id'] ?? ''}',
          nom: nom.isEmpty ? 'Membre Yann' : nom,
          pseudo: '${a['username'] ?? (a['settings'] is Map ? a['settings']['username'] : null) ?? ''}',
          initiales: initialesDe(nom),
          avatar: av is String && av.isNotEmpty ? CachedNetworkImageProvider(_s.api.mediaUrl(av)) : null,
          officiel: a['is_verified'] == true,
          suivi: widget.abonnements && (widget.userId == null || widget.userId == _s.id) ? SuiviLigne.abonne : (row['isFollowing'] == true ? SuiviLigne.abonne : SuiviLigne.suivre),
        ));
      }
      if (mounted) setState(() {
        personnes = l;
        etat = EtatListe.charge;
      });
    } catch (_) {
      if (mounted) setState(() => etat = EtatListe.erreur);
    }
  }

  void _ouvrirMenu(PersonneVue p) => setState(() {
        cible = p.pseudo;
        feuille = FeuilleListe.menu;
      });

  void _fermer() => setState(() => feuille = FeuilleListe.aucune);

  Future<void> _retirer() async {
    final pseudo = cible;
    final avant = personnes;
    setState(() {
      personnes = personnes.where((p) => p.pseudo != pseudo).toList();
      feuille = FeuilleListe.aucune;
    });
    try {
      final p = avant.firstWhere((e) => e.pseudo == pseudo);
      await _s.api.post('/api/social/followers/remove', {..._s.identity, 'followerId': p.id});
      if (mounted) setState(() {
        total--;
        confirmation = '@$pseudo a été retiré de vos abonnés.';
      });
    } catch (_) {
      if (mounted) setState(() {
        personnes = avant;
        feuille = FeuilleListe.echecRetrait;
      });
    }
  }

  Future<void> _nePlusSuivre() async {
    final pseudo = cible;
    final avant = personnes;
    setState(() {
      personnes = personnes.where((p) => p.pseudo != pseudo).toList();
      feuille = FeuilleListe.aucune;
    });
    try {
      final p = avant.firstWhere((e) => e.pseudo == pseudo);
      final r = await _s.api.post('/api/social/follow', {'followerId': _s.id, 'followerType': _s.identity['userType'], 'followingId': p.id, 'followingType': 'student'});
      if (r is Map && r.containsKey('followed')) Suivis.instance.maj([p.id], r['followed'] == true);
      if (mounted) setState(() {
        total--;
        confirmation = 'Vous ne suivez plus @$pseudo.';
      });
    } catch (_) {
      if (mounted) setState(() => personnes = avant);
    }
  }

  void _basculer(int i) {
    final p = personnes[i];
    final s = switch (p.suivi) {
      SuiviLigne.suivre => SuiviLigne.abonne,
      SuiviLigne.demander => SuiviLigne.demande,
      SuiviLigne.abonne => SuiviLigne.suivre,
      SuiviLigne.demande => SuiviLigne.demander,
    };
    setState(() => personnes = [...personnes]..[i] = p.avec(s));
    if (widget.personnes == null) {
      unawaited(_s.api.post('/api/social/follow', {'followerId': _s.id, 'followerType': _s.identity['userType'], 'followingId': p.id, 'followingType': 'student'}).catchError((_) {
        if (mounted) setState(() => personnes = [...personnes]..[i] = p);
        return null;
      }));
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final mq = MediaQuery.of(context);
    final mot = widget.abonnements ? 'abonnements' : 'abonnés';
    final q = recherche.text.trim().toLowerCase();
    // Liste fournie (captures, résultats déjà filtrés) : affichée telle quelle ; sinon filtre local.
    final visibles = q.isEmpty || widget.personnes != null
        ? personnes
        : personnes.where((p) => p.nom.toLowerCase().contains(q) || p.pseudo.toLowerCase().contains(q)).toList();
    return ColoredBox(
      color: c.fond,
      child: Stack(children: [
        Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          SizedBox(height: mq.padding.top),
          SizedBox(
            height: 56,
            child: Row(children: [
              const SizedBox(width: 8),
              Touche(libelle: 'Retour', onTap: () => Navigator.maybePop(context), child: YannIcon(YannIcons.retour, taille: 22, couleur: c.texte)),
              const SizedBox(width: 4),
              Expanded(
                child: Semantics(
                  header: true,
                  child: Text('${widget.abonnements ? 'Abonnements' : 'Abonnés'} · $total', style: YannText.titre17.copyWith(height: 20.6 / 17, color: c.texte)),
                ),
              ),
            ]),
          ),
          Expanded(
            child: ListView(padding: EdgeInsets.zero, children: [
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  Text('Rechercher parmi les $mot', style: YannText.medium13.copyWith(color: c.texte)),
                  const SizedBox(height: 8),
                  Container(
                    height: 52,
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    alignment: Alignment.centerLeft,
                    decoration: BoxDecoration(color: c.surfaceSecondaire, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(12)),
                    child: TextField(
                      controller: recherche,
                      maxLines: 1,
                      textInputAction: TextInputAction.search,
                      style: YannText.regular15.copyWith(color: c.texte),
                      cursorColor: c.texte,
                      decoration: InputDecoration(isCollapsed: true, contentPadding: EdgeInsets.zero, filled: false, border: InputBorder.none, enabledBorder: InputBorder.none, focusedBorder: InputBorder.none, disabledBorder: InputBorder.none, 
                        hintText: 'Rechercher',
                        hintStyle: YannText.regular15.copyWith(color: c.texte),
                      ).copyWith(isDense: true, filled: false),
                    ),
                  ),
                ]),
              ),
              ..._contenu(c, visibles, q.isNotEmpty),
            ]),
          ),
        ]),
        if (feuille != FeuilleListe.aucune) ...[
          Positioned.fill(
            top: mq.padding.top + 56,
            child: GestureDetector(onTap: _fermer, child: ColoredBox(color: YannColors.mediaNoir.withValues(alpha: 0.55))),
          ),
          Positioned(left: 0, right: 0, bottom: 0, child: _feuille()),
        ],
      ]),
    );
  }

  List<Widget> _contenu(YannColors c, List<PersonneVue> visibles, bool enRecherche) {
    switch (etat) {
      case EtatListe.chargement:
        return [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 24, 16, 0),
            child: Semantics(
              label: 'Chargement de la liste',
              child: Column(children: [
                for (var i = 0; i < 6; i++) ...[
                  if (i > 0) const SizedBox(height: 16),
                  Container(height: 64, decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8))),
                ],
              ]),
            ),
          ),
        ];
      case EtatListe.erreur:
        return [EtatProfilVide(titre: 'Impossible de charger la liste', texte: 'Vérifiez votre connexion et réessayez.', action: 'Réessayer', onAction: charger)];
      case EtatListe.inaccessible:
        return const [EtatProfilVide(titre: 'Ce profil n’est pas disponible.')];
      case EtatListe.masquee:
        return const [EtatProfilVide(titre: 'Cette liste n’est pas accessible', texte: 'La confidentialité de ce compte limite l’accès à cette liste.')];
      case EtatListe.charge:
      case EtatListe.pagination:
        break;
    }
    if (visibles.isEmpty) {
      return [
        enRecherche
            ? const EtatProfilVide(titre: 'Aucun résultat', texte: 'Essayez un autre nom ou pseudo.')
            : EtatProfilVide(titre: widget.abonnements ? 'Aucun abonnement pour le moment' : 'Aucun abonné pour le moment'),
      ];
    }
    return [
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          for (final p in visibles)
            LignePersonne(
              p,
              soi: p.id == _s.id || p.id == '${_s.user?['uid'] ?? ''}',
              onSuivre: () => _basculer(personnes.indexOf(p)),
              onOptions: () => _ouvrirMenu(p),
            ),
          if (etat == EtatListe.pagination)
            Semantics(liveRegion: true, child: Text('Chargement des membres suivants…', style: YannText.meta12.copyWith(color: c.texteSecondaire))),
        ]),
      ),
      if (confirmation != null)
        Semantics(liveRegion: true, child: Text(confirmation!, style: YannText.texte14.copyWith(color: c.texte))),
    ];
  }

  Widget _feuille() {
    final p = '@${cible ?? ''}';
    return switch (feuille) {
      FeuilleListe.menu => widget.abonnements
          ? FeuilleProfil(titre: p, actions: [
              ActionFeuille('Voir le profil', () => _fermer()),
              ActionFeuille('Ajouter aux favoris de suivi', () => _fermer()),
              ActionFeuille('Mettre les publications en sourdine', () => setState(() => feuille = FeuilleListe.sourdinePublications)),
              ActionFeuille('Mettre les Moments en sourdine', () => setState(() => feuille = FeuilleListe.sourdineMoments)),
              ActionFeuille('Ne plus suivre', () => setState(() => feuille = FeuilleListe.confirmationNePlusSuivre)),
            ])
          : FeuilleProfil(titre: p, actions: [
              ActionFeuille('Retirer cet abonné', () => setState(() => feuille = FeuilleListe.confirmationRetrait)),
              ActionFeuille('Bloquer', _fermer, destructif: true),
              ActionFeuille('Signaler', _fermer),
            ]),
      FeuilleListe.confirmationRetrait => FeuilleProfil(
          titre: 'Retirer $p de vos abonnés ?',
          texte: 'Cette personne ne sera pas avertie de son retrait.',
          actions: [ActionFeuille('Annuler', _fermer), ActionFeuille('Retirer', _retirer, destructif: true)],
        ),
      FeuilleListe.echecRetrait => FeuilleProfil(
          titre: 'Le retrait a échoué',
          texte: 'Vos abonnés n’ont pas été modifiés.',
          actions: [ActionFeuille('Annuler', _fermer), ActionFeuille('Réessayer', _retirer)],
        ),
      FeuilleListe.confirmationNePlusSuivre => FeuilleProfil(
          titre: 'Ne plus suivre $p ?',
          texte: 'Si vous suivez de nouveau ce compte, une nouvelle demande pourra être nécessaire.',
          actions: [ActionFeuille('Annuler', _fermer), ActionFeuille('Ne plus suivre', _nePlusSuivre)],
        ),
      FeuilleListe.sourdinePublications => FeuilleProfil(
          titre: 'Publications en sourdine',
          texte: 'Vous continuez à suivre $p.',
          actions: [ActionFeuille('Réactiver', _fermer), ActionFeuille('Fermer', _fermer)],
        ),
      FeuilleListe.sourdineMoments => FeuilleProfil(
          titre: 'Moments en sourdine',
          texte: 'Vous continuez à suivre $p.',
          actions: [ActionFeuille('Réactiver', _fermer), ActionFeuille('Fermer', _fermer)],
        ),
      FeuilleListe.aucune => const SizedBox.shrink(),
    };
  }
}

/// « Ligne de membre » (76) : identité 194, bouton de suivi 108, options 44.
class LignePersonne extends StatelessWidget {
  const LignePersonne(this.p, {super.key, this.onSuivre, this.onOptions, this.soi = false});
  /// Ma propre ligne : ni « Suivre » ni options.
  final bool soi;
  final PersonneVue p;
  final VoidCallback? onSuivre, onOptions;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final (libelle, plein) = switch (p.suivi) {
      SuiviLigne.suivre => ('Suivre', true),
      SuiviLigne.abonne => ('Abonné', false),
      SuiviLigne.demander => ('Demander', true),
      SuiviLigne.demande => ('Demandé', false),
    };
    return SizedBox(
      height: 76,
      child: Row(children: [
        Expanded(
          child: Container(
            foregroundDecoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
            child: Row(children: [
              AvatarYann(taille: 40, image: p.avatar, initiales: p.initiales, styleInitiales: YannText.medium13),
              const SizedBox(width: 12),
              Expanded(
                child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                  SizedBox(
                    height: 20,
                    child: Row(children: [
                      Flexible(child: Text(p.nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.semi14.copyWith(height: 20 / 14, color: c.texte))),
                      if (p.officiel) ...[
                        const SizedBox(width: 6),
                        const SizedBox.square(dimension: 18, child: Center(child: Pictogramme(picBadgeOfficiel, taille: Size(17, 17)))),
                      ],
                    ]),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    ['@${p.pseudo}', if (p.contexte.isNotEmpty) p.contexte].join(' · '),
                    maxLines: 1,
                    softWrap: false,
                    overflow: TextOverflow.clip,
                    style: YannText.meta12.copyWith(color: c.texteSecondaire),
                  ),
                ]),
              ),
              const SizedBox(width: 8),
              if (!soi) Semantics(
                button: true,
                label: '$libelle ${p.nom}',
                excludeSemantics: true,
                child: GestureDetector(
                  onTap: onSuivre,
                  child: Container(
                    width: 108,
                    height: 44,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: plein ? c.actionFond : c.surface,
                      border: Border.all(color: plein ? c.actionFond : c.texte),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(libelle, style: YannText.semi13.copyWith(color: plein ? c.actionTexte : c.texte)),
                  ),
                ),
              ),
            ]),
          ),
        ),
        if (soi) const SizedBox(width: 26) else const SizedBox(width: 4),
        if (!soi) Touche(libelle: 'Options pour ${p.nom}', onTap: onOptions, child: YannIcon(YannIcons.options, taille: 22, couleur: c.texte)),
      ]),
    );
  }
}

class ActionFeuille {
  const ActionFeuille(this.libelle, this.onTap, {this.destructif = false});
  final String libelle;
  final VoidCallback onTap;
  final bool destructif;
}

/// Feuille du profil (menu ou confirmation) : rayon 16, marges 24, titre 20/26, boutons 44.
class FeuilleProfil extends StatelessWidget {
  const FeuilleProfil({super.key, required this.titre, this.texte, required this.actions});
  final String titre;
  final String? texte;
  final List<ActionFeuille> actions;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final enfants = <Widget>[
      Semantics(header: true, child: Text(titre, style: YannText.titre20Serre.copyWith(color: c.texte))),
      if (texte != null) Text(texte!, style: YannText.texte14.copyWith(color: c.texteSecondaire)),
      for (final a in actions)
        Semantics(
          button: true,
          label: a.libelle,
          excludeSemantics: true,
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: a.onTap,
            child: Container(
              height: 44,
              alignment: Alignment.center,
              padding: const EdgeInsets.symmetric(horizontal: 12),
              decoration: BoxDecoration(color: c.surfaceSecondaire, borderRadius: BorderRadius.circular(8)),
              child: Text(a.libelle, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.bouton14.copyWith(color: a.destructif ? YannColors.destructif : c.texte)),
            ),
          ),
        ),
    ];
    return Material(
      type: MaterialType.transparency,
      child: Container(
        padding: EdgeInsets.fromLTRB(24, 24, 24, MediaQuery.paddingOf(context).bottom),
        decoration: BoxDecoration(color: c.feuille, borderRadius: BorderRadius.circular(16)),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          for (var i = 0; i < enfants.length; i++) ...[if (i > 0) const SizedBox(height: 16), enfants[i]],
        ]),
      ),
    );
  }
}
