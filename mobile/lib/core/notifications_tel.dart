// Notifications du téléphone (Android) : canaux « Messages », « Appels » et
// « Activité » avec pastille sur l'icône, affichage quand l'app est ouverte, et
// effacement des notifications (et de la pastille) quand on ouvre Yann.
import 'dart:convert';
import 'dart:typed_data';
import 'dart:ui' show DartPluginRegistrant;

import 'package:flutter/foundation.dart';

import 'api.dart';
import 'session.dart' show SecureTokenStore;
import 'package:flutter/widgets.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

class NotificationsTelephone {
  NotificationsTelephone._();
  static final _plugin = FlutterLocalNotificationsPlugin();
  static bool _pret = false;
  /// Appui sur une notification ou sur l'un de ses boutons (« repondre », « refuser »).
  static void Function(String? payload, String? action)? onTouche;
  static NotificationResponse? _lancement;

  static const canaux = [
    AndroidNotificationChannel('yann_messages', 'Messages', description: 'Messages privés et de groupe', importance: Importance.high),
    AndroidNotificationChannel('yann_appels', 'Appels', description: 'Appels audio et vidéo entrants', importance: Importance.max),
    AndroidNotificationChannel('yann_appel_entrant', 'Appels entrants', description: 'Sonnerie des appels audio et vidéo', importance: Importance.max,
        sound: UriAndroidNotificationSound('content://settings/system/ringtone'), audioAttributesUsage: AudioAttributesUsage.notificationRingtone),
    AndroidNotificationChannel('yann_activite', 'Activité', description: 'J’aime, commentaires, abonnés, mentions, lives', importance: Importance.high),
  ];

  static bool get _android => !kIsWeb && defaultTargetPlatform == TargetPlatform.android;

  static Future<void> initialiser() async {
    if (_pret || !_android) return;
    try {
      await _plugin.initialize(
        settings: const InitializationSettings(android: AndroidInitializationSettings('ic_stat_yann')),
        onDidReceiveNotificationResponse: (r) => onTouche?.call(r.payload, r.actionId),
        onDidReceiveBackgroundNotificationResponse: actionNotificationEnFond,
      );
      final l = await _plugin.getNotificationAppLaunchDetails();
      if (l?.didNotificationLaunchApp == true) _lancement = l!.notificationResponse;
      final a = _plugin.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();
      for (final c in canaux) {
        await a?.createNotificationChannel(c);
      }
      _pret = true;
    } catch (_) {}
  }

  static String canalPour(String? type) => switch (type) {
        'direct_message' || 'message' || 'group_message' || 'community_message' => 'yann_messages',
        'call' => 'yann_appels',
        _ => 'yann_activite',
      };

  /// Affiche une notification quand Yann est au premier plan (le système ne le fait pas).
  /// Notification qui a lancé l'application (lue une seule fois).
  static Future<NotificationResponse?> lancement() async {
    await initialiser();
    final r = _lancement;
    _lancement = null;
    return r;
  }

  static int _idAppel(String id) => 700000 + id.hashCode.abs() % 99999;

  /// Appel entrant : plein écran (écran verrouillé), sonnerie en boucle, « Répondre » / « Refuser ».
  static Future<void> appelEntrant({required String id, required String nom, bool video = false, String destinataire = '', String avatar = ''}) async {
    await initialiser();
    if (!_pret) return;
    await _plugin.show(
      id: _idAppel(id),
      title: nom.isEmpty ? 'Appel entrant' : nom,
      body: video ? 'Appel vidéo entrant' : 'Appel vocal entrant',
      payload: jsonEncode({'type': 'call', 'resource_id': id, 'recipient_id': destinataire}),
      notificationDetails: NotificationDetails(
        android: AndroidNotificationDetails(
          'yann_appel_entrant',
          'Appels entrants',
          channelDescription: 'Sonnerie des appels audio et vidéo',
          importance: Importance.max,
          priority: Priority.max,
          category: AndroidNotificationCategory.call,
          fullScreenIntent: true,
          ongoing: true,
          autoCancel: false,
          timeoutAfter: 45000,
          visibility: NotificationVisibility.public,
          icon: 'ic_stat_yann',
          color: const Color(0xFF000000),
          sound: const UriAndroidNotificationSound('content://settings/system/ringtone'),
          audioAttributesUsage: AudioAttributesUsage.notificationRingtone,
          // FLAG_INSISTENT : la sonnerie se répète jusqu'à la réponse.
          additionalFlags: Int32List.fromList(<int>[4]),
          actions: const [
            AndroidNotificationAction('refuser', 'Refuser', cancelNotification: true),
            AndroidNotificationAction('repondre', 'Répondre', showsUserInterface: true, cancelNotification: true),
          ],
        ),
      ),
    );
  }

  static Future<void> finAppel(String id) async {
    if (!_android) return;
    await initialiser();
    if (_pret) await _plugin.cancel(id: _idAppel(id));
  }

  static Future<void> afficher({required String titre, required String texte, String? type, String? payload, int? pastille}) async {
    await initialiser();
    if (!_pret) return;
    final canal = canaux.firstWhere((c) => c.id == canalPour(type));
    await _plugin.show(
      id: DateTime.now().millisecondsSinceEpoch ~/ 1000 % 100000,
      title: titre,
      body: texte,
      payload: payload,
      notificationDetails: NotificationDetails(
        android: AndroidNotificationDetails(canal.id, canal.name,
            channelDescription: canal.description, importance: canal.importance, priority: Priority.high, icon: 'ic_stat_yann', color: const Color(0xFF000000), number: pastille),
      ),
    );
  }

  /// Efface les notifications affichées : la pastille de l'icône disparaît aussi.
  static Future<void> toutEffacer() async {
    if (!_android) return;
    await initialiser();
    if (_pret) await _plugin.cancelAll();
  }
}


/// Bouton d'une notification touché application fermée (isolat d'arrière-plan) :
/// « Refuser » un appel prévient l'appelant tout de suite.
@pragma('vm:entry-point')
Future<void> actionNotificationEnFond(NotificationResponse r) async {
  if (r.actionId != 'refuser') return;
  try {
    DartPluginRegistrant.ensureInitialized();
    final d = jsonDecode(r.payload ?? '{}') as Map;
    if (d['type'] != 'call') return;
    final api = YannApi()..token = await const SecureTokenStore().read();
    if (api.token == null) return;
    await api.post('/api/rtc/calls/${d['resource_id']}/decline', {});
  } catch (_) {}
}
