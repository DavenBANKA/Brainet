// Logique partagée du parcours d'authentification : validation, liens
// légaux, connexion Google (même route que le web : POST /api/auth/firebase).
import 'dart:convert';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/widgets.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/api.dart';
import '../../core/firebase.dart';
import '../../core/session.dart';

final _email = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$');
bool emailValide(String v) => _email.hasMatch(v.trim());

/// Critères du Figma (« Votre mot de passe doit contenir : »).
class CriteresMotDePasse {
  CriteresMotDePasse(String v)
      : longueur = v.length >= 8,
        majuscule = RegExp('[A-ZÀ-Ý]').hasMatch(v),
        minuscule = RegExp('[a-zà-ÿ]').hasMatch(v),
        chiffre = RegExp(r'\d').hasMatch(v),
        tropLong = utf8.encode(v).length > 72;
  final bool longueur, majuscule, minuscule, chiffre, tropLong;
  bool get ok => longueur && majuscule && minuscule && chiffre && !tropLong;
}

/// Pseudo : 3 à 30 caractères, lettres, chiffres, points et tirets bas.
bool pseudoValide(String v) => RegExp(r'^[a-z0-9._]{3,30}$').hasMatch(v);

/// Site public (documents légaux, liens de vérification).
const siteYann = String.fromEnvironment('YANN_SITE_URL', defaultValue: 'https://yann.horyzonshq.tech');

Future<void> ouvrirDocument(String chemin) =>
    launchUrl(Uri.parse('$siteYann$chemin'), mode: LaunchMode.externalApplication);

/// Code d'invitation reçu par lien (`/invite?ref=…`), gardé jusqu'à l'étape Parrainage.
class InvitationEnAttente {
  static String? code;
  /// Code venu d'un lien (et non saisi à l'inscription).
  static bool depuisLien = false;
  /// Profil saisi à l'étape 1 (envoyé avec le pseudo : PUT /onboarding).
  static Map<String, dynamic> profil = {};
}

/// Message lisible d'une erreur d'API.
String messageErreur(Object e) => e is ApiException ? e.message : 'Une erreur est survenue. Réessayez.';

/// Client OAuth « Web » du projet Firebase (jeton accepté par Firebase).
const _clientWebGoogle = '660766549988-g4mco8qnessagidaq98kpc8i86d4k0f4.apps.googleusercontent.com';
bool _googleInitialise = false;

/// Sélecteur de compte Google natif d'Android (sans passer par une page web).
/// La page web firebaseapp.com échouait sur certains téléphones (« missing initial state »).
/// Renvoie null si l'utilisateur annule.
Future<UserCredential?> _connexionGoogleFirebase() async {
  try {
    final g = GoogleSignIn.instance;
    if (!_googleInitialise) {
      await g.initialize(serverClientId: _clientWebGoogle);
      _googleInitialise = true;
    }
    final compte = await g.authenticate(scopeHint: const ['email', 'profile']);
    final idToken = compte.authentication.idToken;
    if (idToken == null) throw const ApiException('Connexion Google impossible. Réessayez.');
    return await FirebaseAuth.instance.signInWithCredential(GoogleAuthProvider.credential(idToken: idToken));
  } on GoogleSignInException catch (e) {
    if (e.code == GoogleSignInExceptionCode.canceled || e.code == GoogleSignInExceptionCode.interrupted) return null;
    // Sélecteur natif indisponible : repli sur la page Google de Firebase.
    return FirebaseAuth.instance.signInWithProvider(GoogleAuthProvider());
  }
}

/// Connexion / inscription Google (Firebase), comme sur le web.
Future<bool> connexionGoogle(BuildContext context) async {
  final s = SessionScope.of(context);
  if (!await configureFirebase()) {
    throw const ApiException('La connexion Google n’est pas encore disponible sur cette version. Utilisez votre e-mail.');
  }
  final credential = await _connexionGoogleFirebase();
  if (credential == null) return false;
  final idToken = await credential.user?.getIdToken();
  if (idToken == null) return false;
  final names = (credential.user?.displayName ?? '').trim().split(RegExp(r'\s+'));
  final r = await s.api.post('/api/auth/firebase', {
    'idToken': idToken,
    if (names.first.isNotEmpty) 'firstName': names.first,
    if (names.length > 1) 'lastName': names.skip(1).join(' '),
  });
  await s.accept(r['token'], Map<String, dynamic>.from(r['student']), 'student', google: true, notifier: false);
  try {
    await s.refreshUser();
  } catch (_) {
    s.prevenir();
  }
  return true;
}
