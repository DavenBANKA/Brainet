// 08B — section 97 : écran principal des paramètres (recherche, sections, états).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';

/// En-tête des paramètres : retour 44 (marge 16), titre aligné à gauche à 76.
class EnTeteParametres extends StatelessWidget {
  const EnTeteParametres(this.titre, {super.key, this.onRetour, this.action, this.onAction});
  final String titre;
  final VoidCallback? onRetour;
  /// Action à droite (« Enregistrer », 12 Semi Bold, zone de 96).
  final String? action;
  final VoidCallback? onAction;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      height: 56,
      foregroundDecoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
      child: Row(children: [
        Semantics(
          button: true,
          label: 'Retour',
          excludeSemantics: true,
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: onRetour ?? () => Navigator.maybePop(context),
            child: SizedBox(width: 76, height: 56, child: Padding(padding: const EdgeInsets.only(left: 27), child: Align(alignment: Alignment.centerLeft, child: BrainetIcon(BrainetIcons.retour, taille: 22, couleur: c.texte)))),
          ),
        ),
        Expanded(child: Semantics(header: true, child: Text(titre, maxLines: 1, style: BrainetText.semi15.copyWith(color: c.texte)))),
        if (action != null)
          GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: onAction,
            child: SizedBox(width: 96, height: 44, child: Align(alignment: Alignment.centerLeft, child: Text(action!, style: BrainetText.semi12Auto.copyWith(color: c.texte)))),
          ),
      ]),
    );
  }
}

/// Ligne de paramètre : icône 24, libellé 14/18 (précision 12 secondaire), chevron, filet bas.
class LigneParametre extends StatelessWidget {
  const LigneParametre(this.libelle, {super.key, this.icone, this.precision, this.danger = false, this.recherche = false, this.interrupteur, this.fin, this.lignesPrecision, this.lignesLibelle = 1, this.pisteNeutre = false, this.onTap});
  /// Interrupteur éteint dessiné en gris (piste filet, curseur secondaire).
  final bool pisteNeutre;
  /// Libellé sur plusieurs lignes (texte long, sans précision).
  final int lignesLibelle;
  /// Nombre de lignes de la précision quand elle passe à la ligne (sinon : ses retours à la ligne).
  final int? lignesPrecision;
  /// Interrupteur à la place du chevron (null : chevron).
  final bool? interrupteur;
  /// Icône de fin à la place du chevron (sélecteur : cercle coché ou vide).
  final BrainetIconData? fin;
  final BrainetIconData? icone;
  final String libelle;
  final String? precision;
  final bool danger;
  /// Résultat de recherche : sans icône, interligne 20.
  final bool recherche;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final couleur = danger ? c.erreur : c.texte;
    final h = recherche ? 20.0 : 18.0;
    final lignes = precision == null ? 0 : (lignesPrecision ?? '\n'.allMatches(precision!).length + 1);
    final hauteur = precision == null ? (lignesLibelle > 1 ? 16.0 + h * lignesLibelle : (interrupteur != null ? 42.0 : 40.0)) : (recherche ? 16.0 + 20 * (lignes + 1) : 17.0 + 18 * (lignes + 1));
    final ligne = _ligne(context, c, couleur, h, hauteur);
    return recherche && precision == null && lignesLibelle == 1 ? SizedBox(height: 44, child: Align(alignment: Alignment.topCenter, child: ligne)) : ligne;
  }

  Widget _ligne(BuildContext context, BrainetColors c, Color couleur, double h, double hauteur) {
    return Semantics(
      button: true,
      label: precision == null ? libelle : '$libelle, $precision',
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Container(
          height: hauteur,
          foregroundDecoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
          child: Row(children: [
            if (icone != null) ...[BrainetIcon(icone!, taille: 24, couleur: couleur), const SizedBox(width: 12)],
            Expanded(
              child: Text.rich(
                TextSpan(children: [
                  TextSpan(text: libelle, style: BrainetText.regular14.copyWith(height: h / 14, color: couleur)),
                  if (precision != null) TextSpan(text: '\n$precision', style: BrainetText.regular12.copyWith(fontSize: recherche ? 14 : 12, height: h / (recherche ? 14 : 12), color: recherche ? c.texte : c.texteSecondaire)),
                ]),
              ),
            ),
            const SizedBox(width: 12),
            if (fin != null)
              BrainetIcon(fin!, taille: 24, couleur: c.texte)
            else if (interrupteur == null)
              BrainetIcon(BrainetIcons.chevronDroite, taille: 24, couleur: c.texteSecondaire)
            else
              Opacity(
                opacity: interrupteur! || pisteNeutre ? 1 : 0.45,
                child: Container(
                  width: 44,
                  height: 26,
                  padding: const EdgeInsets.all(3),
                  alignment: interrupteur! ? Alignment.centerRight : Alignment.centerLeft,
                  decoration: BoxDecoration(color: pisteNeutre ? c.bordure : c.actionFond, borderRadius: BorderRadius.circular(13)),
                  child: Container(width: 20, height: 20, decoration: BoxDecoration(color: pisteNeutre ? c.texteSecondaire : c.actionTexte, shape: BoxShape.circle)),
                ),
              ),
          ]),
        ),
      ),
    );
  }
}

/// Titre de section (13 Medium secondaire), bloc de 32.
class SectionParametres extends StatelessWidget {
  const SectionParametres(this.titre, {super.key});
  final String titre;
  @override
  Widget build(BuildContext context) => SizedBox(
        height: 32,
        child: Align(alignment: Alignment.bottomLeft, child: Padding(padding: const EdgeInsets.only(bottom: 8), child: Text(titre, style: BrainetText.medium13.copyWith(color: BrainetColors.of(context).texteSecondaire)))),
      );
}

/// Entrée de la liste des paramètres.
class EntreeParametre {
  const EntreeParametre(this.libelle, {this.icone, this.precision, this.danger = false, this.section});
  final String libelle;
  final BrainetIconData? icone;
  final String? precision;
  final bool danger;
  /// Titre de section affiché avant l'entrée.
  final String? section;
}

/// Liste complète, dans l'ordre du Figma (trois écrans de défilement).
const entreesParametres = [
  EntreeParametre('Voir le profil', icone: BrainetIcons.profil, precision: '@camille.martin'),
  EntreeParametre('Informations personnelles', icone: BrainetIcons.utilisateur, section: 'Compte'),
  EntreeParametre('Sécurité', icone: BrainetIcons.bouclierSimple),
  EntreeParametre('Confidentialité', icone: BrainetIcons.cadenasSimple),
  EntreeParametre('Comptes bloqués', icone: BrainetIcons.utilisateurRetire),
  EntreeParametre('Notifications', icone: BrainetIcons.cloche, precision: 'Activées', section: 'Préférences'),
  EntreeParametre('Apparence', icone: BrainetIcons.lune, precision: 'Sombre'),
  EntreeParametre('Langue', icone: BrainetIcons.langues, precision: 'Français'),
  EntreeParametre('Favoris', icone: BrainetIcons.favori, section: 'Contenus'),
  EntreeParametre('Parrainage', icone: BrainetIcons.personnes, precision: '1 remise disponible', section: 'Brainet'),
  EntreeParametre('Badge Brainet', icone: BrainetIcons.badgeCoche, precision: 'Non actif'),
  EntreeParametre('Centre d’aide', icone: BrainetIcons.aide),
  EntreeParametre('Envoyer un feedback', icone: BrainetIcons.messageCarre),
  EntreeParametre('Contacter l’assistance', icone: BrainetIcons.casque),
  EntreeParametre('À propos', icone: BrainetIcons.info),
  EntreeParametre('Conditions d’utilisation', icone: BrainetIcons.fichier, section: 'Informations légales'),
  EntreeParametre('Politique de confidentialité', icone: BrainetIcons.bouclierCoche),
  EntreeParametre('Déconnexion', icone: BrainetIcons.deconnexion, danger: true, section: 'Session'),
  EntreeParametre('Supprimer le compte', icone: BrainetIcons.poubelle, danger: true),
];

enum EtatParametresListe { pret, chargement, erreur }

/// Résultat de recherche (libellé, précision éventuelle).
typedef ResultatParametre = (String libelle, String? precision);

/// 97 — Paramètres.
class ParametresScreen extends StatelessWidget {
  const ParametresScreen({
    super.key,
    this.nom = 'Camille Martin',
    this.pseudo = 'camille.martin',
    this.page,
    this.etat = EtatParametresListe.pret,
    this.recherche,
    this.resultats = const [],
    this.detailResultats = true,
    this.clavier,
    this.onEntree,
  });
  final String nom, pseudo;
  /// Écran de défilement du Figma (1, 2 ou 3) ; null : liste entière.
  final int? page;
  final EtatParametresListe etat;
  /// Texte recherché (null : pas de recherche).
  final String? recherche;
  final List<ResultatParametre> resultats;
  /// Titre « N résultats » et précisions (sinon liste simple, clavier ouvert).
  final bool detailResultats;
  final Widget? clavier;
  final ValueChanged<String>? onEntree;

  static const _pages = [(0, 7), (7, 16), (16, 19)];

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final titre18 = BrainetText.titre18Panneau.copyWith(height: 28 / 18, color: c.texte);
    Widget champ({required bool saisie}) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          SizedBox(
            height: saisie ? 20 : 16,
            child: Text('Rechercher dans les paramètres', style: (saisie ? BrainetText.regular14.copyWith(height: 20 / 14) : BrainetText.medium13).copyWith(color: c.texte)),
          ),
          const SizedBox(height: 8),
          Container(
            height: 52,
            padding: EdgeInsets.only(left: 16, right: saisie ? 4 : 16),
            decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
            foregroundDecoration: BoxDecoration(border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(12)),
            child: Row(children: [
              Expanded(
                child: Text(recherche ?? 'Rechercher',
                    style: (saisie ? BrainetText.regular14.copyWith(height: 20 / 14) : BrainetText.regular15).copyWith(color: recherche == null ? c.texteSecondaire : c.texte)),
              ),
              if (saisie) SizedBox.square(dimension: 44, child: Center(child: BrainetIcon(BrainetIcons.oeil, taille: 20, couleur: c.texte))),
            ]),
          ),
        ]);
    final List<Widget> corps;
    if (etat == EtatParametresListe.chargement) {
      corps = squeletteParametres(context, 12);
    } else if (etat == EtatParametresListe.erreur) {
      corps = [
        Text('Les paramètres ne sont pas disponibles', style: titre18),
        Text('Vos préférences n’ont pas été modifiées.', style: BrainetText.regular14.copyWith(height: 20 / 14, color: c.texteSecondaire)),
        Container(
          height: 44,
          alignment: Alignment.center,
          decoration: BoxDecoration(color: c.actionFond, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(12)),
          child: Text('Réessayer', style: BrainetText.regular14.copyWith(height: 20 / 14, color: c.actionTexte)),
        ),
      ];
    } else if (recherche != null) {
      corps = [
        champ(saisie: true),
        if (resultats.isEmpty) ...[
          Text('Aucun résultat', style: titre18),
          Text('Essayez un autre mot-clé.', style: BrainetText.regular14.copyWith(height: 20 / 14, color: c.texteSecondaire)),
        ] else ...[
          if (detailResultats) Text('${resultats.length} résultats', style: titre18),
          for (final (l, p) in resultats)
            SizedBox(height: detailResultats ? 56 : 44, child: Align(alignment: Alignment.topCenter, child: LigneParametre(l, precision: detailResultats ? p : null, recherche: true, onTap: () => onEntree?.call(l)))),
        ],
      ];
    } else {
      final (debut, fin) = page == null ? (0, entreesParametres.length) : _pages[page! - 1];
      corps = [
        if (page == null || page == 1) ...[
          SizedBox(height: 88, child: Align(alignment: Alignment.topCenter, child: champ(saisie: false))),
          Container(
            height: 80,
            color: c.fond,
            padding: const EdgeInsets.all(16),
            child: Padding(
              padding: const EdgeInsets.only(left: 16),
              child: Row(children: [
                Container(
                  width: 40,
                  height: 40,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: c.surface, shape: BoxShape.circle, border: Border.all(color: c.bordure)),
                  child: Text(nom.split(' ').map((m) => m.isEmpty ? '' : m[0]).take(2).join(), style: BrainetText.regular14.copyWith(height: 20 / 14, color: c.texte)),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                    SizedBox(height: 20, child: Text(nom, style: BrainetText.regular14.copyWith(height: 20 / 14, color: c.texte))),
                    const SizedBox(height: 4),
                    SizedBox(height: 18, child: Text('@$pseudo  ·', style: BrainetText.meta12.copyWith(color: c.texteSecondaire))),
                  ]),
                ),
              ]),
            ),
          ),
        ],
        for (final e in entreesParametres.sublist(debut, fin)) ...[
          if (e.section != null) SectionParametres(e.section!),
          LigneParametre(e.libelle, icone: e.icone, precision: e.libelle == 'Voir le profil' ? '@$pseudo' : e.precision, danger: e.danger, onTap: () => onEntree?.call(e.libelle)),
        ],
      ];
    }
    return SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        const EnTeteParametres('Paramètres'),
        Expanded(
          child: Stack(children: [
            ListView(padding: EdgeInsets.fromLTRB(16, recherche != null || etat != EtatParametresListe.pret ? 16 : 8, 16, 16), children: [
              for (final (i, w) in corps.indexed) ...[if (i > 0) const SizedBox(height: 8), w],
            ]),
            if (page != null)
              Positioned(right: 16, bottom: 4, child: Text('$page / 3', style: BrainetText.regular10.copyWith(color: c.texteSecondaire))),
          ]),
        ),
        ?clavier,
      ]),
    );
  }
}


/// Champ des paramètres : libellé 14/20, zone 52 (rayon 12), œil à droite.
class ChampParametre extends StatelessWidget {
  const ChampParametre(this.libelle, {super.key, this.valeur = '', this.indication = '', this.oeil = true, this.focus = false, this.controleur, this.masque = false, this.lignes = 1, this.onChanged});
  final ValueChanged<String>? onChanged;
  /// Lignes de la valeur (texte replié dans la zone de 52).
  final int lignes;
  final String libelle, valeur, indication;
  final bool oeil, focus, masque;
  final TextEditingController? controleur;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final style = BrainetText.regular14.copyWith(height: 20 / 14, color: c.texte);
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      SizedBox(height: 20, child: Text(libelle, style: style)),
      const SizedBox(height: 8),
      Container(
        height: 52,
        padding: EdgeInsets.only(left: 16, right: oeil ? 4 : 16),
        decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
        foregroundDecoration: BoxDecoration(border: Border.all(color: focus ? c.texte : c.bordure), borderRadius: BorderRadius.circular(12)),
        child: Row(children: [
          Expanded(
            child: controleur == null
                ? Text(valeur.isEmpty ? indication : valeur, maxLines: lignes, style: style.copyWith(color: valeur.isEmpty ? c.texteSecondaire : c.texte))
                : TextField(controller: controleur, obscureText: masque, onChanged: onChanged, style: style, cursorColor: c.texte, decoration: InputDecoration.collapsed(hintText: indication, hintStyle: style.copyWith(color: c.texteSecondaire))),
          ),
          if (oeil) SizedBox.square(dimension: 44, child: Center(child: BrainetIcon(BrainetIcons.oeil, taille: 20, couleur: c.texte))),
        ]),
      ),
    ]);
  }
}

/// Bouton des paramètres : 44, rayon 12, libellé 14/20 centré (plein par défaut).
class BoutonParametre extends StatelessWidget {
  const BoutonParametre(this.libelle, {super.key, this.plein = true, this.danger = false, this.actif = true, this.confirmeDanger = false, this.onTap});
  final String libelle;
  final bool plein, danger, actif;
  /// Confirmation destructrice : fond rouge foncé, libellé blanc.
  final bool confirmeDanger;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      button: true,
      label: libelle,
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: actif ? onTap : null,
        child: Opacity(
          opacity: actif ? 1 : 0.4,
          child: Container(
            height: 44,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: confirmeDanger ? BrainetEtat.dangerFonce : (plein ? c.actionFond : c.fond),
              border: Border.all(color: c.bordure),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Text(libelle,
                style: BrainetText.regular14.copyWith(height: 20 / 14, color: confirmeDanger ? BrainetColors.mediaBlanc : (danger ? c.erreur : (plein ? c.actionTexte : c.texte)))),
          ),
        ),
      ),
    );
  }
}

/// Encadré d'information : icône 18, texte 13/18 secondaire.
class InfoParametre extends StatelessWidget {
  const InfoParametre(this.texte, {super.key, this.icone = BrainetIcons.info, this.principal = false});
  final String texte;
  /// Texte 14/20 en couleur principale (avis d'échec).
  final bool principal;
  final BrainetIconData icone;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      height: principal ? 68 : null,
      alignment: Alignment.topLeft,
      padding: EdgeInsets.fromLTRB(16, 16, 16, principal ? 12 : 16),
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
      foregroundDecoration: BoxDecoration(border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        BrainetIcon(icone, taille: 18, couleur: c.texte),
        const SizedBox(width: 12),
        Expanded(child: Text(texte, style: principal ? BrainetText.regular14.copyWith(height: 20 / 14, color: c.texte) : BrainetText.regular13.copyWith(height: 18 / 13, color: c.texteSecondaire))),
      ]),
    );
  }
}

/// Texte 14/20 (secondaire, erreur ou normal) et titre 18/28.
Widget texteParametre(BuildContext context, String t, {bool secondaire = true, bool erreur = false}) {
  final c = BrainetColors.of(context);
  return Text(t, style: BrainetText.regular14.copyWith(height: 20 / 14, color: erreur ? c.erreur : (secondaire ? c.texteSecondaire : c.texte)));
}

Widget titreParametre(BuildContext context, String t) => Text(t, style: BrainetText.titre18Panneau.copyWith(height: 28 / 18, color: BrainetColors.of(context).texte));

/// Squelette commun : en-tête, corps défilant (marges 16, écart 8), clavier éventuel.
class PageParametre extends StatelessWidget {
  const PageParametre({super.key, required this.titre, required this.corps, this.hautCorps = 16, this.clavier, this.ecart = 8, this.dialogue, this.hautDialogue = 316, this.action, this.page, this.hauteurCorps, this.pied});
  final String? action;
  /// Hauteur fixe du corps (cadre du Figma plus court que l'écran) ; null : tout l'espace.
  final double? hauteurCorps;
  /// Barre d'actions fixe sous le corps.
  final Widget? pied;
  /// Position « n / total » en bas à droite.
  final String? page;
  final String titre;
  final List<Widget> corps;
  final double hautCorps, ecart;
  final Widget? clavier;
  /// Dialogue de confirmation sur fond assombri (64 %).
  final Widget? dialogue;
  final double hautDialogue;
  @override
  Widget build(BuildContext context) {
    final page = _page(context);
    if (dialogue == null) return page;
    return Stack(children: [
      Positioned.fill(child: page),
      Positioned.fill(child: ColoredBox(color: BrainetColors.mediaNoir.withValues(alpha: 0.64))),
      Positioned(left: 16, right: 16, top: hautDialogue, child: dialogue!),
    ]);
  }

  Widget _corps(BuildContext context) {
    final contenu = Stack(children: [
      ListView(padding: EdgeInsets.fromLTRB(16, hautCorps, 16, 16), children: [
        for (final (i, w) in corps.indexed) ...[if (i > 0) SizedBox(height: ecart), w],
      ]),
      if (page != null) Positioned(right: 16, bottom: 4, child: Text(page!, style: BrainetText.regular10.copyWith(color: BrainetColors.of(context).texteSecondaire))),
    ]);
    return hauteurCorps == null ? Expanded(child: contenu) : SizedBox(height: hauteurCorps, child: contenu);
  }

  Widget _page(BuildContext context) => SafeArea(
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          EnTeteParametres(titre, action: action),
          _corps(context),
          ?pied,
          if (hauteurCorps != null && clavier == null) const Spacer(),
          ?clavier,
        ]),
      );
}

/// Dialogue de confirmation des paramètres : titre 18/28, texte, Annuler, action rouge.
class DialogueParametre extends StatelessWidget {
  const DialogueParametre({super.key, required this.titre, required this.texte, required this.action, this.plein = false, this.onAnnuler, this.onConfirmer});
  final String titre, texte, action;
  /// Action non destructrice (bouton plein habituel).
  final bool plein;
  final VoidCallback? onAnnuler, onConfirmer;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        titreParametre(context, titre),
        const SizedBox(height: 8),
        texteParametre(context, texte),
        const SizedBox(height: 8),
        BoutonParametre('Annuler', onTap: onAnnuler),
        const SizedBox(height: 8),
        BoutonParametre(action, confirmeDanger: !plein, onTap: onConfirmer),
      ]),
    );
  }
}

/// Choix d'un sélecteur unique : « ● » choisi (cercle coché, 40), « ○ » sinon (36), dans 44.
class ChoixParametre extends StatelessWidget {
  const ChoixParametre(this.libelle, {super.key, this.choisi = false, this.compact = false, this.onTap});
  final String libelle;
  final bool choisi;
  /// Sans la boîte de 44 (ligne de 36 ou 40 seule).
  final bool compact;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      selected: choisi,
      button: true,
      label: libelle,
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: SizedBox(
          height: compact ? (choisi ? 40 : 36) : 44,
          child: Align(
            alignment: Alignment.topCenter,
            child: Container(
              height: choisi ? 40 : 36,
              foregroundDecoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
              child: Row(children: [
                Expanded(child: Text('${choisi ? '●' : '○'} $libelle', style: BrainetText.regular14.copyWith(height: 20 / 14, color: c.texte))),
                if (choisi) BrainetIcon(BrainetIcons.cercleCoche, taille: 24, couleur: c.texte),
              ]),
            ),
          ),
        ),
      ),
    );
  }
}

/// Squelette de chargement : barres de 20 alternées (pleine largeur, 230).
List<Widget> squeletteParametres(BuildContext context, int n, {double court = 230, double rayon = 4}) {
  final c = BrainetColors.of(context);
  return [
    for (var i = 0; i < n; i++)
      Align(
        alignment: Alignment.centerLeft,
        child: FractionallySizedBox(
          widthFactor: i.isEven ? 1 : court / 358,
          child: Container(height: 20, decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(rayon))),
        ),
      ),
  ];
}

/// Bloc de compte : avatar 40 (photo ou initiales), nom 14/20 Medium, « @pseudo · ».
class BlocCompte extends StatelessWidget {
  const BlocCompte({super.key, required this.nom, required this.pseudo, this.avatar});
  final String nom, pseudo;
  final ImageProvider? avatar;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final initiales = nom.split(' ').where((m) => m.isNotEmpty).map((m) => m[0]).take(2).join();
    return Container(
      height: 80,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Row(children: [
        Container(
          width: 40,
          height: 40,
          alignment: Alignment.center,
          decoration: BoxDecoration(color: c.surface, shape: BoxShape.circle, image: avatar == null ? null : DecorationImage(image: avatar!, fit: BoxFit.cover)),
          foregroundDecoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: c.bordure)),
          child: avatar == null ? Text(initiales, style: BrainetText.medium13.copyWith(color: c.texte)) : null,
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
            SizedBox(height: 20, child: Text(nom, style: BrainetText.nom14.copyWith(color: c.texte))),
            const SizedBox(height: 4),
            SizedBox(height: 18, child: Text('@$pseudo  ·', style: BrainetText.meta12.copyWith(color: c.texteSecondaire))),
          ]),
        ),
      ]),
    );
  }
}

/// Recherche de la vue principale : libellé 13 Medium, zone 52 « Rechercher » (bloc de 88).
class RechercheSimple extends StatelessWidget {
  const RechercheSimple(this.libelle, {super.key, this.indication = 'Rechercher', this.oeil = false});
  final String libelle, indication;
  /// Accessoire « œil » (44) à droite (champ sensible).
  final bool oeil;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return SizedBox(
      height: 88,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        SizedBox(height: 16, child: Text(libelle, style: BrainetText.medium13.copyWith(color: c.texte))),
        const SizedBox(height: 8),
        Container(
          height: 52,
          padding: EdgeInsets.only(left: 16, right: oeil ? 4 : 16),
          alignment: Alignment.centerLeft,
          decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
          foregroundDecoration: BoxDecoration(border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(12)),
          child: Row(children: [
            Expanded(child: Text(indication, style: BrainetText.regular15.copyWith(color: c.texteSecondaire))),
            if (oeil) SizedBox.square(dimension: 44, child: Center(child: BrainetIcon(BrainetIcons.oeil, taille: 20, couleur: c.texte))),
          ]),
        ),
      ]),
    );
  }
}

/// Explication (13/20 secondaire, 4 au-dessus et au-dessous) : bloc de 8 + 20 par ligne.
Widget explicationParametre(BuildContext context, String texte, {int lignes = 1}) => SizedBox(
      height: 8 + 20.0 * lignes,
      child: Padding(
        padding: const EdgeInsets.only(top: 4),
        child: Text(texte, style: BrainetText.regular13.copyWith(height: 20 / 13, color: BrainetColors.of(context).texteSecondaire)),
      ),
    );

/// Bloc de statut : icône 24, titre 22/26.4, description 13/18 (16 au-dessus et au-dessous).
Widget statutParametre(BuildContext context, BrainetIconData icone, String titre, {String? description, bool danger = false}) {
  final c = BrainetColors.of(context);
  final couleur = danger ? c.erreur : c.texte;
  return Padding(
    padding: const EdgeInsets.symmetric(vertical: 16),
    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      BrainetIcon(icone, taille: 24, couleur: couleur),
      const SizedBox(height: 12),
      Text(titre, style: BrainetText.titre22.copyWith(height: 26.4 / 22, color: couleur)),
      if (description != null) ...[
        const SizedBox(height: 12),
        Text(description, style: BrainetText.regular13.copyWith(height: 18 / 13, color: c.texteSecondaire)),
      ],
    ]),
  );
}
