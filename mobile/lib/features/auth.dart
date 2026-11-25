// Parcours d'authentification (Figma 02) : écrans dans `auth/`.
// Ce fichier garde les validateurs communs utilisés par d'autres écrans.
import 'dart:convert';

import 'package:flutter/material.dart';

import 'auth/auth_common.dart';

export 'auth/auth_common.dart' show InvitationEnAttente;
export 'auth/auth_entree.dart';
export 'auth/auth_onboarding.dart';
export 'auth/auth_recuperation.dart';
export 'auth/auth_verification.dart';

String? requiredValue(String? v) => v == null || v.trim().isEmpty ? 'Ce champ est requis.' : null;
String? emailValidator(String? v) => emailValide(v ?? '') ? null : 'Adresse e-mail invalide.';
String? passwordValidator(String? v) => (v?.length ?? 0) < 8
    ? 'Au moins 8 caractères.'
    : utf8.encode(v!).length > 72
        ? 'Mot de passe trop long (72 octets maximum).'
        : null;

/// Documents légaux (ouvre la page publique).
class LegalScreen extends StatelessWidget {
  const LegalScreen({super.key});
  @override
  Widget build(BuildContext context) {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ouvrirDocument('/terms');
      if (context.mounted) Navigator.maybePop(context);
    });
    return const SizedBox.shrink();
  }
}
