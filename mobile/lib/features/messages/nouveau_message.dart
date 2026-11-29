// Section 39 — Nouveau message (choix du destinataire).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import 'messages_screen.dart';

class PersonneVue {
  const PersonneVue({required this.id, required this.nom, required this.pseudo, this.initiales = '', this.avatar, this.mention});
  final String id, nom, pseudo, initiales;
  final ImageProvider? avatar;

  /// Complément après le point médian (« Vous suit »).
  final String? mention;
}

/// En-tête 64 : retour 44 + titre 16/600.
class EnTeteRetour extends StatelessWidget {
  const EnTeteRetour(this.titre, {super.key, this.onRetour, this.action, this.sousTitre});
  final String titre;
  final String? sousTitre;
  final VoidCallback? onRetour;
  final Widget? action;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return SizedBox(
      height: 64,
      child: Row(children: [
        Padding(padding: const EdgeInsets.fromLTRB(16, 4, 0, 0), child: BoutonIcone(BrainetIcons.retour, libelle: 'Retour', onTap: onRetour)),
        const SizedBox(width: 4),
        Expanded(
          child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Semantics(header: true, child: Text(titre, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.titre16.copyWith(color: c.texte))),
            if (sousTitre != null) ...[
              const SizedBox(height: 2),
              Text(sousTitre!, maxLines: 1, style: BrainetText.regular11.copyWith(color: c.texteSecondaire)),
            ],
          ]),
        ),
        if (action != null) action! else const SizedBox(width: 8),
      ]),
    );
  }
}

/// Titre de bloc 15/600.
class TitreBloc extends StatelessWidget {
  const TitreBloc(this.texte, {super.key, this.grand = false});
  final String texte;

  /// 20/29 au lieu de 15.
  final bool grand;
  @override
  Widget build(BuildContext context) => Semantics(
        header: true,
        child: Text(texte, style: (grand ? BrainetText.titre20Vide.copyWith(height: 29 / 20) : BrainetText.semi15).copyWith(color: BrainetColors.of(context).texte)),
      );
}

/// Champ avec libellé 13/500 au-dessus (76 au total).
class ChampLibelle extends StatelessWidget {
  const ChampLibelle({super.key, required this.libelle, required this.texte, this.saisi = false, this.lignes = 1, this.actif = false, this.erreur, this.inactif = false, this.accessoire, this.controleur, this.onChanged});
  final TextEditingController? controleur;
  final ValueChanged<String>? onChanged;
  final BrainetIconData? accessoire;
  final String libelle, texte;
  final bool saisi, actif, inactif;
  final int lignes;

  /// Message d'erreur sous le champ (bord rouge).
  final String? erreur;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Text(libelle, style: BrainetText.medium13.copyWith(color: c.texte)),
      const SizedBox(height: 8),
      Opacity(opacity: inactif ? 0.55 : 1, child: ChampMessages(texte: texte, saisi: saisi, lignes: lignes, actif: actif, erreur: erreur != null, accessoire: accessoire, controleur: controleur, onChanged: onChanged)),
      if (erreur != null) ...[
        const SizedBox(height: 8),
        Text(erreur!, style: BrainetText.apercu12.copyWith(height: 1.5, color: rougeMessages(context))),
      ],
    ]);
  }
}

/// Encadré d'information (surface, bord, rayon 12) : icône 18 + texte 13.
class EncadreInfo extends StatelessWidget {
  const EncadreInfo(this.texte, {super.key, this.erreur = false});
  final String texte;
  final bool erreur;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
      foregroundDecoration: BoxDecoration(borderRadius: BorderRadius.circular(12), border: Border.all(color: c.bordure)),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        BrainetIcon(erreur ? BrainetIcons.alerte : BrainetIcons.info, taille: 18, couleur: c.texte),
        const SizedBox(width: 12),
        Expanded(child: Text(texte, style: BrainetText.regular13.copyWith(color: erreur ? rougeMessages(context) : c.texteSecondaire))),
      ]),
    );
  }
}

/// Bouton plein 48 (fond inversé).
class BoutonInverse extends StatelessWidget {
  const BoutonInverse(this.libelle, {super.key, this.onTap, this.hauteur = 48, this.actif = true});
  final String libelle;
  final VoidCallback? onTap;
  final double hauteur;

  /// Inactif : opacité 40 %, sans action.
  final bool actif;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final bouton = Semantics(
      button: true,
      enabled: actif,
      child: GestureDetector(
        onTap: actif ? onTap : null,
        child: Container(
          height: hauteur,
          decoration: BoxDecoration(color: c.actionFond, borderRadius: BorderRadius.circular(12)),
          alignment: Alignment.center,
          child: Text(libelle, style: BrainetText.semi15.copyWith(color: c.actionTexte)),
        ),
      ),
    );
    return actif ? bouton : Opacity(opacity: 0.4, child: bouton);
  }
}

/// « Sélecteur personne » : 76, avatar 40, nom 14/20, pseudo · mention, choix 22.
class SelecteurPersonne extends StatelessWidget {
  const SelecteurPersonne(this.p, {super.key, this.choisi = false, this.onTap, this.fin});
  final PersonneVue p;
  final bool choisi;

  /// Remplace le rond de sélection (bouton d'options, etc.).
  final Widget? fin;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      button: true,
      selected: choisi,
      label: p.nom,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          height: 76,
          decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
          child: Row(children: [
            AvatarBrainet(taille: 40, image: p.avatar, initiales: p.initiales),
            const SizedBox(width: 12),
            Expanded(
              child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(p.nom, maxLines: 1, style: BrainetText.action14.copyWith(height: 20 / 14, color: c.texte)),
                const SizedBox(height: 4),
                Row(children: [
                  for (final (i, t) in [p.pseudo, '·', if (p.mention != null) p.mention!].indexed) ...[
                    if (i > 0) const SizedBox(width: 6),
                    i == 2 || (i == 0 && p.mention == null)
                        ? Flexible(child: Text(t, maxLines: 1, softWrap: false, overflow: i == 0 ? TextOverflow.ellipsis : TextOverflow.clip, style: BrainetText.regular13.copyWith(fontSize: 12, height: 1.5, color: c.texteSecondaire)))
                        : Text(t, maxLines: 1, style: BrainetText.regular13.copyWith(fontSize: 12, height: 1.5, color: c.texteSecondaire)),
                  ],
                ]),
              ]),
            ),
            const SizedBox(width: 8),
            fin ?? SizedBox(
              width: 44,
              height: 44,
              child: Center(
                child: choisi
                    ? BrainetIcon(BrainetIcons.cercleCoche, taille: 22, couleur: c.texte)
                    : Container(
                        width: 22,
                        height: 22,
                        decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: c.bordure, width: 1.5)),
                      ),
              ),
            ),
          ]),
        ),
      ),
    );
  }
}

/// « Actions fixes » : barre basse (fond, filet haut, marge 12) + zone de sécurité.
class BarreActions extends StatelessWidget {
  const BarreActions({super.key, required this.child});
  final Widget child;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      decoration: BoxDecoration(color: c.fond, border: Border(top: BorderSide(color: c.bordure))),
      padding: EdgeInsets.fromLTRB(12, 12, 12, 12 + MediaQuery.paddingOf(context).bottom),
      child: child,
    );
  }
}

enum EtatNouveau { contacts, recherche, aucunResultat, indisponible, chargement, erreur }

class NouveauMessage extends StatelessWidget {
  const NouveauMessage({
    super.key,
    this.etat = EtatNouveau.contacts,
    this.recents = const [],
    this.suivis = const [],
    this.resultats = const [],
    this.recherche,
    this.choisi,
    this.clavier,
    this.onRetour,
    this.onChoisir,
    this.onReessayer,
    this.onSuivant,
    this.controleur,
    this.onChanged,
  });
  final VoidCallback? onSuivant;
  final TextEditingController? controleur;
  final ValueChanged<String>? onChanged;
  final EtatNouveau etat;
  final List<PersonneVue> recents, suivis, resultats;
  final String? recherche, choisi;
  final Widget? clavier;
  final VoidCallback? onRetour, onReessayer;
  final ValueChanged<PersonneVue>? onChoisir;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final haut = MediaQuery.paddingOf(context).top;
    Widget titre(String t) => Text(t, style: BrainetText.semi15.copyWith(color: c.texte));
    Widget ligne(PersonneVue p) => SelecteurPersonne(p, choisi: p.id == choisi, onTap: () => onChoisir?.call(p));
    final nomChoisi = [...recents, ...suivis].where((p) => p.id == choisi).map((p) => p.nom).firstOrNull;
    final enfants = <Widget>[
      ChampLibelle(libelle: 'Rechercher une personne', texte: recherche ?? 'Nom ou pseudo', saisi: false, controleur: controleur, onChanged: onChanged),
      ...switch (etat) {
        EtatNouveau.contacts => [
            if (nomChoisi != null) EncadreInfo('$nomChoisi sélectionné. Votre conversation existante sera ouverte.'),
            titre('Contacts récents'),
            ...recents.map(ligne),
            titre('Comptes suivis'),
            ...suivis.map(ligne),
          ],
        EtatNouveau.recherche => [titre('Résultats'), ...resultats.map(ligne)],
        EtatNouveau.aucunResultat => [const VideCompact(icone: BrainetIcons.recherche, titre: 'Aucune personne trouvée', texte: 'Essayez un autre nom ou pseudo.')],
        EtatNouveau.indisponible => [
            const VideCompact(icone: BrainetIcons.cadenas, titre: 'Contact indisponible', texte: 'Vous ne pouvez pas envoyer de nouveau message à ce compte.'),
          ],
        EtatNouveau.chargement => [const ChargementPersonnes(marge: 0)],
        EtatNouveau.erreur => [
            const EncadreInfo('Impossible de charger vos contacts.', erreur: true),
            BoutonInverse('Réessayer', onTap: onReessayer),
          ],
      },
    ];
    final espaces = <Widget>[
      for (var i = 0; i < enfants.length; i++) ...[if (i > 0) const SizedBox(height: 16), enfants[i]],
    ];
    return ColoredBox(
      color: c.fond,
      child: Stack(children: [
        Column(children: [
          SizedBox(height: haut),
          EnTeteRetour('Nouveau message', onRetour: onRetour),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 16),
              physics: const ClampingScrollPhysics(),
              children: espaces,
            ),
          ),
          if (choisi != null && etat == EtatNouveau.contacts) BarreActions(child: BoutonInverse('Suivant', onTap: onSuivant)),
        ]),
        if (clavier != null) Positioned(left: 0, right: 0, bottom: 0, child: clavier!),
      ]),
    );
  }
}

