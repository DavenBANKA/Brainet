import 'dart:io' show Platform;

import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

import '../../flavors.dart';

/// Utilitaires WebView pour le wrapper Brainet.
class WebViewUtils {
  WebViewUtils._();

  /// JS exécuté après chargement : masque bannières cookies / consentement
  /// génériques. Brainet n'a pas (encore) de banner mais on protège l'avenir.
  static const String _cookiePopupScript = '''
    (function() {
      const selectors = [
        '[class*="cookie" i]',
        '[id*="cookie" i]',
        '[class*="consent" i]',
        '[id*="consent" i]',
        '[class*="gdpr" i]',
        '[class*="rgpd" i]',
        '.cookie-banner',
        '#cookie-banner'
      ];
      selectors.forEach(function(sel) {
        try {
          document.querySelectorAll(sel).forEach(function(el) {
            if (!el || !el.textContent) return;
            const t = el.textContent.toLowerCase();
            if (t.includes('cookie') || t.includes('consent') ||
                t.includes('rgpd') || t.includes('gdpr')) {
              el.style.setProperty('display', 'none', 'important');
            }
          });
        } catch(e) {}
      });
    })();
  ''';

  /// CSS injecté tôt — empêche le flash de bannière.
  static const String _earlyCSS = '''
    [class*="cookie-banner" i],
    [id*="cookie-banner" i],
    .cookie-consent,
    #cookie-consent {
      display: none !important;
      visibility: hidden !important;
    }
  ''';

  static Future<void> injectEarlyCSS(WebViewController controller) async {
    try {
      await controller.runJavaScript('''
        (function() {
          const style = document.createElement('style');
          style.id = 'brainet-early-css';
          style.textContent = `$_earlyCSS`;
          if (document.head) {
            document.head.appendChild(style);
          } else {
            document.addEventListener('DOMContentLoaded', function() {
              document.head.appendChild(style);
            });
          }
        })();
      ''');
    } catch (_) {}
  }

  static Future<void> hideCookiePopup(WebViewController controller) async {
    try {
      await injectEarlyCSS(controller);
      await controller.runJavaScript(_cookiePopupScript);
      await Future.delayed(const Duration(milliseconds: 500));
      await controller.runJavaScript(_cookiePopupScript);
    } catch (_) {}
  }

  /// Indique si l'URL appartient à un domaine interne Brainet.
  static bool isInternalUrl(String url) {
    final uri = Uri.tryParse(url);
    if (uri == null) return false;
    final host = uri.host.toLowerCase();
    return F.internalHosts.any((h) => host == h || host.endsWith('.$h'));
  }

  /// Fichiers téléchargeables — interceptés et téléchargés natif.
  static bool isDownloadableFile(String url) {
    const exts = ['.pdf', '.xlsx', '.xls', '.doc', '.docx', '.zip', '.csv'];
    return exts.any((e) => url.toLowerCase().split('?').first.endsWith(e));
  }

  /// Configuration WebView optimale.
  /// JS injecté tôt : intercepte `window.open` pour les flux d'authentification
  /// (Google / Firebase Auth). Sans ça, WKWebView délègue les popups à Safari
  /// → l'utilisateur sort de l'app pendant le login.
  ///
  /// Stratégie : on redéfinit `window.open` pour qu'il navigue la fenêtre
  /// courante vers l'URL d'auth (équivalent d'un `signInWithRedirect`).
  /// Firebase détectera la redirection au retour via `getRedirectResult()`.
  static const String _authPopupShim = '''
    (function() {
      if (window.__brainetOpenPatched) return;
      window.__brainetOpenPatched = true;

      var nativeOpen = window.open ? window.open.bind(window) : null;

      // URLs reconnues comme "flux d'auth" → doivent rester dans la WebView.
      function isAuthUrl(url) {
        if (!url || typeof url !== 'string') return false;
        return (
          url.indexOf('accounts.google.com') !== -1 ||
          url.indexOf('oauth2.googleapis.com') !== -1 ||
          url.indexOf('apis.google.com') !== -1 ||
          url.indexOf('/__/auth/handler') !== -1 ||
          url.indexOf('/__/auth/iframe') !== -1 ||
          url.indexOf('firebaseapp.com') !== -1 ||
          url.indexOf('identitytoolkit.googleapis.com') !== -1 ||
          url.indexOf('securetoken.google.com') !== -1
        );
      }

      window.open = function(url, target, features) {
        try {
          if (isAuthUrl(url)) {
            // Auth Google / Firebase → on navigue dans la fenêtre principale
            // au lieu d'ouvrir un popup (que WKWebView enverrait à Safari).
            window.location.href = url;
            // On renvoie un faux Window qui se signale comme fermé immédiatement
            // → Firebase tombera en erreur popup-blocked et son code de fallback
            //   doit appeler signInWithRedirect (à implementer côté web).
            return {
              closed: true,
              close: function() {},
              focus: function() {},
              postMessage: function() {}
            };
          }
        } catch (e) {}
        if (nativeOpen) {
          try { return nativeOpen(url, target, features); } catch (e) {}
        }
        return null;
      };
    })();
  ''';

  /// JS injecté dès `onPageStarted` pour appliquer le shim avant que Firebase
  /// SDK ne charge.
  static Future<void> injectAuthPopupShim(WebViewController controller) async {
    try {
      await controller.runJavaScript(_authPopupShim);
    } catch (_) {}
  }

  static Future<void> configureWebView(
    WebViewController controller, {
    required String appVersion,
  }) async {
    debugPrint('⚙️ [WebView] Configuring WebView');

    await controller.setJavaScriptMode(JavaScriptMode.unrestricted);
    await controller.enableZoom(false);

    // Plateforme runtime — utilisée par le web pour masquer Google Sign-In sur iOS
    // (exigence Apple Guideline 4.8 — Sign in with Apple requis sinon).
    final os = Platform.isIOS ? 'ios' : (Platform.isAndroid ? 'android' : 'other');

    // User-Agent custom : identifie l'app native (utile backend + détection iOS web).
    // Le suffixe BrainetApp-ios/android est la source de vérité côté frontend car
    // c'est synchrone sur 1er render (le marqueur JS arrive après loadRequest).
    final ua =
        'Mozilla/5.0 (Linux; Android 10; fr-FR) AppleWebKit/537.36 '
        '(KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 '
        'BrainetApp/$appVersion BrainetApp-$os/$appVersion';
    await controller.setUserAgent(ua);

    await controller.runJavaScript('''
      if (navigator.language !== 'fr-FR') {
        Object.defineProperty(navigator, 'language', {
          get: function() { return 'fr-FR'; }
        });
        Object.defineProperty(navigator, 'languages', {
          get: function() { return ['fr-FR', 'fr', 'en-US', 'en']; }
        });
      }
      // Marqueur pour que la PWA puisse détecter qu'elle tourne dans l'app native.
      window.__BRAINET_NATIVE__ = {
        platform: 'flutter',
        os: '$os',
        version: '$appVersion'
      };
    ''');

    debugPrint('   UA : $ua');
  }
}
