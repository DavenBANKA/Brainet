import 'package:flutter/material.dart';

import 'tokens.dart';

/// Thème Material construit uniquement à partir des jetons du Figma (tokens.dart).
ThemeData brainetTheme(Brightness brightness) {
  final c = brightness == Brightness.dark ? BrainetColors.sombre : BrainetColors.clair;
  OutlineInputBorder border(Color color) => OutlineInputBorder(
        borderRadius: BorderRadius.circular(BrainetSize.rayonChamp),
        borderSide: BorderSide(color: color),
      );
  return ThemeData(
    brightness: brightness,
    useMaterial3: true,
    fontFamily: 'Inter',
    scaffoldBackgroundColor: c.fond,
    extensions: [c],
    colorScheme: ColorScheme(
      brightness: brightness,
      primary: c.actionFond,
      onPrimary: c.actionTexte,
      secondary: c.texteSecondaire,
      onSecondary: c.fond,
      error: c.erreur,
      onError: c.fond,
      surface: c.fond,
      onSurface: c.texte,
      outline: c.bordure,
    ),
    splashFactory: NoSplash.splashFactory,
    highlightColor: Colors.transparent,
    appBarTheme: AppBarTheme(
      backgroundColor: c.fond,
      foregroundColor: c.texte,
      surfaceTintColor: Colors.transparent,
      elevation: 0,
      centerTitle: false,
      titleTextStyle: BrainetText.semi15.copyWith(fontSize: 16, color: c.texte),
    ),
    dividerTheme: DividerThemeData(color: c.bordure, thickness: 1, space: 1),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: c.surface,
      hintStyle: BrainetText.regular15.copyWith(color: c.texteSecondaire),
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
      border: border(c.bordure),
      enabledBorder: border(c.bordure),
      focusedBorder: border(c.texte),
      errorBorder: border(c.erreur),
      focusedErrorBorder: border(c.erreur),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: c.actionFond,
        foregroundColor: c.actionTexte,
        minimumSize: const Size(double.infinity, BrainetSize.bouton),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(BrainetSize.rayonChamp)),
        textStyle: BrainetText.semi15,
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: c.texte,
        minimumSize: const Size(double.infinity, BrainetSize.bouton),
        side: BorderSide(color: c.bordure),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(BrainetSize.rayonChamp)),
        textStyle: BrainetText.semi15,
      ),
    ),
    textButtonTheme: TextButtonThemeData(style: TextButton.styleFrom(foregroundColor: c.texte)),
    bottomSheetTheme: BottomSheetThemeData(
      backgroundColor: c.fond,
      showDragHandle: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
    ),
  );
}
