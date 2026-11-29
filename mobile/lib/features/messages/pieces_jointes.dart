// Section 41 — Pièces jointes (photo, vidéo, document, position, envoi).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/theme.dart';
import '../../ui/tokens.dart';
import 'messages_screen.dart';
import 'nouveau_message.dart';

/// Écran plein de préparation : en-tête retour + fermer, contenu, pied fixe.
class EcranPieceJointe extends StatelessWidget {
  const EcranPieceJointe({super.key, required this.titre, required this.enfants, this.pied, this.onRetour, this.onFermer, this.sousTitre, this.immersif = false, this.fermer = true, this.dialogue, this.commande, this.defilement = 0, this.clavier});

  /// Clavier système (captures) sous le pied.
  final Widget? clavier;

  /// Commande d'en-tête à la place du bouton fermer.
  final Widget? commande;

  /// Défilement initial du contenu (captures).
  final double defilement;

  /// Bouton de fermeture dans l'en-tête.
  final bool fermer;

  /// Dialogue bas affiché sous voile.
  final Widget? dialogue;
  final String titre;

  /// Visionneuse : toujours en thème sombre.
  final bool immersif;
  final String? sousTitre;
  final List<Widget> enfants;
  final Widget? pied;
  final VoidCallback? onRetour, onFermer;
  @override
  Widget build(BuildContext context) {
    if (immersif && Theme.of(context).brightness == Brightness.light) {
      return Theme(data: brainetTheme(Brightness.dark), child: Builder(builder: _corps));
    }
    return _corps(context);
  }

  Widget _corps(BuildContext context) {
    final c = BrainetColors.of(context);
    final haut = MediaQuery.paddingOf(context).top;
    final page = ColoredBox(
      color: c.fond,
      child: Column(children: [
        SizedBox(height: haut),
        EnTeteRetour(
          titre,
          sousTitre: sousTitre,
          onRetour: onRetour,
          action: commande != null ? Padding(padding: const EdgeInsets.only(right: 8), child: commande) : fermer ? Padding(padding: const EdgeInsets.only(right: 8), child: BoutonIcone(BrainetIcons.fermer, libelle: 'Fermer', onTap: onFermer)) : null,
        ),
        Expanded(
          child: ListView(
            controller: defilement > 0 ? ScrollController(initialScrollOffset: defilement) : null,
            padding: const EdgeInsets.all(16),
            physics: const ClampingScrollPhysics(),
            children: [for (var i = 0; i < enfants.length; i++) ...[if (i > 0) const SizedBox(height: 16), enfants[i]]],
          ),
        ),
        if (pied != null) clavier == null ? BarreActions(child: pied!) : MediaQuery.removePadding(context: context, removeBottom: true, child: BarreActions(child: pied!)),
        if (clavier != null) clavier!,
      ]),
    );
    if (dialogue == null) return page;
    return Stack(children: [
      page,
      Positioned(top: haut + 64, left: 0, right: 0, bottom: 0, child: const ColoredBox(color: BrainetColors.voile)),
      Positioned(left: 0, right: 0, bottom: 0, child: dialogue!),
    ]);
  }
}

/// Pied d'envoi : champ de légende + bouton plein.
class PiedEnvoi extends StatelessWidget {
  const PiedEnvoi({super.key, required this.action, this.legende = 'Ajouter un message…', this.onEnvoyer});
  final String action, legende;
  final VoidCallback? onEnvoyer;
  @override
  Widget build(BuildContext context) => Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        ChampMessages(texte: legende),
        const SizedBox(height: 8),
        BoutonInverse(action, onTap: onEnvoyer),
      ]);
}

/// Image arrondie 8.
class PhotoArrondie extends StatelessWidget {
  const PhotoArrondie(this.image, {super.key, required this.hauteur});
  final ImageProvider image;
  final double hauteur;
  @override
  Widget build(BuildContext context) =>
      ClipRRect(borderRadius: BorderRadius.circular(8), child: Image(image: image, height: hauteur, width: double.infinity, fit: BoxFit.cover));
}

/// Deux photos côte à côte (gouttière 8).
class PairePhotos extends StatelessWidget {
  const PairePhotos(this.a, this.b, {super.key});
  final ImageProvider a, b;
  @override
  Widget build(BuildContext context) => Row(children: [
        Expanded(child: PhotoArrondie(a, hauteur: 131)),
        const SizedBox(width: 8),
        Expanded(child: PhotoArrondie(b, hauteur: 131)),
      ]);
}

/// Aperçu de document (surface tertiaire, bord, rayon 12).
class ApercuDocument extends StatelessWidget {
  const ApercuDocument({super.key, required this.nom, required this.details});
  final String nom, details;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: c.surfaceTertiaire, borderRadius: BorderRadius.circular(12)),
      foregroundDecoration: BoxDecoration(borderRadius: BorderRadius.circular(12), border: Border.all(color: c.bordure)),
      child: Row(children: [
        BrainetIcon(BrainetIcons.fichier, taille: 28, couleur: c.texte),
        const SizedBox(width: 12),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(nom, style: BrainetText.nomConversation.copyWith(color: c.texte)),
            const SizedBox(height: 4),
            Text(details, style: BrainetText.apercu12.copyWith(color: c.texteSecondaire)),
          ]),
        ),
      ]),
    );
  }
}

/// Texte d'information 13/18.9.
class InfoTexte extends StatelessWidget {
  const InfoTexte(this.texte, {super.key, this.fort = false, this.semi = false, this.petit = false});
  final String texte;
  final bool fort, semi;

  /// 12/17.4 au lieu de 13/18.9.
  final bool petit;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    var st = (petit ? BrainetText.apercu12 : BrainetText.regular13h189).copyWith(color: fort || semi ? c.texte : c.texteSecondaire);
    if (semi) st = st.copyWith(fontWeight: FontWeight.w600, fontVariations: const [FontVariation('wght', 600)]);
    return Text(texte, style: st);
  }
}

/// Progression : libellé, jauge 4, pourcentage.
class Progression extends StatelessWidget {
  const Progression({super.key, required this.libelle, required this.valeur, this.pourcentage});
  final String libelle;
  final double valeur;

  /// Pourcentage affiché (par défaut, arrondi de [valeur]).
  final int? pourcentage;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      label: libelle,
      value: '${pourcentage ?? (valeur * 100).round()} %',
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        InfoTexte(libelle, fort: true),
        const SizedBox(height: 12),
        LayoutBuilder(
          builder: (_, cs) => Container(
            height: 4,
            decoration: BoxDecoration(color: c.bordure, borderRadius: BorderRadius.circular(2)),
            alignment: Alignment.centerLeft,
            child: Container(width: (cs.maxWidth * valeur).roundToDouble(), height: 4, decoration: BoxDecoration(color: c.texte, borderRadius: BorderRadius.circular(2))),
          ),
        ),
        const SizedBox(height: 12),
        Text('${pourcentage ?? (valeur * 100).round()} %', style: BrainetText.apercu12.copyWith(color: c.texteSecondaire)),
      ]),
    );
  }
}

/// Position partagée : carte, lieu, mention.
class ApercuPosition extends StatelessWidget {
  const ApercuPosition({super.key, required this.carte, required this.lieu, this.hauteur = 330, this.mention = 'Position approximative · Carte indicative de démonstration'});
  final ImageProvider carte;
  final String lieu, mention;
  final double hauteur;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      ClipRRect(borderRadius: BorderRadius.circular(12), child: Image(image: carte, height: hauteur, fit: BoxFit.cover, semanticLabel: 'Carte indicative')),
      const SizedBox(height: 12),
      InfoTexte(lieu, semi: true),
      const SizedBox(height: 12),
      Text(mention, style: BrainetText.regular11h16.copyWith(color: c.texteSecondaire)),
    ]);
  }
}

/// Visionneuse noire (358 × [hauteur]) : média centré, ou [plein] pour un zoom recadré.
class Visionneuse extends StatelessWidget {
  const Visionneuse({super.key, required this.image, this.hauteur = 540, this.hauteurMedia = 193, this.arrondi = 0, this.plein = false});
  final ImageProvider image;
  final double hauteur, hauteurMedia, arrondi;
  final bool plein;
  @override
  Widget build(BuildContext context) => Container(
        height: hauteur,
        color: BrainetColors.mediaNoir,
        alignment: Alignment.center,
        child: plein
            ? Image(image: image, height: hauteur, width: double.infinity, fit: BoxFit.cover, semanticLabel: 'Image reçue')
            : ClipRRect(
                borderRadius: BorderRadius.circular(arrondi),
                child: Image(image: image, height: hauteurMedia, width: double.infinity, fit: BoxFit.cover, semanticLabel: 'Image reçue'),
              ),
      );
}

/// Commandes de média : télécharger, partager.
class CommandesMedia extends StatelessWidget {
  const CommandesMedia({super.key, this.onTelecharger, this.onPartager});
  final VoidCallback? onTelecharger, onPartager;
  @override
  Widget build(BuildContext context) => Row(children: [
        BoutonIcone(BrainetIcons.telecharger, libelle: 'Télécharger', onTap: onTelecharger),
        const SizedBox(width: 16),
        BoutonIcone(BrainetIcons.partage, libelle: 'Partager', onTap: onPartager),
      ]);
}

/// Commandes de lecture vidéo : progression + lecture, volume, plein écran.
class CommandesVideo extends StatelessWidget {
  const CommandesVideo({super.key, required this.temps, required this.valeur, required this.pourcentage});
  final String temps;
  final double valeur;
  final int pourcentage;
  @override
  Widget build(BuildContext context) => Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Progression(libelle: temps, valeur: valeur, pourcentage: pourcentage),
        const SizedBox(height: 8),
        const Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
          BoutonIcone(BrainetIcons.lecture, libelle: 'Lire'),
          BoutonIcone(BrainetIcons.volume, libelle: 'Son'),
          BoutonIcone(BrainetIcons.agrandir, libelle: 'Plein écran'),
        ]),
      ]);
}
