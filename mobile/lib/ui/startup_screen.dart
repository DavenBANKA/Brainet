import 'package:flutter/material.dart';

/// Matches the native Android launch screen and the Figma launch composition.
/// Uses the original white logo supplied by the app owner, without recoloring.
class StartupScreen extends StatelessWidget {
  const StartupScreen({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: Colors.black,
    body: Center(
      child: Image.asset(
        'assets/Logo abstrait blanc sur fond transparent.png',
        width: 116,
        height: 116,
        fit: BoxFit.contain,
        semanticLabel: 'Brainet',
      ),
    ),
  );
}
