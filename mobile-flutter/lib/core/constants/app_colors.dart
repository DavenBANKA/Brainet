import 'package:flutter/material.dart';

import '../../flavors.dart';

class AppColors {
  /// Couleur de marque Brainet — issue de `frontend/src/theme.css`
  /// (`--accent-primary: #002B67`).
  static Color get primary {
    switch (F.appFlavor) {
      case Flavor.dev:
        return const Color(0xFF0c3366); // bleu encre dev
      case Flavor.prod:
        return const Color(0xFF002B67); // bleu Brainet
    }
  }

  /// Couleur de fond du manifest PWA (`theme_color`).
  static const Color brandBackground = Color(0xFFF5F8FF);

  // Grayscale
  static const Color white = Color(0xFFFFFFFF);
  static const Color black = Color(0xFF000000);
  static final Color grey50 = Colors.grey[50]!;
  static final Color grey100 = Colors.grey[100]!;
  static final Color grey200 = Colors.grey[200]!;
  static final Color grey300 = Colors.grey[300]!;
  static final Color grey400 = Colors.grey[400]!;
  static final Color grey600 = Colors.grey[600]!;
  static final Color grey800 = Colors.grey[800]!;

  static final Color error = Colors.red[400]!;
  static final Color success = Colors.green[500]!;
  static const Color warning = Color(0xFFFFA726);
}
