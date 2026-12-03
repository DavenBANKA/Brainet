import 'dart:io' show Platform;

import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';

Future<bool> configureFirebase() async {
  if (Firebase.apps.isNotEmpty) return true;
  // Tests : pas de Firebase natif (l'initialisation attendrait sans fin).
  if (!kIsWeb && Platform.environment.containsKey('FLUTTER_TEST')) return false;
  const key = String.fromEnvironment('FIREBASE_API_KEY');
  if (key.isEmpty) {
    // Android : configuration native (android/app/google-services.json).
    if (kIsWeb || defaultTargetPlatform != TargetPlatform.android) return false;
    try {
      await Firebase.initializeApp();
      return true;
    } catch (_) {
      return false;
    }
  }
  await Firebase.initializeApp(
    options: const FirebaseOptions(
      apiKey: key,
      appId: String.fromEnvironment('FIREBASE_APP_ID'),
      messagingSenderId: String.fromEnvironment('FIREBASE_SENDER_ID'),
      projectId: String.fromEnvironment('FIREBASE_PROJECT_ID'),
      authDomain: String.fromEnvironment('FIREBASE_AUTH_DOMAIN'),
    ),
  );
  return true;
}
