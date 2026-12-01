// Jetons du design system « Brainet Mobile » (Figma m8sHJqCQtsIvw8mIlP8lwG,
// page 01 — Brainet Design System). Ne jamais coder une couleur en dur dans un
// écran : toujours passer par BrainetColors.of(context) et BrainetText.
import 'package:flutter/material.dart';

@immutable
class BrainetColors extends ThemeExtension<BrainetColors> {
  const BrainetColors({
    required this.fond,
    required this.surface,
    required this.surfaceSecondaire,
    required this.bordure,
    required this.texte,
    required this.texteSecondaire,
    required this.actionFond,
    required this.actionTexte,
    required this.jaime,
    required this.erreur,
    required this.danger,
    required this.feuille,
    required this.surfaceTertiaire,
  });

  /// fond/principal
  final Color fond;
  /// surface/principale
  final Color surface;
  /// surface/secondaire
  final Color surfaceSecondaire;
  /// bordure/subtile
  final Color bordure;
  /// texte/principal
  final Color texte;
  /// texte/secondaire
  final Color texteSecondaire;
  /// action/fond (bouton principal)
  final Color actionFond;
  /// action/texte
  final Color actionTexte;
  /// action/jaime (cœur actif)
  final Color jaime;
  /// Alerte / erreur
  final Color erreur;
  /// Action destructive dans un menu (« Signaler »).
  final Color danger;
  /// Feuilles du profil (menus, confirmations) : #171717 / blanc.
  final Color feuille;
  /// Boutons secondaires et champs des feuilles du menu du profil : #171717 / #F3F3F3.
  final Color surfaceTertiaire;
  /// Bouton destructeur plein (« Bloquer ») : #B42318.
  static const dangerPlein = Color(0xFFB42318);
  /// Voile des panneaux (noir 80 %, les deux thèmes).
  static const voile = Color(0xCC000000);
  /// Rouge des libellés destructeurs de la page 05 (sombre / clair).
  static const rougeSombre = Color(0xFFFF6B6B);
  /// Actions destructrices des feuilles (« Bloquer », « Retirer ») : #E35B5B.
  static const destructif = Color(0xFFE35B5B);

  /// Couleurs des médias (lecteur Reels, visionneuse) : identiques dans les deux thèmes.
  static const mediaBlanc = Color(0xFFFFFFFF);
  /// Action destructive des dialogues de création (07A) : #E5484D, identique dans les deux thèmes.
  static const abandon = Color(0xFFE5484D);
  static const mediaNoir = Color(0xFF000000);
  /// Segment de lecture d'une partie indisponible (07B 86, à 50 %).
  static const indisponible = Color(0xFFFF3B30);
  static const mediaSecondaire = Color(0xFFA3A3A3);

  static const sombre = BrainetColors(
    fond: Color(0xFF000000),
    surface: Color(0xFF111111),
    surfaceSecondaire: Color(0xFF111111),
    bordure: Color(0xFF262626),
    texte: Color(0xFFFFFFFF),
    texteSecondaire: Color(0xFFA3A3A3),
    actionFond: Color(0xFFFFFFFF),
    actionTexte: Color(0xFF000000),
    jaime: Color(0xFFF0404A),
    erreur: Color(0xFFFF8A8A),
    danger: Color(0xFFF87171),
    feuille: Color(0xFF171717),
    surfaceTertiaire: Color(0xFF171717),
  );

  static const clair = BrainetColors(
    fond: Color(0xFFFAFAFA),
    surface: Color(0xFFFFFFFF),
    surfaceSecondaire: Color(0xFFF3F3F3),
    bordure: Color(0xFFE7E7E7),
    texte: Color(0xFF111111),
    texteSecondaire: Color(0xFF666666),
    actionFond: Color(0xFF111111),
    actionTexte: Color(0xFFFFFFFF),
    jaime: Color(0xFFF0404A),
    erreur: Color(0xFFB42318),
    danger: Color(0xFFB42318),
    feuille: Color(0xFFFFFFFF),
    surfaceTertiaire: Color(0xFFF3F3F3),
  );

  static BrainetColors of(BuildContext context) =>
      Theme.of(context).extension<BrainetColors>() ?? sombre;

  @override
  BrainetColors copyWith({
    Color? fond,
    Color? surface,
    Color? surfaceSecondaire,
    Color? bordure,
    Color? texte,
    Color? texteSecondaire,
    Color? actionFond,
    Color? actionTexte,
    Color? jaime,
    Color? erreur,
    Color? danger,
    Color? feuille,
    Color? surfaceTertiaire,
  }) =>
      BrainetColors(
        fond: fond ?? this.fond,
        surface: surface ?? this.surface,
        surfaceSecondaire: surfaceSecondaire ?? this.surfaceSecondaire,
        bordure: bordure ?? this.bordure,
        texte: texte ?? this.texte,
        texteSecondaire: texteSecondaire ?? this.texteSecondaire,
        actionFond: actionFond ?? this.actionFond,
        actionTexte: actionTexte ?? this.actionTexte,
        jaime: jaime ?? this.jaime,
        erreur: erreur ?? this.erreur,
        danger: danger ?? this.danger,
        feuille: feuille ?? this.feuille,
        surfaceTertiaire: surfaceTertiaire ?? this.surfaceTertiaire,
      );

  @override
  BrainetColors lerp(ThemeExtension<BrainetColors>? other, double t) {
    if (other is! BrainetColors) return this;
    Color l(Color a, Color b) => Color.lerp(a, b, t)!;
    return BrainetColors(
      fond: l(fond, other.fond),
      surface: l(surface, other.surface),
      surfaceSecondaire: l(surfaceSecondaire, other.surfaceSecondaire),
      bordure: l(bordure, other.bordure),
      texte: l(texte, other.texte),
      texteSecondaire: l(texteSecondaire, other.texteSecondaire),
      actionFond: l(actionFond, other.actionFond),
      actionTexte: l(actionTexte, other.actionTexte),
      jaime: l(jaime, other.jaime),
      erreur: l(erreur, other.erreur),
      danger: l(danger, other.danger),
      feuille: l(feuille, other.feuille),
      surfaceTertiaire: l(surfaceTertiaire, other.surfaceTertiaire),
    );
  }
}

/// Styles de texte du Figma (« Brainet/Typographie/… »). Police Inter 4
/// variable (opsz 14, comme dans Figma) : la graisse passe par l'axe `wght`.
/// La couleur est appliquée par l'écran (BrainetColors), pas ici.
/// `height: null` = interligne « auto » de Figma (métriques typo d'Inter, 1,21 ;
/// les métriques « win » du fichier ont été alignées sur celles-ci).
/// Couleurs d'état du Combiné (07B), identiques dans les deux thèmes du Figma.
abstract final class BrainetEtat {
  /// Action destructrice (« Retirer »).
  static const danger = Color(0xFFEF4444);
  static const dangerFond = Color(0xFF2A1A1A);
  static const avertissement = Color(0xFFD4A017);
  static const avertissementBord = Color(0xFFA3890A);
  static const avertissementFond = Color(0xFF1A1800);
  /// Bouton de confirmation destructrice des paramètres (08B).
  static const dangerFonce = Color(0xFFB42318);
}

abstract final class BrainetText {
  static const _f = 'Inter';
  /// Interligne « auto » de Figma pour Inter (ascendante + descendante = 1,21).
  static const auto = 1.2099609375;
  static TextStyle _s(double size, int weight, {double? height, double spacing = 0}) => TextStyle(
        fontFamily: _f,
        fontSize: size,
        // Graisse uniquement par l'axe wght : un fontWeight > 400 ajouterait un
        // gras synthétique par-dessus la variation.
        fontWeight: FontWeight.w400,
        fontVariations: [FontVariation.weight(weight.toDouble())],
        height: height ?? auto,
        letterSpacing: spacing,
        leadingDistribution: TextLeadingDistribution.even,
      );

  /// 40 — Semi Bold : accroche de l'accueil (44,8)
  static final titre40 = _s(40, 600, height: 1.12, spacing: -1.4);
  /// 30 — Semi Bold : titres d'écran (34,8)
  static final titre30 = _s(30, 600, height: 1.16, spacing: -0.8);
  /// 16 — Regular : paragraphe de l'accueil (25,6)
  static final texte16 = _s(16, 400, height: 1.6);
  /// 15 — Regular : paragraphes (22,5)
  static final texte15 = _s(15, 400, height: 1.5);
  /// 15 — Semi Bold : boutons, valeurs mises en avant
  static final semi15 = _s(15, 600);
  /// 15 — Regular : champs
  static final regular15 = _s(15, 400);
  /// 13 — Medium : libellés, liens
  static final medium13 = _s(13, 500);
  /// 17/24,7 Semi Bold (titre de panneau).
  static final titre17 = _s(17, 600, height: 24.7 / 17);
  /// 23/33,4, 16/23,2, 14/20,3 Semi Bold (titres du Combiné).
  static final titre23 = _s(23, 600, height: 33.4 / 23);
  static final titre16 = _s(16, 600, height: 1.45);
  static final semi14 = _s(14, 600, height: 1.45);
  /// Profil (08A).
  static final semi16 = _s(16, 600);
  static final compteur18 = _s(18, 600);
  static final legende10 = _s(10, 400);
  static final legende10Actif = _s(10, 600);
  static final initiales24 = _s(24, 500);
  static final titre18 = _s(18, 600, height: 24 / 18);
  static final titre20Serre = _s(20, 600, height: 1.3);
  static final texte14 = _s(14, 400, height: 20 / 14);
  static final bouton14 = _s(14, 600, height: 20 / 14);
  static final nom14Serre = _s(14, 500, height: 18 / 14);
  static final pseudo12Serre = _s(12, 400, height: 16 / 12);
  /// 12/16,8 Semi Bold.
  static final semi12 = _s(12, 600, height: 1.4);
  /// 13 — Regular : aides, métadonnées
  static final regular13 = _s(13, 400);
  /// 13 — Semi Bold : partie mise en avant d'un lien
  static final semi13 = _s(13, 600);
  /// 12 — Medium : étape de progression
  static final medium12 = _s(12, 500);
  /// 12 — Regular : message d'erreur de champ (18)
  static final erreur12 = _s(12, 400, height: 1.5);
  /// 11 — Regular : mentions légales (17,6)
  static final legal11 = _s(11, 400, height: 1.6);
  /// 11 — Semi Bold : puces de suggestion
  static final semi11 = _s(11, 600);

  // ——— Social (Figma 03A et suivantes) ———
  /// 20 — Semi Bold : titre d'état vide / erreur (29)
  static final titre20 = _s(20, 600, height: 1.45);
  /// 16 — Regular : texte introductif d'une publication (24)
  static final intro16 = _s(16, 400, height: 1.5);
  /// 14 — Medium : nom affiché (20)
  static final nom14 = _s(14, 500, height: 20 / 14);
  /// 14 — Regular : éléments de menu, paragraphe centré (20,3)
  static final menu14 = _s(14, 400, height: 1.45);
  /// 12 — Regular : pseudo, date, liens utiles (18)
  static final meta12 = _s(12, 400, height: 1.5);
  static final semi12Auto = _s(12, 600);
  /// Messages (05).
  static final titre24 = _s(24, 600);
  static final titre22 = _s(22, 600);
  static final regular11 = _s(11, 400);
  static final regular11h16 = _s(11, 400, height: 16 / 11);
  static final semi11Auto = _s(11, 600);
  static final regular10 = _s(10, 400);
  static final nomConversation = _s(14, 600, height: 1.45);
  static final apercu12 = _s(12, 400, height: 1.45);
  static final statut10 = _s(10, 400, height: 1.45);
  static final action14 = _s(14, 500);
  static final titre18Panneau = _s(18, 600, height: 1.45);
  static final titre20Vide = _s(20, 600);
  static final texte14Vide = _s(14, 400, height: 1.5);
  static final regular13h189 = _s(13, 400, height: 1.45);
  static final semi14Serre = _s(14, 600, height: 18 / 14);
  static final valeur14 = _s(14, 600);
  static final legende9 = _s(9, 400);
  static final menu15 = _s(15, 400, height: 1.4);
  static final zoom16 = _s(16, 400, height: 22 / 16);
  static final initiales64 = _s(64, 600, height: 70 / 64);
  /// 11 — Regular : date et traduction (18)
  static final info11 = _s(11, 400, height: 18 / 11);
  /// 11 — Regular / Semi Bold : onglets de la barre du bas (15,4)
  static final onglet11 = _s(11, 400, height: 1.4);
  static final onglet11Actif = _s(11, 600, height: 1.4);
  /// 10 — Regular : nom sous un Moment (14)
  static final moment10 = _s(10, 400, height: 1.4);
  /// 10 — Semi Bold : initiales de l'avatar de 24 (14)
  static final initiales10 = _s(10, 600, height: 1.4);
  /// 16 — Regular : « + » du badge d'ajout de Moment
  static final plus16 = _s(16, 400);
  /// Explorer (03B) : 14 et 12 Regular, interligne auto.
  static final regular14 = _s(14, 400);
  static final regular12 = _s(12, 400);
  /// 12 — Regular : sous-titre, compteur de carrousel (16,8)
  static final petit12 = _s(12, 400, height: 1.4);
  /// Combiné (07B) : titre 26/31,2, texte 15/21,8, intitulé 13/18,9 Semi Bold.
  static final titre26 = _s(26, 600, height: 1.2);
  static final texte15h218 = _s(15, 400, height: 1.45);
  static final semi13h189 = _s(13, 600, height: 1.45);
  static final titre20h24 = _s(20, 600, height: 1.2);
  static final citation15 = _s(15, 400, height: 1.5);
}

/// Mesures récurrentes du Figma (cadre iPhone 390 × 844).
abstract final class BrainetSize {
  static const largeurMaquette = 390.0;
  static const hauteurMaquette = 844.0;
  static const margeEcran = 24.0;
  static const barreSysteme = 44.0;
  static const enTete = 56.0;
  static const navigationBas = 86.0;
  static const champ = 52.0;
  static const bouton = 52.0;
  static const rayonChamp = 12.0;
}
