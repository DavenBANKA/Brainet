// Sections 53 à 59 — Communautés.
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import 'conversation.dart';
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
    final c = YannColors.of(context);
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
                    style: (petit ? YannText.regular11 : YannText.regular13).copyWith(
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
  const LigneCommunaute(this.v, {super.key, this.onAction, this.onTap});
  final CommunauteVue v;
  final VoidCallback? onAction, onTap;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final sec = YannText.regular11h16.copyWith(color: c.texteSecondaire);
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: onTap,
      child: Container(
      height: 125,
      padding: const EdgeInsets.only(top: 16),
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        ClipOval(child: v.avatar == null ? Container(width: 48, height: 48, color: c.surface) : Image(image: v.avatar!, width: 48, height: 48, fit: BoxFit.cover)),
        const SizedBox(width: 12),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(v.nom, maxLines: 1, style: YannText.nomConversation.copyWith(height: 18 / 14, color: c.texte)),
            const SizedBox(height: 3),
            Text(v.type, style: sec),
            const SizedBox(height: 3),
            Text(v.description, maxLines: 2, style: YannText.apercu12.copyWith(height: 17 / 12, color: c.texteSecondaire)),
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
              child: Text(v.action, maxLines: 1, softWrap: false, overflow: TextOverflow.visible, style: YannText.semi15.copyWith(fontSize: 13, color: c.actionTexte)),
            ),
          ),
        ),
      ]),
    ),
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
    this.controleur,
    this.onChanged,
    this.onOnglet,
    this.onOptions,
    this.onOuvrir,
    this.onAction,
    this.onReessayer,
  });
  final TextEditingController? controleur;
  final ValueChanged<String>? onChanged;
  final ValueChanged<int>? onOnglet;
  /// ⋯ d'une publication (copier, partager, supprimer la sienne).
  final ValueChanged<PublicationVue>? onOptions;
  final ValueChanged<CommunauteVue>? onOuvrir, onAction;
  final VoidCallback? onReessayer;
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
    final c = YannColors.of(context);
    Widget liste(List<CommunauteVue> l) => Column(children: [
          for (final v in l) LigneCommunaute(v, onTap: onOuvrir == null ? null : () => onOuvrir!(v), onAction: onAction == null ? null : () => onAction!(v)),
        ]);
    final enfants = <Widget>[
      ChampMessages(texte: recherche ?? 'Rechercher une communauté', actif: rechercheActive, controleur: controleur, onChanged: onChanged),
      OngletsTexte(onglets: onglets, actif: onglet, onChoisir: onOnglet),
      if (bandeau != null) bandeau!,
      ...switch (etat) {
        EtatCommunautes.liste => [liste(communautes)],
        EtatCommunautes.aucunResultat => [const VideCompact(icone: YannIcons.recherche, titre: 'Aucun résultat', texte: 'Essayez un autre nom ou centre d’intérêt.')],
        EtatCommunautes.aucune => [
            VideCompact(
              icone: YannIcons.journal,
              titre: 'Trouvez votre communauté',
              texte: 'Vous n’avez pas encore rejoint de communauté.',
              action: BoutonInverse('Découvrir les communautés', onTap: onOnglet == null ? null : () => onOnglet!(1)),
            ),
            const TitreBloc('À découvrir'),
            liste(decouvrir),
          ],
        EtatCommunautes.chargement => [const ChargementPersonnes(marge: 0)],
        EtatCommunautes.erreur => [
            const EncadreInfo('Les communautés n’ont pas pu être chargées.', erreur: true),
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
            'Communautés',
            onRetour: onRetour,
            action: Padding(padding: const EdgeInsets.only(right: 8), child: BoutonIcone(YannIcons.plus, libelle: 'Créer une communauté', onTap: onCreer)),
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
  const CarteRegle({super.key, required this.titre, required this.description, this.edition = false, this.onSupprimer});
  final String titre, description;
  final bool edition;
  /// Lecture : poubelle à droite du titre (réglages branchés).
  final VoidCallback? onSupprimer;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: edition
          ? [
              const Row(children: [
                BoutonIcone(YannIcons.poignee, libelle: 'Réordonner'),
                Spacer(),
                BoutonIcone(YannIcons.poubelle, libelle: 'Supprimer la règle'),
              ]),
              const SizedBox(height: 8),
              ChampLibelle(libelle: 'Titre de la règle', texte: titre),
              const SizedBox(height: 8),
              ChampLibelle(libelle: 'Description', texte: description, lignes: 2),
            ]
          : [
              onSupprimer == null
                  ? Text(titre, style: YannText.nomConversation.copyWith(color: c.texte))
                  : Row(children: [
                      Expanded(child: Text(titre, style: YannText.nomConversation.copyWith(color: c.texte))),
                      BoutonIcone(YannIcons.poubelle, libelle: 'Supprimer la règle', onTap: onSupprimer),
                    ]),
              const SizedBox(height: 8),
              Text(description, style: YannText.regular13h189.copyWith(color: c.texteSecondaire)),
            ]),
    );
  }
}

/// Aperçu des membres : avatars 32 espacés de 8.
class ApercuMembres extends StatelessWidget {
  const ApercuMembres(this.membres, {super.key});
  final List<PersonneVue> membres;
  @override
  Widget build(BuildContext context) => Row(children: [
        for (var i = 0; i < membres.length; i++) ...[
          if (i > 0) const SizedBox(width: 8),
          AvatarYann(taille: 32, image: membres[i].avatar, initiales: membres[i].initiales, styleInitiales: YannText.medium13.copyWith(fontSize: 10)),
        ],
      ]);
}

enum EtatFilCommunaute { publications, vide, chargement, erreur }

/// Section 56 — fil d'une communauté.
class FilCommunaute extends StatelessWidget {
  const FilCommunaute({
    super.key,
    required this.nom,
    required this.details,
    this.image,
    this.publications = const [],
    this.etat = EtatFilCommunaute.publications,
    this.peutPublier = true,
    this.avantPublications = const [],
    this.onRetour,
    this.onPublier,
    this.onInfos,
    this.onRecherche,
    this.onReessayer,
    this.onOnglet,
    this.onglet = 0,
    this.texteVide = 'Aucune publication pour le moment. Partagez votre premier regard sur Porto.',
  });
  final VoidCallback? onPublier, onInfos, onRecherche, onReessayer;
  final ValueChanged<int>? onOnglet;
  final int onglet;
  final String texteVide;
  final String nom, details;
  final ImageProvider? image;
  final List<PublicationVue> publications;
  final EtatFilCommunaute etat;
  final bool peutPublier;

  /// Bandeaux ou épingle au-dessus des publications.
  final List<Widget> avantPublications;
  final VoidCallback? onRetour;

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    Widget marge(Widget w) => Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: w);
    final enfants = <Widget>[
      marge(Row(children: [
        ClipRRect(borderRadius: BorderRadius.circular(8), child: image == null ? Container(width: 40, height: 40, color: c.surface) : Image(image: image!, width: 40, height: 40, fit: BoxFit.cover)),
        const SizedBox(width: 12),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(nom, maxLines: 1, style: YannText.semi15.copyWith(height: 21.8 / 15, color: c.texte)),
            Text(details, style: YannText.regular11h16.copyWith(color: c.texteSecondaire)),
          ]),
        ),
      ])),
      marge(SizedBox(
        height: 44,
        child: Row(children: [
          for (final (i, t) in ['Récentes', 'Populaires'].indexed) ...[
            if (i > 0) const SizedBox(width: 24),
            GestureDetector(
              onTap: onOnglet == null ? null : () => onOnglet!(i),
              child: Text(t, style: i == onglet ? YannText.semi15.copyWith(fontSize: 13, color: c.texte) : YannText.regular13.copyWith(color: c.texteSecondaire)),
            ),
          ],
        ]),
      )),
      for (final w in avantPublications) marge(w),
      ...switch (etat) {
        EtatFilCommunaute.publications => [for (final p in publications) CartePublication(p: p, onOptions: onOptions == null ? null : () => onOptions!(p))],
        EtatFilCommunaute.vide => [
            marge(VideCompact(
              icone: YannIcons.journal,
              titre: 'À vous de donner le ton',
              texte: texteVide,
              action: peutPublier ? BoutonInverse('Créer une publication', onTap: onPublier) : null,
            )),
          ],
        EtatFilCommunaute.chargement => [marge(const ChargementPersonnes(marge: 0))],
        EtatFilCommunaute.erreur => [
            marge(const EncadreInfo('Le fil de la communauté n’a pas pu être chargé.', erreur: true)),
            marge(BoutonInverse('Réessayer', onTap: onReessayer)),
          ],
      },
    ];
    return ColoredBox(
      color: c.fond,
      child: Column(children: [
        SizedBox(height: MediaQuery.paddingOf(context).top),
        SizedBox(
          height: 64,
          child: Row(children: [
            Padding(padding: const EdgeInsets.fromLTRB(16, 4, 0, 0), child: BoutonIcone(YannIcons.retour, libelle: 'Retour', onTap: onRetour)),
            const SizedBox(width: 4),
            Expanded(
              child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                Semantics(header: true, child: Text(nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.titre16.copyWith(color: c.texte))),
                const SizedBox(height: 2),
                Text('Fil de la communauté', maxLines: 1, style: YannText.regular11.copyWith(color: c.texteSecondaire)),
              ]),
            ),
            const SizedBox(width: 4),
            BoutonIcone(YannIcons.recherche, libelle: 'Rechercher', onTap: onRecherche),
            const SizedBox(width: 4),
            BoutonIcone(YannIcons.info, libelle: 'Informations', onTap: onInfos),
            if (peutPublier) ...[const SizedBox(width: 4), BoutonIcone(YannIcons.plus, libelle: 'Publier', onTap: onPublier)],
            const SizedBox(width: 8),
          ]),
        ),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.only(top: 16),
            physics: const ClampingScrollPhysics(),
            children: [for (var i = 0; i < enfants.length; i++) ...[if (i > 0) const SizedBox(height: 16), enfants[i]]],
          ),
        ),
      ]),
    );
  }
}

/// Demande d'adhésion (surface, rayon 12) : personne, puis décision ou statut.
class CarteDemande extends StatelessWidget {
  const CarteDemande(this.p, {super.key, this.statut, this.onAccepter, this.onRefuser});
  final PersonneVue p;
  final VoidCallback? onAccepter, onRefuser;

  /// Décision prise (« Acceptée · Membre ») ; sinon boutons Accepter / Refuser.
  final String? statut;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        SelecteurPersonne(p, fin: const BoutonIcone(YannIcons.options, libelle: 'Options du membre')),
        const SizedBox(height: 8),
        if (statut != null)
          Text(statut!, style: YannText.regular13h189.copyWith(color: c.texteSecondaire))
        else
          Row(children: [
            Expanded(child: BoutonInverse('Accepter', onTap: onAccepter)),
            const SizedBox(width: 8),
            Expanded(child: BoutonContour('Refuser', onTap: onRefuser)),
          ]),
      ]),
    );
  }
}
