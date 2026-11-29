// Sections 45 à 52 — Groupes privés.
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import 'messages_screen.dart';
import 'nouveau_message.dart';

class GroupeVue {
  const GroupeVue({required this.nom, required this.apercu, required this.membres, required this.heure, this.image, this.nonLus = 0, this.sourdine = false});
  final String nom, apercu, membres, heure;
  final ImageProvider? image;
  final int nonLus;
  final bool sourdine;
}

/// « Entrée groupe » : 100, photo 48 arrondie 8, nom, aperçu, membres, état.
class LigneGroupe extends StatelessWidget {
  const LigneGroupe(this.g, {super.key, this.onTap});
  final GroupeVue g;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      button: true,
      label: g.nom,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          height: 100,
          decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
          child: Row(children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(8),
              child: g.image == null ? Container(width: 48, height: 48, color: c.surface) : Image(image: g.image!, width: 48, height: 48, fit: BoxFit.cover),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(g.nom, maxLines: 1, style: BrainetText.nomConversation.copyWith(color: c.texte)),
                const SizedBox(height: 4),
                Text(g.apercu, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.apercu12.copyWith(color: c.texteSecondaire)),
                const SizedBox(height: 4),
                Text(g.membres, style: BrainetText.regular11h16.copyWith(color: c.texteSecondaire)),
              ]),
            ),
            const SizedBox(width: 12),
            Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.end, children: [
              Text(g.heure, style: BrainetText.regular10.copyWith(color: c.texteSecondaire)),
              if (g.nonLus > 0) ...[
                const SizedBox(height: 8),
                PastilleNonLus(g.nonLus, taille: 22),
              ] else if (g.sourdine) ...[
                const SizedBox(height: 8),
                BrainetIcon(BrainetIcons.clocheBarree, taille: 16, couleur: c.texteSecondaire),
              ],
            ]),
          ]),
        ),
      ),
    );
  }
}

enum EtatGroupes { liste, aucunResultat, vide, chargement, erreur }

/// Section 45 — liste des groupes privés.
class GroupesScreen extends StatelessWidget {
  const GroupesScreen({
    super.key,
    this.etat = EtatGroupes.liste,
    this.groupes = const [],
    this.recherche,
    this.rechercheActive = false,
    this.clavier,
    this.onRetour,
    this.onCreer,
    this.onOuvrir,
    this.onReessayer,
    this.controleur,
    this.onChanged,
  });
  final TextEditingController? controleur;
  final ValueChanged<String>? onChanged;
  final EtatGroupes etat;
  final List<GroupeVue> groupes;
  final String? recherche;
  final bool rechercheActive;
  final Widget? clavier;
  final VoidCallback? onRetour, onCreer, onReessayer;
  final ValueChanged<GroupeVue>? onOuvrir;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final enfants = <Widget>[
      ChampMessages(texte: recherche ?? 'Rechercher un groupe privé', actif: rechercheActive, controleur: controleur, onChanged: onChanged),
      ...switch (etat) {
        EtatGroupes.liste => [Column(children: [for (final g in groupes) LigneGroupe(g, onTap: () => onOuvrir?.call(g))])],
        EtatGroupes.aucunResultat => [const VideCompact(icone: BrainetIcons.recherche, titre: 'Aucun groupe trouvé', texte: 'Essayez un autre nom de groupe.')],
        EtatGroupes.vide => [
            VideCompact(
              icone: BrainetIcons.personnes,
              titre: 'Un espace pour vos proches',
              texte: 'Créez un groupe privé ou attendez une invitation pour commencer à échanger.',
              action: BoutonInverse('Créer un groupe', onTap: onCreer),
            ),
          ],
        EtatGroupes.chargement => [const ChargementPersonnes(marge: 0)],
        EtatGroupes.erreur => [
            const EncadreInfo('Vos groupes privés n’ont pas pu être chargés.', erreur: true),
            BoutonInverse('Réessayer', onTap: onReessayer),
          ],
      },
    ];
    return ColoredBox(
      color: c.fond,
      child: Stack(children: [
        Column(children: [
          SizedBox(height: MediaQuery.paddingOf(context).top),
          EnTeteRetour(
            'Groupes privés',
            onRetour: onRetour,
            action: Padding(padding: const EdgeInsets.only(right: 8), child: BoutonIcone(BrainetIcons.plus, libelle: 'Créer un groupe', onTap: onCreer)),
          ),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(16),
              physics: const ClampingScrollPhysics(),
              children: [for (var i = 0; i < enfants.length; i++) ...[if (i > 0) const SizedBox(height: 16), enfants[i]]],
            ),
          ),
        ]),
        if (clavier != null) Positioned(left: 0, right: 0, bottom: 0, child: clavier!),
      ]),
    );
  }
}

/// Puces des personnes sélectionnées (3 par ligne, 40 de haut).
class PucesPersonnes extends StatelessWidget {
  const PucesPersonnes(this.personnes, {super.key});
  final List<PersonneVue> personnes;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Row(children: [
      for (var i = 0; i < personnes.length; i++) ...[
        if (i > 0) const SizedBox(width: 8),
        Expanded(
          child: Container(
            height: 40,
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
            child: Row(children: [
              AvatarBrainet(taille: 24, image: personnes[i].avatar, initiales: personnes[i].initiales, styleInitiales: BrainetText.medium13.copyWith(fontSize: 10)),
              const SizedBox(width: 6),
              Expanded(child: Text(personnes[i].nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.regular11h16.copyWith(color: c.texte))),
            ]),
          ),
        ),
      ],
    ]);
  }
}

/// Fin de ligne membre : rôle (11) + options.
class RoleMembre extends StatelessWidget {
  const RoleMembre(this.role, {super.key, this.onOptions});
  final String role;
  final VoidCallback? onOptions;
  @override
  Widget build(BuildContext context) => Row(mainAxisSize: MainAxisSize.min, children: [
        Text(role, style: BrainetText.regular11.copyWith(color: BrainetColors.of(context).texteSecondaire)),
        const SizedBox(width: 8),
        BoutonIcone(BrainetIcons.options, libelle: 'Options du membre', onTap: onOptions),
      ]);
}
