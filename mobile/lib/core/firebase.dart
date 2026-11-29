import 'package:firebase_core/firebase_core.dart';

Future<bool> configureFirebase() async {
  if (Firebase.apps.isNotEmpty) return true;
  const key = String.fromEnvironment('FIREBASE_API_KEY');
  if (key.isEmpty) return false;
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
