// 08A — section 90 « Contenus du profil » : publications, Reels, Combinés, identifications et leurs états.
import 'package:flutter/material.dart';

import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import 'profil_screen.dart';

class ReelTuileVue {
  const ReelTuileVue({required this.id, this.image, this.vues = ''});
  final String id;
  final ImageProvider? image;
  /// « 1,2 k »
  final String vues;
}

class CombineCarteVue {
  const CombineCarteVue({required this.id, required this.titre, this.parties = 0, this.couverture});
  final String id, titre;
  final int parties;
  final ImageProvider? couverture;
}

enum EtatContenus { charge, chargement, pagination, erreur, indisponible, gestionIdentification }

/// « 1 234 » → « 1,2 k » (compteurs de vues des Reels).
String vuesCourtes(int n) {
  if (n < 1000) return '$n';
  final k = n / 1000;
  return '${(k >= 100 ? k.round().toString() : k.toStringAsFixed(1)).replaceAll('.', ',').replaceAll(',0', '')} k';
}

/// Écran des contenus : en-tête de profil réduit, onglets, contenu de l'onglet.
class ContenusProfil extends StatefulWidget {
  const ContenusProfil({
    super.key,
    required this.profil,
    this.membre = false,
    this.onglet = OngletProfil.publications,
    this.encadre = false,
    this.etat = EtatContenus.charge,
    this.tuiles = const [],
    this.reels = const [],
    this.combines = const [],
    this.identifications = const [],
    this.epingle,
    this.onCreer,
    this.onNotifications,
    this.onParametres,
    this.onReessayer,
  });
  final ProfilVue profil;
  final bool membre;
  final OngletProfil onglet;
  final bool encadre;
  final EtatContenus etat;
  final List<TuileVue> tuiles, identifications;
  final List<ReelTuileVue> reels;
  final List<CombineCarteVue> combines;
  /// Id de la publication épinglée (étiquette « Épinglé »).
  final String? epingle;
  final VoidCallback? onCreer, onNotifications, onParametres, onReessayer;

  @override
  State<ContenusProfil> createState() => _ContenusProfilState();
}

class _ContenusProfilState extends State<ContenusProfil> {
  late OngletProfil onglet = widget.onglet;
  late bool encadre = widget.encadre;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final p = widget.profil;
    return ColoredBox(
      color: c.fond,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        SizedBox(height: MediaQuery.paddingOf(context).top),
        EnTeteMonProfil(
          titre: '@${p.pseudo}',
          creer: !widget.membre,
          onCreer: widget.onCreer,
          onNotifications: widget.onNotifications,
          onParametres: widget.onParametres,
        ),
        Expanded(
          child: ListView(padding: EdgeInsets.zero, children: [
            SizedBox(
              height: 72,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 16),
                child: Row(children: [
                  AvatarBrainet(taille: 40, image: p.avatar, initiales: p.initiales, styleInitiales: BrainetText.medium13),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(p.nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.semi15.copyWith(color: c.texte)),
                      const SizedBox(height: 4),
                      Text(
                        '${p.publications} publication${p.publications > 1 ? 's' : ''} · ${p.abonnes} abonné${p.abonnes > 1 ? 's' : ''}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: BrainetText.regular13.copyWith(color: c.texteSecondaire),
                      ),
                    ]),
                  ),
                ]),
              ),
            ),
            OngletsProfil(
              actif: onglet,
              encadre: encadre,
              onChoisir: (o) => setState(() {
                onglet = o;
                encadre = o != OngletProfil.publications;
              }),
            ),
            ..._contenu(c),
          ]),
        ),
      ]),
    );
  }

  List<Widget> _contenu(BrainetColors c) {
    final membre = widget.membre;
    switch (widget.etat) {
      case EtatContenus.chargement:
        return [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 24, 16, 0),
            child: Semantics(
              label: 'Chargement des contenus',
              child: Column(children: [
                for (var i = 0; i < 5; i++) ...[
                  if (i > 0) const SizedBox(height: 16),
                  Container(height: 64, decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8))),
                ],
              ]),
            ),
          ),
        ];
      case EtatContenus.erreur:
        return [EtatProfilVide(titre: 'Impossible de charger les contenus', texte: 'Réessayez dans un instant.', action: 'Réessayer', onAction: widget.onReessayer)];
      case EtatContenus.indisponible:
        return [EtatProfilVide(titre: 'Ce contenu n’est plus disponible.', action: 'Retour', onAction: () => Navigator.maybePop(context))];
      case EtatContenus.gestionIdentification:
        return [
          const EtatProfilVide(titre: 'Gérer mon identification', texte: 'Choisissez une action pour cette publication.'),
          BoutonProfil('Masquer de mon profil', onTap: () {}),
          BoutonProfil('Retirer mon identification', onTap: () {}),
        ];
      case EtatContenus.charge:
      case EtatContenus.pagination:
        break;
    }
    final vide = switch (onglet) {
      OngletProfil.publications => widget.tuiles.isEmpty,
      OngletProfil.reels => widget.reels.isEmpty,
      OngletProfil.combines => widget.combines.isEmpty,
      OngletProfil.identifications => widget.identifications.isEmpty,
    };
    if (vide) {
      final (titre, action) = switch (onglet) {
        OngletProfil.publications => ('Aucune publication pour le moment', 'Créer une publication'),
        OngletProfil.reels => ('Aucun Reel pour le moment', 'Créer un Reel'),
        OngletProfil.combines => ('Aucun Combiné pour le moment', 'Créer un Combiné'),
        OngletProfil.identifications => ('Aucune identification visible', null),
      };
      return [
        EtatProfilVide(
          titre: titre,
          texte: membre ? 'Les contenus accessibles apparaîtront ici.' : 'Vos contenus apparaîtront ici.',
          action: membre ? null : action,
          onAction: widget.onCreer,
        ),
      ];
    }
    return switch (onglet) {
      OngletProfil.publications => [
          _GrilleEpinglee(tuiles: widget.tuiles, epingle: widget.epingle),
          if (widget.etat == EtatContenus.pagination) ...[
            const SizedBox(height: 4),
            Semantics(liveRegion: true, child: Text('Chargement des contenus suivants…', style: BrainetText.meta12.copyWith(color: c.texteSecondaire))),
          ],
        ],
      OngletProfil.identifications => [GrilleProfil(tuiles: widget.identifications)],
      OngletProfil.reels => [GrilleReels(widget.reels)],
      OngletProfil.combines => [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Column(children: [
              for (var i = 0; i < widget.combines.length; i++) ...[
                if (i > 0) const SizedBox(height: 12),
                CarteCombine(widget.combines[i]),
              ],
            ]),
          ),
        ],
    };
  }
}

class _GrilleEpinglee extends StatelessWidget {
  const _GrilleEpinglee({required this.tuiles, this.epingle});
  final List<TuileVue> tuiles;
  final String? epingle;
  @override
  Widget build(BuildContext context) {
    if (epingle == null) return GrilleProfil(tuiles: tuiles);
    return Stack(children: [
      GrilleProfil(tuiles: tuiles),
      for (var i = 0; i < tuiles.length; i++)
        if (tuiles[i].id == epingle)
          Positioned(
            left: (i % 3) * (390 / 3 + 4 / 3),
            top: (i ~/ 3) * 132.0 + 128,
            child: Container(
              width: 116,
              height: 24,
              color: BrainetColors.mediaNoir,
              child: Text('Épinglé', style: BrainetText.onglet11.copyWith(height: 17 / 11, color: BrainetColors.mediaBlanc)),
            ),
          ),
    ]);
  }
}

/// Reels : tuiles 127,3 × 196 (intervalle 4), bandeau noir de 32 avec « ▷ vues ».
class GrilleReels extends StatelessWidget {
  const GrilleReels(this.reels, {super.key, this.onTap});
  final List<ReelTuileVue> reels;
  final ValueChanged<ReelTuileVue>? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final rangees = <List<ReelTuileVue>>[for (var i = 0; i < reels.length; i += 3) reels.sublist(i, i + 3 > reels.length ? reels.length : i + 3)];
    return Column(children: [
      for (var r = 0; r < rangees.length; r++) ...[
        if (r > 0) const SizedBox(height: 4),
        SizedBox(
          height: 196,
          child: Row(children: [
            for (var i = 0; i < 3; i++) ...[
              if (i > 0) const SizedBox(width: 4),
              Expanded(
                child: i >= rangees[r].length
                    ? const SizedBox()
                    : Semantics(
                        button: true,
                        label: 'Reel, ${rangees[r][i].vues} vues',
                        excludeSemantics: true,
                        child: GestureDetector(
                         onTap: onTap == null ? null : () => onTap!(rangees[r][i]),
                         child: Container(
                          decoration: BoxDecoration(
                            color: c.surface,
                            image: rangees[r][i].image == null ? null : DecorationImage(image: rangees[r][i].image!, fit: BoxFit.cover),
                          ),
                          alignment: Alignment.topLeft,
                          child: Container(
                            width: 127,
                            height: 32,
                            color: c.fond,
                            child: Text('▷ ${rangees[r][i].vues}', style: BrainetText.meta12.copyWith(color: c.texte)),
                          ),
                         ),
                        ),
                      ),
              ),
            ],
          ]),
        ),
      ],
    ]);
  }
}

/// « Carte de Combiné » : 358 × 155, couverture 334 × 76, titre 15/21, parties 12/18.
class CarteCombine extends StatelessWidget {
  const CarteCombine(this.k, {super.key, this.onTap});
  final CombineCarteVue k;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      button: true,
      label: 'Combiné ${k.titre}, ${k.parties} parties',
      excludeSemantics: true,
      child: GestureDetector(
       onTap: onTap,
       child: Container(
        padding: const EdgeInsets.all(12),
        color: c.surface,
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Container(height: 76, decoration: BoxDecoration(color: c.bordure, image: k.couverture == null ? null : DecorationImage(image: k.couverture!, fit: BoxFit.cover))),
          const SizedBox(height: 8),
          Text(k.titre, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.semi15.copyWith(height: 21 / 15, color: c.texte)),
          const SizedBox(height: 8),
          Text('Combiné · ${k.parties} parties', style: BrainetText.meta12.copyWith(color: c.texteSecondaire)),
        ]),
       ),
      ),
    );
  }
}
