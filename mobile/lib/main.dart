import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/foundation.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'core/api.dart';
import 'core/url_strategy.dart'
    if (dart.library.js_interop) 'core/url_strategy_web.dart';
import 'core/boite_envoi.dart';
import 'core/ntn.dart';
import 'core/session.dart';
import 'ui/envoi_publication.dart';
import 'ui/theme.dart';
import 'ui/widgets.dart';
import 'features/auth.dart';
import 'features/home.dart';
import 'features/feed.dart';
import 'features/profile.dart';
import 'features/settings.dart';
import 'features/notification_target.dart';
import 'core/push.dart';
import 'features/appels/appels.dart';
import 'features/fil/accueil_invite.dart';
import 'core/notifications_tel.dart';
import 'core/liens.dart';
import 'core/raccourcis.dart';
import 'core/systeme.dart';
import 'core/traduction.dart';
import 'features/appels/lives.dart' show LiveSpectateur;
import 'features/creation/creer.dart';
import 'features/fil/detail.dart' show DetailPublication;
import 'features/profil/profil_screen.dart' show ProfilScreen;
import 'features/messages/messages_en_direct.dart';
import 'features/profil/activite.dart';
import 'ui/startup_screen.dart';

/// Message reçu application fermée ou en arrière-plan : un appel sonne en plein écran.
@pragma('vm:entry-point')
Future<void> pushEnFond(RemoteMessage m) async {
  final d = m.data;
  if (d['type'] == 'call' && m.notification == null) {
    await NotificationsTelephone.appelEntrant(
      id: '${d['resource_id'] ?? ''}',
      nom: '${d['title'] ?? ''}',
      video: d['kind'] == 'video',
      destinataire: '${d['recipient_id'] ?? ''}',
    );
  }
}

void main() {
  final binding = WidgetsFlutterBinding.ensureInitialized();
  if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
    FirebaseMessaging.onBackgroundMessage(pushEnFond);
  }
  configureUrlStrategy();
  // Android keeps its branded launch screen until the first Flutter frame.
  // Release that frame only after session restoration, avoiding a second splash.
  final holdLaunchScreen =
      !kIsWeb && defaultTargetPlatform == TargetPlatform.android;
  if (holdLaunchScreen) binding.deferFirstFrame();
  unawaited(Traduction.instance.charger());
  runApp(
    YannApp(
      session: Session(YannApi()),
      onInitialized: holdLaunchScreen ? binding.allowFirstFrame : null,
    ),
  );
}

class YannApp extends StatefulWidget {
  final Session session;
  final VoidCallback? onInitialized;
  const YannApp({super.key, required this.session, this.onInitialized});
  @override
  State<YannApp> createState() => _YannAppState();
}

class _YannAppState extends State<YannApp> with WidgetsBindingObserver {
  final navigator = GlobalKey<NavigatorState>();
  bool signedIn = false;
  final messenger = GlobalKey<ScaffoldMessengerState>();
  /// Lien Yann ouvert depuis WhatsApp, un SMS… : l'écran correspondant dans l'app.
  void ouvrirLien(Uri u) {
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      final nav = navigator.currentState;
      final s = widget.session;
      if (nav == null || s.user == null) return;
      final seg = u.pathSegments.where((e) => e.isNotEmpty).toList();
      if (seg.length < 2) return;
      final id = Uri.decodeComponent(seg[1]);
      Widget? ecran;
      switch (seg.first) {
        case 'publication':
          ecran = Scaffold(body: DetailPublication(id: id));
        case 'live' || 'lives':
          if (id != 'studio') ecran = LiveSpectateur(liveId: id);
        case 'u' || 'profil':
          var membre = id;
          if (!RegExp(r'^[0-9a-f-]{36}$').hasMatch(id)) {
            try {
              final r = await s.api.get('/api/students/by-username/${Uri.encodeComponent(id)}');
              if (r is Map) membre = '${r['uid'] ?? r['id'] ?? id}';
            } catch (_) {}
          }
          ecran = Scaffold(body: ProfilScreen(membreId: membre));
      }
      if (ecran != null) nav.push(MaterialPageRoute<void>(builder: (_) => ecran!));
    });
  }

  /// Raccourci de l'icône : ouvre l'écran demandé une fois connecté.
  void ouvrirRaccourci(String type) {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final nav = navigator.currentState;
      if (nav == null || widget.session.user == null) return;
      final Widget ecran = switch (type) {
        'messages' => const Scaffold(body: MessagesEnDirect()),
        'activite' => const ActiviteScreen(),
        'moment' => const CreerScreen(format: 'moment'),
        _ => const CreerScreen(),
      };
      nav.push(MaterialPageRoute<void>(fullscreenDialog: type == 'publication' || type == 'moment', builder: (_) => ecran));
    });
  }

  /// Notification locale touchée (message, activité, appel et ses boutons).
  void toucheLocale(String? payload, String? action) {
    Map<String, dynamic> d;
    try {
      d = Map<String, dynamic>.from(jsonDecode(payload ?? '') as Map);
    } catch (_) {
      return;
    }
    if (d['type'] == 'call') {
      if (action == 'refuser') {
        if (CentreAppels.refuserCourant != null) {
          CentreAppels.refuserCourant!();
        } else {
          widget.session.api.post('/api/rtc/calls/${d['resource_id']}/decline', {}).catchError((_) => null);
        }
        return;
      }
      if (CentreAppels.enAppel) {
        if (action == 'repondre') CentreAppels.repondreCourant?.call();
        return;
      }
    }
    openPush(PushMessage(d, ''), repondre: action == 'repondre', locale: true);
  }

  void openPush(PushMessage message, {bool repondre = false, bool locale = false}) {
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      final context = navigator.currentState?.overlay?.context;
      if (!mounted ||
          context == null ||
          !(locale ? widget.session.user != null && ['', widget.session.id].contains('${message.data['recipient_id'] ?? ''}') : widget.session.notifications.accepts(message))) {
        return;
      }
      try {
        if (message.data['type'] == 'call') {
          // Appel touché depuis la notification : on rouvre l'écran s'il sonne encore.
          final r = await widget.session.api.get('/api/rtc/calls/${message.data['resource_id']}');
          final appel = Map<String, dynamic>.from((r as Map)['call'] as Map);
          if (context.mounted && !CentreAppels.enAppel) {
            await Navigator.of(context).push(MaterialPageRoute<void>(fullscreenDialog: true, builder: (_) => AppelScreen(session: widget.session, entrant: appel, repondre: repondre)));
          }
          return;
        }
        final opened = await openNotificationTarget(context, message.data);
        if (!opened && context.mounted) {
          await openScreen(context, const NotificationsScreen());
        }
      } catch (e) {
        if (context.mounted) showError(context, e);
      }
    });
    WidgetsBinding.instance.ensureVisualUpdate();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    final s = widget.session;
    if (state == AppLifecycleState.resumed) {
      unawaited(NotificationsTelephone.toutEffacer());
      unawaited(Systeme.actualiserPastille(widget.session));
    }
    if (state == AppLifecycleState.resumed && s.user != null) {
      unawaited(Ntn.instance.entretien(s.api, s.identity));
      unawaited(BoiteEnvoi.instance.vider(s.api));
      s.notifications.restore(
        s.id,
        enabled: s.user?['settings']?['notifications']?['enabled'] != false,
      );
    }
  }

  void sessionChanged() {
    final next = widget.session.user != null;
    if (!signedIn && next) {
      // Connexion depuis le fil invité : on referme l'écran de connexion empilé.
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) navigator.currentState?.popUntil((route) => route.isFirst);
      });
    }
    if (signedIn && !next) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) navigator.currentState?.popUntil((route) => route.isFirst);
      });
    }
    signedIn = next;
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    CentreAppels.installer(widget.session, navigator);
    widget.session.notifications.onOpen = openPush;
    NotificationsTelephone.onTouche = toucheLocale;
    widget.session.notifications.onMessage = (message) {
      // Appels : l'écran d'appel s'ouvre par le temps réel et fait sonner le téléphone.
      if (message.data['type'] == 'call') return;
      final b = int.tryParse('${message.data['badge'] ?? ''}');
      if (b != null) unawaited(Systeme.pastille(b));
      if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
        unawaited(NotificationsTelephone.afficher(
          titre: message.title,
          texte: message.body,
          type: '${message.data['type'] ?? ''}',
          payload: jsonEncode(message.data),
          pastille: int.tryParse('${message.data['badge'] ?? ''}'),
        ));
        return;
      }
      // iPhone : la bannière système s'affiche déjà (présentation au premier plan).
      if (!kIsWeb && defaultTargetPlatform == TargetPlatform.iOS) return;
      messenger.currentState?.showSnackBar(
        SnackBar(
          content: Text(message.title),
          action: SnackBarAction(
            label: 'Voir',
            onPressed: () => openPush(message),
          ),
        ),
      );
    };
    widget.session.addListener(sessionChanged);
    unawaited(NotificationsTelephone.toutEffacer());
    unawaited(Raccourcis.installer());
    unawaited(LiensEntrants.installer());
    initialize();
  }

  Future<void> initialize() async {
    try {
      await widget.session.initialize();
      // Application lancée depuis une notification locale (appel plein écran, bouton Répondre…).
      final l = await NotificationsTelephone.lancement();
      if (l != null) toucheLocale(l.payload, l.actionId);
      Raccourcis.brancher(ouvrirRaccourci);
      unawaited(Systeme.actualiserPastille(widget.session));
      LiensEntrants.brancher(ouvrirLien);
    } finally {
      // Also release the native screen when initialization produces an error,
      // so the user can see the retry action instead of an endless splash.
      widget.onInitialized?.call();
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    widget.session.notifications.onOpen = null;
    widget.session.notifications.onMessage = null;
    NotificationsTelephone.onTouche = null;
    Raccourcis.brancher(null);
    LiensEntrants.brancher(null);
    widget.session.removeListener(sessionChanged);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => SessionScope(
    session: widget.session,
    child: AnimatedBuilder(
      animation: widget.session,
      builder: (context, _) => MaterialApp(
        title: 'Yann',
        navigatorKey: navigator,
        scaffoldMessengerKey: messenger,
        onGenerateRoute: (settings) {
          final uri = Uri.tryParse(settings.name ?? '/');
          final segments = uri?.pathSegments ?? [];
          if (uri?.path == '/notifications') {
            return MaterialPageRoute(
              settings: settings,
              builder: (_) =>
                  const _SharedDestination(kind: 'notifications', id: ''),
            );
          }
          if (segments.length == 2 &&
              ['post', 'profile'].contains(segments.first)) {
            return MaterialPageRoute(
              settings: settings,
              builder: (_) =>
                  _SharedDestination(kind: segments.first, id: segments[1]),
            );
          }
          if (uri?.path == '/reset-password') {
            return MaterialPageRoute(
              builder: (_) => Theme(data: yannTheme(Brightness.dark), child: NouveauMotDePasseScreen(token: uri!.queryParameters['token'])),
              settings: settings,
            );
          }
          if (uri?.path == '/verify-email' || uri?.path == '/verify-email/result') {
            return MaterialPageRoute(
              builder: (_) => Theme(data: yannTheme(Brightness.dark), child: ResultatEmailScreen(token: uri!.queryParameters['token'])),
              settings: settings,
            );
          }
          if (uri?.path == '/invite' || uri?.path == '/register') {
            final ref = uri!.queryParameters['ref'] ?? uri.queryParameters['parrain'];
            if (ref != null && ref.trim().isNotEmpty) {
              InvitationEnAttente.code = ref.trim().toUpperCase();
              InvitationEnAttente.depuisLien = true;
            }
            return MaterialPageRoute(builder: (_) => const InscriptionScreen(), settings: settings);
          }
          return null;
        },
        debugShowCheckedModeBanner: false,
        theme: yannTheme(Brightness.light),
        darkTheme: yannTheme(Brightness.dark),
        // Le parcours d'authentification n'existe qu'en sombre dans le Figma.
        themeMode: widget.session.user == null || widget.session.needsOnboarding
            ? ThemeMode.dark
            : widget.session.themeMode,
        builder: (context, child) => TraducteurRendu(
          child: BandeauEnvoi(child: ColoredBox(
            color: Theme.of(context).scaffoldBackgroundColor,
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 600),
                child: child,
              ),
            ),
          )),
        ),
        home: widget.session.loading
            ? const StartupScreen()
            : widget.session.startupError != null
            ? Scaffold(
                body: EmptyState(
                  title: 'Connexion indisponible',
                  message: widget.session.startupError!,
                  action: 'Réessayer',
                  onAction: widget.session.initialize,
                ),
              )
            : widget.session.user == null
            ? (widget.session.invite ? const AccueilInvite() : const BienvenueScreen())
            : widget.session.needsOnboarding
            ? const ParcoursAccueil()
            : const HomeScreen(),
      ),
    ),
  );
}

class _SharedDestination extends StatefulWidget {
  final String kind, id;
  const _SharedDestination({required this.kind, required this.id});
  @override
  State<_SharedDestination> createState() => _SharedDestinationState();
}

class _SharedDestinationState extends State<_SharedDestination> {
  Future<dynamic>? post;
  @override
  Widget build(BuildContext context) {
    final session = SessionScope.of(context);
    if (session.loading) {
      return const StartupScreen();
    }
    if (session.user == null) return const BienvenueScreen();
    if (session.needsOnboarding) return const ParcoursAccueil();
    if (widget.kind == 'notifications') return const NotificationsScreen();
    if (widget.kind == 'profile') return ProfileScreen(userId: widget.id);
    post ??= session.api.get('/api/social/posts/${widget.id}');
    return Scaffold(
      body: AsyncPanel(
        future: post!,
        retry: () => setState(
          () => post = session.api.get('/api/social/posts/${widget.id}'),
        ),
        builder: (data) => PostScreen(post: Map<String, dynamic>.from(data)),
      ),
    );
  }
}
