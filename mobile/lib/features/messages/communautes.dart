// Sections 53 à 59 — Communautés.
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'messages_screen.dart';
import 'nouveau_message.dart';

class CommunauteVue {
  const CommunauteVue({required this.nom, required this.type, required this.description, required this.membres, this.avatar, this.action = 'Voir'});
  final String nom, type, description, membres, action;
  final ImageProvider? avatar;
}

/// Onglets texte (sans soulignement) : actif 600 + texte, inactif secondaire.
class OngletsTexte extends StatelessWidget {
  const OngletsTexte({super.key, required this.onglets, required this.actif, this.onChoisir});
  final List<String> onglets;
  final int actif;
  final ValueChanged<int>? onChoisir;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final petit = onglets.length > 2;
    return SizedBox(
      height: 44,
      child: Row(children: [
        for (var i = 0; i < onglets.length; i++) ...[
          if (i > 0) const SizedBox(width: 12),
          Expanded(
            child: Semantics(
              button: true,
              selected: i == actif,
              child: GestureDetector(
                onTap: () => onChoisir?.call(i),
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: Text(
                    onglets[i],
                    maxLines: 1,
                    style: (petit ? BrainetText.regular11 : BrainetText.regular13).copyWith(
                      color: i == actif ? c.texte : c.texteSecondaire,
                      fontWeight: i == actif ? FontWeight.w600 : FontWeight.w400,
                      fontVariations: [FontVariation('wght', i == actif ? 600 : 400)],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ]),
    );
  }
}

/// « Entrée communauté » : 125, avatar rond 48, infos, bouton 64 × 44.
class LigneCommunaute extends StatelessWidget {
  const LigneCommunaute(this.v, {super.key, this.onAction});
  final CommunauteVue v;
  final VoidCallback? onAction;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final sec = BrainetText.regular11h16.copyWith(color: c.texteSecondaire);
    return Container(
      height: 125,
      padding: const EdgeInsets.only(top: 16),
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        ClipOval(child: v.avatar == null ? Container(width: 48, height: 48, color: c.surface) : Image(image: v.avatar!, width: 48, height: 48, fit: BoxFit.cover)),
        const SizedBox(width: 12),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(v.nom, maxLines: 1, style: BrainetText.nomConversation.copyWith(height: 18 / 14, color: c.texte)),
            const SizedBox(height: 3),
            Text(v.type, style: sec),
            const SizedBox(height: 3),
            Text(v.description, maxLines: 2, style: BrainetText.apercu12.copyWith(height: 17 / 12, color: c.texteSecondaire)),
            const SizedBox(height: 3),
            Text(v.membres, style: sec),
          ]),
        ),
        const SizedBox(width: 12),
        Semantics(
          button: true,
          child: GestureDetector(
            onTap: onAction,
            child: Container(
              width: 64,
              height: 44,
              decoration: BoxDecoration(color: c.actionFond, borderRadius: BorderRadius.circular(12)),
              alignment: Alignment.center,
              child: Text(v.action, maxLines: 1, softWrap: false, overflow: TextOverflow.visible, style: BrainetText.semi15.copyWith(fontSize: 13, color: c.actionTexte)),
            ),
          ),
        ),
      ]),
    );
  }
}

enum EtatCommunautes { liste, aucunResultat, aucune, chargement, erreur }

class CommunautesScreen extends StatelessWidget {
  const CommunautesScreen({
    super.key,
    this.etat = EtatCommunautes.liste,
    this.communautes = const [],
    this.decouvrir = const [],
    this.onglets = const ['Mes communautés', 'Découvrir'],
    this.onglet = 0,
    this.recherche,
    this.rechercheActive = false,
    this.bandeau,
    this.clavier,
    this.onRetour,
    this.onCreer,
  });
  final EtatCommunautes etat;
  final List<CommunauteVue> communautes, decouvrir;
  final List<String> onglets;
  final int onglet;
  final String? recherche;
  final bool rechercheActive;
  final Widget? bandeau, clavier;
  final VoidCallback? onRetour, onCreer;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    Widget liste(List<CommunauteVue> l) => Column(children: [for (final v in l) LigneCommunaute(v)]);
    final enfants = <Widget>[
      ChampMessages(texte: recherche ?? 'Rechercher une communauté', actif: rechercheActive),
      OngletsTexte(onglets: onglets, actif: onglet),
      if (bandeau != null) bandeau!,
      ...switch (etat) {
        EtatCommunautes.liste => [liste(communautes)],
        EtatCommunautes.aucunResultat => [const VideCompact(icone: BrainetIcons.recherche, titre: 'Aucun résultat', texte: 'Essayez un autre nom ou centre d’intérêt.')],
        EtatCommunautes.aucune => [
            const VideCompact(
              icone: BrainetIcons.journal,
              titre: 'Trouvez votre communauté',
              texte: 'Vous n’avez pas encore rejoint de communauté.',
              action: BoutonInverse('Découvrir les communautés'),
            ),
            const TitreBloc('À découvrir'),
            liste(decouvrir),
          ],
        EtatCommunautes.chargement => [const ChargementPersonnes(marge: 0)],
        EtatCommunautes.erreur => [
            const EncadreInfo('Les communautés n’ont pas pu être chargées.', erreur: true),
            const BoutonInverse('Réessayer'),
          ],
      },
    ];
    return ColoredBox(
      color: c.fond,
      child: Stack(children: [
        Column(children: [
          SizedBox(height: MediaQuery.paddingOf(context).top),
          EnTeteRetour(
            'Communautés',
            onRetour: onRetour,
            action: Padding(padding: const EdgeInsets.only(right: 8), child: BoutonIcone(BrainetIcons.plus, libelle: 'Créer une communauté', onTap: onCreer)),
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

/// Carte de règle (surface, rayon 12) : édition (poignée, supprimer, champs) ou lecture.
class CarteRegle extends StatelessWidget {
  const CarteRegle({super.key, required this.titre, required this.description, this.edition = false});
  final String titre, description;
  final bool edition;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: edition
          ? [
              const Row(children: [
                BoutonIcone(BrainetIcons.poignee, libelle: 'Réordonner'),
                Spacer(),
                BoutonIcone(BrainetIcons.poubelle, libelle: 'Supprimer la règle'),
              ]),
              const SizedBox(height: 8),
              ChampLibelle(libelle: 'Titre de la règle', texte: titre),
              const SizedBox(height: 8),
              ChampLibelle(libelle: 'Description', texte: description, lignes: 2),
            ]
          : [
              Text(titre, style: BrainetText.nomConversation.copyWith(color: c.texte)),
              const SizedBox(height: 8),
              Text(description, style: BrainetText.regular13h189.copyWith(color: c.texteSecondaire)),
            ]),
    );
  }
}
