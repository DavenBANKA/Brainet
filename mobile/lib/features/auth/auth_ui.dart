// Composants du parcours « 02 — Authentification » (Figma Brainet Mobile,
// page 01 — Design System : Bouton principal / secondaire / Google, Champ texte,
// Champ mot de passe, Champ date, Sélecteur, Alerte, Introduction, En-tête).
// Mesures relevées dans le Figma (cadre 390 × 844).
import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';

const brainetSymbole = 'assets/Logo abstrait blanc sur fond transparent.png';

/// Espace les enfants d'une colonne comme l'« espacement » d'une auto-layout Figma.
List<Widget> espaces(double gap, Iterable<Widget?> children) {
  final list = children.whereType<Widget>().toList();
  return [
    for (var i = 0; i < list.length; i++) ...[if (i > 0) SizedBox(height: gap), list[i]],
  ];
}

/// Symbole Brainet (image du Figma, cadrage « remplir » centré).
class SymboleBrainet extends StatelessWidget {
  const SymboleBrainet({super.key, this.largeur = 72, this.hauteur = 54});
  final double largeur, hauteur;
  @override
  Widget build(BuildContext context) => SizedBox(
        width: largeur,
        height: hauteur,
        child: Image.asset(brainetSymbole, fit: BoxFit.cover, semanticLabel: 'Brainet', filterQuality: FilterQuality.medium),
      );
}

enum EnTete { aucun, retour, identite }

/// Gabarit d'un écran du parcours : en-tête de 56, contenu défilant
/// (marges 24, haut 12), actions fixées en bas (24 au-dessus, 30 en dessous).
class AuthPage extends StatelessWidget {
  const AuthPage({
    super.key,
    this.enTete = EnTete.retour,
    this.epaisseurRetour = 1.6,
    this.onRetour,
    required this.contenu,
    this.espacement = 24,
    this.hautContenu = 12,
    this.actions = const [],
    this.margeActions = const EdgeInsets.fromLTRB(24, 24, 24, 30),
  });

  final EnTete enTete;
  final double epaisseurRetour;
  final VoidCallback? onRetour;
  final List<Widget?> contenu;
  final double espacement;
  final double hautContenu;
  final List<Widget?> actions;
  final EdgeInsets margeActions;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final safe = MediaQuery.paddingOf(context);
    final boutons = actions.whereType<Widget>().toList();
    return Scaffold(
      backgroundColor: c.fond,
      body: Column(
        children: [
          SizedBox(height: safe.top),
          SizedBox(
            height: BrainetSize.enTete,
            child: switch (enTete) {
              EnTete.aucun => const SizedBox.expand(),
              EnTete.retour => Align(
                  alignment: Alignment.centerLeft,
                  child: Padding(
                    padding: const EdgeInsets.only(left: 16),
                    child: BoutonRetour(epaisseur: epaisseurRetour, onTap: onRetour),
                  ),
                ),
              EnTete.identite => const Align(
                  alignment: Alignment.topLeft,
                  child: Padding(padding: EdgeInsets.fromLTRB(24, 1, 0, 0), child: SymboleBrainet()),
                ),
            },
          ),
          Expanded(
            child: SingleChildScrollView(
              padding: EdgeInsets.fromLTRB(24, hautContenu, 24, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: espaces(espacement, contenu),
              ),
            ),
          ),
          if (boutons.isNotEmpty)
            Padding(
              padding: margeActions,
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: espaces(12, boutons)),
            ),
          SizedBox(height: safe.bottom),
        ],
      ),
    );
  }
}

/// « Retour » : zone tactile 44 × 44, flèche de 22.
class BoutonRetour extends StatelessWidget {
  const BoutonRetour({super.key, this.epaisseur = 1.6, this.onTap});
  final double epaisseur;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) => Semantics(
        button: true,
        label: 'Retour',
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: onTap ?? () => Navigator.maybePop(context),
          child: SizedBox.square(
            dimension: 44,
            child: Center(
              child: BrainetIcon(BrainetIcons.retour, taille: 22, epaisseur: epaisseur, couleur: BrainetColors.of(context).texte),
            ),
          ),
        ),
      );
}

/// « Brainet/Introduction » : titre 30 + description 15, espacement 12.
class Introduction extends StatelessWidget {
  const Introduction(this.titre, {super.key, this.description, this.centre = false});
  final String titre;
  final String? description;
  final bool centre;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final align = centre ? TextAlign.center : TextAlign.start;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: espaces(12, [
        Semantics(header: true, child: Text(titre, textAlign: align, style: BrainetText.titre30.copyWith(color: c.texte))),
        if (description != null) Text(description!, textAlign: align, style: BrainetText.texte15.copyWith(color: c.texteSecondaire)),
      ]),
    );
  }
}

/// Texte d'aide 13 gris (ou blanc).
class Aide extends StatelessWidget {
  const Aide(this.texte, {super.key, this.blanc = false});
  final String texte;
  final bool blanc;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Text(texte, style: BrainetText.regular13.copyWith(color: blanc ? c.texte : c.texteSecondaire));
  }
}

/// Bouton principal / secondaire du Figma (52, rayon 12, libellé 15 Semi Bold).
/// Désactivé : opacité 0,32. En cours : libellé « … en cours… », non cliquable.
class BoutonBrainet extends StatelessWidget {
  const BoutonBrainet(
    this.libelle, {
    super.key,
    this.onPressed,
    this.actif = true,
    this.enCours,
    this.secondaire = false,
    this.icone,
  });

  final String libelle;
  final VoidCallback? onPressed;
  final bool actif;
  /// Libellé affiché pendant l'opération (ex. « Envoi en cours… »).
  final String? enCours;
  final bool secondaire;
  final Widget? icone;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final fond = secondaire ? c.fond : c.actionFond;
    final bord = secondaire ? c.bordure : c.actionFond;
    final texte = secondaire ? c.texte : c.actionTexte;
    final occupe = enCours != null;
    final cliquable = actif && !occupe && onPressed != null;
    Widget bouton = Container(
      height: BrainetSize.bouton,
      decoration: BoxDecoration(
        color: fond,
        border: Border.all(color: bord),
        borderRadius: BorderRadius.circular(BrainetSize.rayonChamp),
      ),
      alignment: Alignment.center,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icone != null) ...[icone!, const SizedBox(width: 12)],
          Flexible(child: Text(enCours ?? libelle, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.semi15.copyWith(color: texte))),
        ],
      ),
    );
    if (!actif && !occupe) bouton = Opacity(opacity: 0.32, child: bouton);
    return Semantics(
      button: true,
      enabled: cliquable,
      label: enCours ?? libelle,
      excludeSemantics: true,
      child: GestureDetector(behavior: HitTestBehavior.opaque, onTap: cliquable ? onPressed : null, child: bouton),
    );
  }
}

/// « Brainet/Bouton Google ».
class BoutonGoogle extends StatelessWidget {
  const BoutonGoogle({super.key, this.onPressed, this.enCours});
  final VoidCallback? onPressed;
  final String? enCours;
  @override
  Widget build(BuildContext context) => BoutonBrainet(
        'Continuer avec Google',
        secondaire: true,
        onPressed: onPressed,
        enCours: enCours,
        icone: const BrainetPicto(BrainetIcons.google),
      );
}

/// « Lien d'action » : zone de 44, libellé 13 Medium centré.
class LienAction extends StatelessWidget {
  const LienAction(this.libelle, {super.key, this.onTap, this.attenue = false, this.alignement = Alignment.center});
  final String libelle;
  final VoidCallback? onTap;
  final bool attenue;
  final Alignment alignement;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      button: true,
      enabled: onTap != null,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: SizedBox(
          height: 44,
          child: Align(
            alignment: alignement,
            child: Text(libelle, style: BrainetText.medium13.copyWith(color: attenue ? c.texteSecondaire : c.texte)),
          ),
        ),
      ),
    );
  }
}

/// Lien « Question ? Action » (13 Regular gris + action Semi Bold blanche).
class LienCompte extends StatelessWidget {
  const LienCompte(this.question, this.action, {super.key, this.onTap});
  final String question, action;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      button: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: SizedBox(
          height: 44,
          child: Center(
            child: Text.rich(
              TextSpan(children: [
                TextSpan(text: question),
                TextSpan(text: action, style: BrainetText.semi13.copyWith(color: c.texte)),
              ]),
              style: BrainetText.regular13.copyWith(color: c.texteSecondaire),
            ),
          ),
        ),
      ),
    );
  }
}

enum EtatChamp { normal, erreur }

/// « Brainet/Champ texte », « Champ mot de passe », « Champ date », « Sélecteur ».
/// Libellé 13 Medium, zone 52 (fond surface, bord 1, rayon 12, marge 16),
/// accessoire 44 × 44 à droite ; en erreur : bord blanc en tirets 4/3 et message 12.
class ChampBrainet extends StatelessWidget {
  const ChampBrainet({
    super.key,
    required this.libelle,
    this.controller,
    this.indication,
    this.valeur,
    this.erreur,
    this.accessoire,
    this.onAccessoire,
    this.prefixe,
    this.masque = false,
    this.clavier,
    this.autofill,
    this.onChanged,
    this.onTap,
    this.majuscules = false,
    this.focusNode,
    this.actionClavier,
    this.onSubmitted,
  });

  final String libelle;
  final TextEditingController? controller;
  final String? indication;
  /// Champ en lecture seule (date, sélecteur) : texte affiché.
  final String? valeur;
  final String? erreur;
  final BrainetIconData? accessoire;
  final VoidCallback? onAccessoire;
  final String? prefixe;
  final bool masque;
  final TextInputType? clavier;
  final Iterable<String>? autofill;
  final ValueChanged<String>? onChanged;
  /// Champ non saisissable (date, sélecteur) : ouvre un choix.
  final VoidCallback? onTap;
  final bool majuscules;
  final FocusNode? focusNode;
  final TextInputAction? actionClavier;
  final ValueChanged<String>? onSubmitted;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    // Dans le Figma, la saisie et le texte indicatif sont tous deux en gris secondaire.
    final style = BrainetText.regular15.copyWith(color: c.texteSecondaire);
    Widget saisie;
    if (onTap != null || controller == null) {
      saisie = Text(valeur?.isNotEmpty == true ? valeur! : (indication ?? ''), style: style, maxLines: 1, overflow: TextOverflow.ellipsis);
    } else {
      saisie = TextField(
        controller: controller,
        focusNode: focusNode,
        obscureText: masque,
        keyboardType: clavier,
        autofillHints: autofill,
        onChanged: onChanged,
        onSubmitted: onSubmitted,
        textInputAction: actionClavier,
        textCapitalization: majuscules ? TextCapitalization.characters : TextCapitalization.none,
        autocorrect: false,
        enableSuggestions: !masque,
        style: style,
        cursorColor: c.texte,
        cursorHeight: 18,
        decoration: InputDecoration(
          isCollapsed: true,
          filled: false,
          contentPadding: EdgeInsets.zero,
          border: InputBorder.none,
          enabledBorder: InputBorder.none,
          focusedBorder: InputBorder.none,
          errorBorder: InputBorder.none,
          focusedErrorBorder: InputBorder.none,
          disabledBorder: InputBorder.none,
          hintText: indication,
          hintStyle: style,
        ),
      );
      if (prefixe != null) {
        saisie = Row(children: [Text(prefixe!, style: style), Expanded(child: saisie)]);
      }
    }
    final zone = CustomPaint(
      painter: _BordChamp(enErreur: erreur != null, couleur: erreur != null ? c.texte : c.bordure, fond: c.surface),
      child: SizedBox(
        height: BrainetSize.champ,
        child: Row(
          children: [
            const SizedBox(width: 16),
            Expanded(child: Align(alignment: Alignment.centerLeft, child: saisie)),
            if (accessoire != null) ...[
              const SizedBox(width: 8),
              GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: onAccessoire ?? onTap,
                child: SizedBox.square(
                  dimension: 44,
                  child: Center(child: BrainetIcon(accessoire!, taille: 20, couleur: c.texteSecondaire)),
                ),
              ),
              const SizedBox(width: 4),
            ] else
              const SizedBox(width: 16),
          ],
        ),
      ),
    );
    return Semantics(
      label: libelle,
      textField: onTap == null,
      button: onTap != null,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(libelle, style: BrainetText.medium13.copyWith(color: c.texte)),
          const SizedBox(height: 8),
          onTap == null ? zone : GestureDetector(behavior: HitTestBehavior.opaque, onTap: onTap, child: zone),
          if (erreur != null) ...[
            const SizedBox(height: 8),
            Semantics(liveRegion: true, child: Text(erreur!, style: BrainetText.erreur12.copyWith(color: c.texteSecondaire))),
          ],
        ],
      ),
    );
  }
}

class _BordChamp extends CustomPainter {
  _BordChamp({required this.enErreur, required this.couleur, required this.fond});
  final bool enErreur;
  final Color couleur, fond;
  @override
  void paint(Canvas canvas, Size size) {
    final rr = RRect.fromRectAndRadius(Offset.zero & size, const Radius.circular(BrainetSize.rayonChamp));
    canvas.drawRRect(rr, Paint()..color = fond);
    final bord = Paint()
      ..color = couleur
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1;
    final inner = rr.deflate(0.5);
    if (!enErreur) {
      canvas.drawRRect(inner, bord);
      return;
    }
    final path = Path()..addRRect(inner);
    for (final m in path.computeMetrics()) {
      var d = 0.0;
      while (d < m.length) {
        canvas.drawPath(m.extractPath(d, math.min(d + 4, m.length)), bord);
        d += 7;
      }
    }
  }

  @override
  bool shouldRepaint(_BordChamp old) => old.enErreur != enErreur || old.couleur != couleur || old.fond != fond;
}

/// « Brainet/Alerte » : cadre surface, icône 18, texte 13 gris (largeur 280).
class AlerteBrainet extends StatelessWidget {
  const AlerteBrainet(this.texte, {super.key, this.erreur = false});
  final String texte;
  final bool erreur;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      liveRegion: erreur,
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: c.surface,
          border: Border.all(color: c.bordure),
          borderRadius: BorderRadius.circular(BrainetSize.rayonChamp),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            BrainetIcon(erreur ? BrainetIcons.alerte : BrainetIcons.info, taille: 18, couleur: c.texte),
            const SizedBox(width: 12),
            Expanded(child: Text(texte, style: BrainetText.regular13.copyWith(color: c.texteSecondaire))),
          ],
        ),
      ),
    );
  }
}

/// « Symbole d'état » : cercle de 64 (surface, bord), icône de 28 ou progression.
class SymboleEtat extends StatelessWidget {
  const SymboleEtat({super.key, this.icone, this.progression = false});
  final BrainetIconData? icone;
  final bool progression;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Align(
      alignment: Alignment.centerLeft,
      child: Container(
        width: 64,
        height: 64,
        decoration: BoxDecoration(color: c.surface, shape: BoxShape.circle, border: Border.all(color: c.bordure)),
        alignment: Alignment.center,
        child: progression
            ? SizedBox.square(dimension: 28, child: CustomPaint(painter: _Arc(c.texte)))
            : BrainetIcon(icone!, taille: 28, couleur: c.texte),
      ),
    );
  }
}

/// Anneau de progression du Figma : arc de 0 à 270°, trait de 2.
class _Arc extends CustomPainter {
  _Arc(this.couleur);
  final Color couleur;
  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawArc(
      (Offset.zero & size).deflate(1),
      0,
      math.pi * 1.5,
      false,
      Paint()
        ..color = couleur
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2,
    );
  }

  @override
  bool shouldRepaint(_Arc old) => old.couleur != couleur;
}

/// Case à cocher du Figma (20 × 20, rayon 4) dans une zone tactile de 44.
class CaseBrainet extends StatelessWidget {
  const CaseBrainet({super.key, required this.coche, this.onChanged});
  final bool coche;
  final ValueChanged<bool>? onChanged;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      checked: coche,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onChanged == null ? null : () => onChanged!(!coche),
        child: SizedBox.square(
          dimension: 44,
          child: Align(
            alignment: Alignment.centerLeft,
            child: Container(
              width: 20,
              height: 20,
              decoration: BoxDecoration(
                color: coche ? c.actionFond : c.surface,
                border: Border.all(color: c.bordure),
                borderRadius: BorderRadius.circular(4),
              ),
              child: coche
                  ? Padding(
                      padding: const EdgeInsets.only(left: 2.5, top: 0.5),
                      child: Text('✓', style: BrainetText.semi15.copyWith(fontSize: 14, color: c.actionTexte)),
                    )
                  : null,
            ),
          ),
        ),
      ),
    );
  }
}

/// Cadre « Adresse du compte » (libellé 13 gris + valeur 15 Semi Bold).
class CadreValeur extends StatelessWidget {
  const CadreValeur({super.key, required this.libelle, required this.valeur});
  final String libelle, valeur;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: c.surface,
        border: Border.all(color: c.bordure),
        borderRadius: BorderRadius.circular(BrainetSize.rayonChamp),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(libelle, style: BrainetText.regular13.copyWith(color: c.texteSecondaire)),
          const SizedBox(height: 8),
          Text(valeur, style: BrainetText.semi15.copyWith(color: c.texte), maxLines: 1, overflow: TextOverflow.ellipsis),
        ],
      ),
    );
  }
}

/// Ligne « icône 16 + texte 13 » (vérification du pseudo, disponibilité).
class LigneEtat extends StatelessWidget {
  const LigneEtat({super.key, required this.icone, required this.texte, this.blanc = false});
  final BrainetIconData icone;
  final String texte;
  final bool blanc;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      liveRegion: true,
      child: Row(
        children: [
          BrainetIcon(icone, taille: 16, couleur: c.texte),
          const SizedBox(width: 8),
          Expanded(child: Text(texte, style: BrainetText.regular13.copyWith(color: blanc ? c.texte : c.texteSecondaire))),
        ],
      ),
    );
  }
}
