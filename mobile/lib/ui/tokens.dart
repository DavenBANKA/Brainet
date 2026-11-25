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

  /// Couleurs des médias (lecteur Reels, visionneuse) : identiques dans les deux thèmes.
  static const mediaBlanc = Color(0xFFFFFFFF);
  static const mediaNoir = Color(0xFF000000);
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
    );
  }
}

/// Styles de texte du Figma (« Brainet/Typographie/… »). Police Inter.
/// La couleur est appliquée par l'écran (BrainetColors), pas ici.
abstract final class BrainetText {
  static const _f = 'Inter';

  /// 30 — Semi Bold / 5 : titres d'écran (auth, introductions)
  static const titre30 = TextStyle(fontFamily: _f, fontSize: 30, fontWeight: FontWeight.w600, height: 1.16, letterSpacing: -0.8);
  /// 15 — Semi Bold / 2 : boutons, noms
  static const semi15 = TextStyle(fontFamily: _f, fontSize: 15, fontWeight: FontWeight.w600, height: 1.0);
  /// 15 — Regular / 6 : paragraphes (interligne 1,5)
  static const texte15 = TextStyle(fontFamily: _f, fontSize: 15, fontWeight: FontWeight.w400, height: 1.5);
  /// 15 — Regular / 8 : champs, lignes
  static const regular15 = TextStyle(fontFamily: _f, fontSize: 15, fontWeight: FontWeight.w400, height: 1.0);
  /// 13 — Medium / 7 : libellés de champ
  static const medium13 = TextStyle(fontFamily: _f, fontSize: 13, fontWeight: FontWeight.w500, height: 1.0);
  /// 13 — Regular / 9 : métadonnées, aides
  static const regular13 = TextStyle(fontFamily: _f, fontSize: 13, fontWeight: FontWeight.w400, height: 1.0);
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
