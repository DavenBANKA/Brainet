import 'package:flutter/foundation.dart';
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

/// Documents légaux : affichés dans l'app (onglet intégré), sans quitter Yann.
Future<void> ouvrirDocument(String chemin) =>
    launchUrl(Uri.parse('$siteYann$chemin'), mode: LaunchMode.inAppBrowserView);

/// Client OAuth « Web » du projet Firebase (public) : sert à obtenir l'idToken
/// Google du sélecteur de compte natif d'Android.
const _clientGoogleServeur = String.fromEnvironment(
  'GOOGLE_SERVER_CLIENT_ID',
  defaultValue: '660766549988-g4mco8qnessagidaq98kpc8i86d4k0f4.apps.googleusercontent.com',
);
bool _googlePret = false;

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

/// Connexion / inscription Google (Firebase), comme sur le web.
Future<bool> connexionGoogle(BuildContext context) async {
  final s = SessionScope.of(context);
  if (!await configureFirebase()) {
    throw const ApiException('La connexion Google n’est pas encore disponible sur cette version. Utilisez votre e-mail.');
  }
  final UserCredential credential;
  if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
    // Sélecteur de compte Google natif (feuille du système), sans navigateur.
    if (!_googlePret) {
      await GoogleSignIn.instance.initialize(serverClientId: _clientGoogleServeur);
      _googlePret = true;
    }
    final GoogleSignInAccount compte;
    try {
      compte = await GoogleSignIn.instance.authenticate();
    } on GoogleSignInException catch (e) {
      if (e.code == GoogleSignInExceptionCode.canceled) return false;
      throw ApiException('Connexion Google impossible (${e.code.name}). Réessayez ou utilisez votre e-mail.');
    }
    final jeton = compte.authentication.idToken;
    if (jeton == null) return false;
    credential = await FirebaseAuth.instance.signInWithCredential(GoogleAuthProvider.credential(idToken: jeton));
  } else {
    credential = await FirebaseAuth.instance.signInWithProvider(GoogleAuthProvider());
  }
  final idToken = await credential.user?.getIdToken();
  if (idToken == null) return false;
  final names = (credential.user?.displayName ?? '').trim().split(RegExp(r'\s+'));
  final r = await s.api.post('/api/auth/firebase', {
    'idToken': idToken,
    if (names.first.isNotEmpty) 'firstName': names.first,
    if (names.length > 1) 'lastName': names.skip(1).join(' '),
  });
  await s.accept(r['token'], Map<String, dynamic>.from(r['student']), 'student', google: true);
  await s.refreshUser();
  return true;
}
