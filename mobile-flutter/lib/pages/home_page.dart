import 'dart:async';
import 'dart:io';

import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:package_info_plus/package_info_plus.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';
import 'package:webview_flutter_wkwebview/webview_flutter_wkwebview.dart';

import '../core/constants/app_colors.dart';
import '../core/utils/utils.dart';
import '../core/widgets/common_widgets.dart';
import '../flavors.dart';

class HomePage extends StatefulWidget {
  const HomePage({super.key});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> with WidgetsBindingObserver {
  late final WebViewController _controller;
  bool _isInitialLoading = true;
  bool _hasError = false;
  bool _isConnected = true;
  bool _canGoBack = false;
  StreamSubscription<List<ConnectivityResult>>? _connectivitySub;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _controller = _buildController();
    _bootstrap();
  }

  Future<void> _bootstrap() async {
    await _initializeWebView();
    await _initializeConnectivity();
  }

  WebViewController _buildController() {
    // Paramètres de création spécifiques à la plateforme : on active le support
    // multi-fenêtres pour que `window.open` (utilisé par Firebase Auth /
    // Google Sign-In) ne soit pas délégué à Safari sur iOS.
    late final PlatformWebViewControllerCreationParams params;
    if (WebViewPlatform.instance is WebKitWebViewPlatform) {
      params = WebKitWebViewControllerCreationParams(
        allowsInlineMediaPlayback: true,
        mediaTypesRequiringUserAction: const <PlaybackMediaTypes>{},
        limitsNavigationsToAppBoundDomains: false,
      );
    } else if (WebViewPlatform.instance is AndroidWebViewPlatform) {
      params = AndroidWebViewControllerCreationParams();
    } else {
      params = const PlatformWebViewControllerCreationParams();
    }

    final controller = WebViewController.fromPlatformCreationParams(params)
      ..setBackgroundColor(AppColors.brandBackground)
      ..setNavigationDelegate(
        NavigationDelegate(
          onPageStarted: (url) {
            // Shim anti-popup (auth Google/Firebase) injecté au plus tôt.
            WebViewUtils.injectAuthPopupShim(_controller);
            WebViewUtils.injectEarlyCSS(_controller);
            if (mounted) setState(() => _hasError = false);
            _updateNavigationState();
          },
          onPageFinished: (url) {
            WebViewUtils.hideCookiePopup(_controller);
            if (_isInitialLoading && mounted) {
              setState(() => _isInitialLoading = false);
            }
            _updateNavigationState();
          },
          onWebResourceError: (error) {
            if (error.isForMainFrame ?? false) {
              if (mounted) {
                setState(() {
                  _isInitialLoading = false;
                  _hasError = true;
                });
              }
            }
          },
          onNavigationRequest: (request) async {
            debugPrint('🔄 [WebView] Navigation: ${request.url} '
                '(mainFrame=${request.isMainFrame})');

            // Sous-frames (iframes Firebase Auth, recaptcha, etc.) :
            // toujours autorisés pour ne pas casser le flux d'auth.
            if (!request.isMainFrame) {
              return NavigationDecision.navigate;
            }

            // Schémas spéciaux → ouverts en natif.
            final uri = Uri.tryParse(request.url);
            if (uri != null) {
              final scheme = uri.scheme.toLowerCase();
              if (scheme == 'mailto' ||
                  scheme == 'tel' ||
                  scheme == 'sms' ||
                  scheme == 'whatsapp' ||
                  scheme == 'intent') {
                await _openExternal(uri);
                return NavigationDecision.prevent;
              }
            }

            // Téléchargement direct (PDF, etc.) → navigateur natif.
            if (WebViewUtils.isDownloadableFile(request.url)) {
              await _openExternal(Uri.parse(request.url));
              return NavigationDecision.prevent;
            }

            // Domaine interne Brainet → reste dans la WebView.
            if (WebViewUtils.isInternalUrl(request.url)) {
              return NavigationDecision.navigate;
            }

            // Domaine externe → navigateur natif (exigence Apple guideline 4.2).
            await _openExternal(Uri.parse(request.url));
            return NavigationDecision.prevent;
          },
        ),
      );

    // Android : active explicitement le support de `window.open` (sinon
    // délégué à Chrome Custom Tabs / navigateur externe pour Google Sign-In).
    if (controller.platform is AndroidWebViewController) {
      try {
        (controller.platform as AndroidWebViewController)
            .setMediaPlaybackRequiresUserGesture(false);
      } catch (_) {}
    }

    return controller;
  }

  Future<void> _initializeWebView() async {
    final info = await PackageInfo.fromPlatform();
    final appVersion = '${info.version}+${info.buildNumber}';

    await WebViewUtils.configureWebView(_controller, appVersion: appVersion);

    debugPrint('🚀 [WebView] Loading: ${F.baseUrl}');
    await _controller.loadRequest(Uri.parse(F.baseUrl));

    // iOS : active le swipe-back natif (geste depuis le bord gauche).
    if (Platform.isIOS && _controller.platform is WebKitWebViewController) {
      try {
        await (_controller.platform as WebKitWebViewController)
            .setAllowsBackForwardNavigationGestures(true);
      } catch (e) {
        debugPrint('⚠️ [WebView] Cannot enable swipe-back: $e');
      }
    }
  }

  Future<void> _openExternal(Uri uri) async {
    try {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    } catch (e) {
      debugPrint('⚠️ [WebView] Failed to launch external: $e');
    }
  }

  Future<void> _updateNavigationState() async {
    final canGoBack = await _controller.canGoBack();
    if (mounted && canGoBack != _canGoBack) {
      setState(() => _canGoBack = canGoBack);
    }
  }

  Future<void> _goBack() async {
    if (await _controller.canGoBack()) {
      await _controller.goBack();
      _updateNavigationState();
    }
  }

  Future<void> _initializeConnectivity() async {
    final connected = await ConnectivityUtils.checkConnectivity();
    if (mounted) setState(() => _isConnected = connected);

    _connectivitySub = ConnectivityUtils.listenToConnectivity((c) {
      if (!mounted) return;
      setState(() => _isConnected = c);
      if (c && _hasError) _reload();
    });
  }

  void _reload() {
    setState(() => _hasError = false);
    _controller.reload();
  }

  Future<bool> _showExitConfirmationDialog() async {
    final primary = AppColors.primary;
    final result = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => Dialog(
        backgroundColor: AppColors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 64,
                height: 64,
                decoration: BoxDecoration(
                  color: primary.withValues(alpha: 0.1),
                  shape: BoxShape.circle,
                ),
                child: Icon(Icons.exit_to_app_rounded,
                    size: 32, color: primary),
              ),
              const SizedBox(height: 20),
              Text('Quitter Brainet ?',
                  style: TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.bold,
                      color: AppColors.grey800)),
              const SizedBox(height: 12),
              Text(
                'Êtes-vous sûr de vouloir quitter l\'application ?',
                style: TextStyle(fontSize: 14, color: AppColors.grey600),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 24),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () => Navigator.of(ctx).pop(false),
                      style: OutlinedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        side: BorderSide(color: primary),
                        shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(8)),
                      ),
                      child: Text('Annuler',
                          style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
                              color: primary)),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: ElevatedButton(
                      onPressed: () => Navigator.of(ctx).pop(true),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: primary,
                        foregroundColor: AppColors.white,
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        elevation: 0,
                        shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(8)),
                      ),
                      child: const Text('Quitter',
                          style: TextStyle(
                              fontSize: 16, fontWeight: FontWeight.w600)),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
    return result ?? false;
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _connectivitySub?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (!_isConnected) {
      return ErrorStateWidget(
        title: 'Pas de connexion internet',
        message: 'Veuillez vérifier votre connexion réseau et réessayer.',
        onRetry: _initializeConnectivity,
        icon: Icons.wifi_off_rounded,
      );
    }

    if (_hasError) {
      return ErrorStateWidget(
        title: 'Erreur de chargement',
        message: 'Une erreur s\'est produite lors du chargement de Brainet.',
        onRetry: _reload,
        icon: Icons.error_outline_rounded,
      );
    }

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) async {
        if (didPop) return;
        if (_canGoBack) {
          await _goBack();
        } else {
          final shouldExit = await _showExitConfirmationDialog();
          if (shouldExit && mounted) {
            if (Platform.isAndroid) {
              SystemNavigator.pop();
            }
            // iOS : ne pas appeler exit(0) — Apple rejette. L'utilisateur
            // fermera via le geste home. On laisse simplement le dialog se
            // fermer (l'app reste ouverte).
          }
        }
      },
      child: Scaffold(
        backgroundColor: AppColors.brandBackground,
        // ⚠️ Pas d'AppBar : full screen natif demandé.
        // SafeArea conserve le respect de la notch / dynamic island.
        body: SafeArea(
          top: true,
          bottom: true,
          child: Stack(
            children: [
              WebViewWidget(controller: _controller),
              if (_isInitialLoading)
                Container(
                  color: AppColors.brandBackground,
                  child: Center(
                    child:
                        CircularProgressIndicator(color: AppColors.primary),
                  ),
                ),
              // Bouton retour flottant : visible uniquement quand la WebView
              // a un historique navigable (sinon inutile).
              if (_canGoBack && !_isInitialLoading)
                Positioned(
                  top: 8,
                  left: 8,
                  child: Material(
                    color: Colors.transparent,
                    child: InkWell(
                      onTap: _goBack,
                      customBorder: const CircleBorder(),
                      child: Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(
                          color: AppColors.white.withValues(alpha: 0.92),
                          shape: BoxShape.circle,
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.12),
                              blurRadius: 8,
                              offset: const Offset(0, 2),
                            ),
                          ],
                        ),
                        child: Icon(
                          Icons.arrow_back_ios_new_rounded,
                          size: 20,
                          color: AppColors.primary,
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
