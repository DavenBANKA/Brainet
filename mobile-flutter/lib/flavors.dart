enum Flavor {
  dev,
  prod,
}

class F {
  static late final Flavor appFlavor;

  static String get name => appFlavor.name;

  static String get title {
    switch (appFlavor) {
      case Flavor.dev:
        return 'Brainet Dev';
      case Flavor.prod:
        return 'Brainet';
    }
  }

  /// URL chargée dans la WebView.
  static String get baseUrl {
    switch (appFlavor) {
      case Flavor.dev:
        return 'https://www.lebrainet.com';
      case Flavor.prod:
        return 'https://www.lebrainet.com';
    }
  }

  /// Hôtes considérés comme "internes" : les liens restent dans la WebView.
  /// Le matching dans `webview_utils.dart` est : `host == h || host.endsWith('.$h')`.
  ///
  /// On inclut aussi les domaines utilisés par le flux d'authentification
  /// (Firebase Auth + Google OAuth) pour éviter que la WebView ne délègue
  /// la connexion à Safari (ce qui faisait quitter l'app).
  static List<String> get internalHosts => const [
        'lebrainet.com',
        'about-brainet.vercel.app',
        'livekit.conseiluxlanguage.org',
        // Firebase Auth
        'firebaseapp.com',
        'brainet-de5f7.firebaseapp.com',
        'web.app',
        'identitytoolkit.googleapis.com',
        'securetoken.googleapis.com',
        'securetoken.google.com',
        // Google OAuth / Sign-In
        'accounts.google.com',
        'accounts.youtube.com',
        'oauth2.googleapis.com',
        'apis.google.com',
        'ssl.gstatic.com',
        'www.gstatic.com',
        'play.google.com',
      ];

  /// Bundle id natif (iOS) / applicationId (Android) — utile pour les logs / deeplinks.
  static String get bundleId {
    switch (appFlavor) {
      case Flavor.dev:
        return 'com.brainet.app.dev';
      case Flavor.prod:
        return 'com.lebrainet.app';
    }
  }
}
