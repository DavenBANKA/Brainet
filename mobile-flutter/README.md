# Brainet Mobile (Flutter WebView wrapper)

App native iOS / Android qui embarque la PWA Brainet (`https://www.lebrainet.com`) dans une WebView full-screen.

Inspirée du wrapper `tikerama_pdv`, avec quelques détails de `tikerama_lives`.

## Stack
- Flutter **3.35.4** (via **FVM** — `.fvmrc` versionné)
- `webview_flutter` 4.x
- `connectivity_plus`, `url_launcher`, `shared_preferences`, `permission_handler`, `package_info_plus`, `google_fonts`
- Flavors `dev` / `prod` via `flutter_flavorizr`
- Splash natif via `flutter_native_splash`
- Icônes via `icons_launcher`

## Commandes

```bash
# Setup
fvm use 3.35.4
fvm flutter pub get

# Génération flavors / icônes / splash (à exécuter une fois)
fvm dart run flutter_flavorizr
fvm dart run icons_launcher:create
fvm dart run flutter_native_splash:create

# Run
fvm flutter run --flavor prod --dart-define=FLAVOR=prod -t lib/main.dart
fvm flutter run --flavor dev  --dart-define=FLAVOR=dev  -t lib/main.dart

# Build
fvm flutter build ipa       --flavor prod --dart-define=FLAVOR=prod
fvm flutter build appbundle --flavor prod --dart-define=FLAVOR=prod
```

## Structure

```
lib/
├── main.dart              # entry + portrait + edge-to-edge
├── app.dart               # MaterialApp + welcome/home routing
├── flavors.dart           # F.baseUrl, F.internalHosts, F.bundleId
├── core/
│   ├── constants/         # app_colors, app_text_styles
│   ├── utils/             # webview, connectivity, download
│   └── widgets/           # ErrorStateWidget, PrimaryButton
└── pages/
    ├── welcome_page.dart  # onboarding 1 écran (shared_prefs)
    └── home_page.dart     # WebView fullscreen + PopScope + reload
```

## Comportement WebView

- URL chargée : `https://www.lebrainet.com`
- **Full screen** (pas d'AppBar, `SafeArea` uniquement pour la notch)
- Liens **internes** (`lebrainet.com`, `*.lebrainet.com`, `about-brainet.vercel.app`) → restent dans la WebView
- Liens **externes** → ouverts dans le navigateur natif (`url_launcher`) — exigence Apple guideline 4.2
- Schémas `mailto:`, `tel:`, `sms:` → ouverts en natif
- Fichiers `.pdf`, `.xlsx`, etc. → navigateur natif
- Bouton retour Android / swipe iOS → navigation WebView, sinon dialog de sortie
- User-Agent custom : `…BrainetApp/<version>` (permet au backend de détecter l'app native)
- Marqueur JS : `window.__BRAINET_NATIVE__ = { platform: 'flutter', version: '...' }`

## Conformité App Store (à finaliser avant soumission)

Voir checklist détaillée dans la conversation. Points critiques :
1. **Guideline 4.2** — ajouter au moins une feature native (push, partage, biometric)
2. **Guideline 3.1.1** — bloquer les achats digitaux dans la WebView si pas d'IAP
3. **Sign in with Apple** obligatoire si login Google/Facebook
4. Compte de test fourni dans App Store Connect
5. Privacy nutrition labels remplis
