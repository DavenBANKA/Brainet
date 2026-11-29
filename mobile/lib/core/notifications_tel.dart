// Notifications du téléphone (Android) : canaux « Messages », « Appels » et
// « Activité » avec pastille sur l'icône, affichage quand l'app est ouverte, et
// effacement des notifications (et de la pastille) quand on ouvre Yann.
import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

class NotificationsTelephone {
  NotificationsTelephone._();
  static final _plugin = FlutterLocalNotificationsPlugin();
  static bool _pret = false;
  static void Function(String? payload)? onTouche;

  static const canaux = [
    AndroidNotificationChannel('yann_messages', 'Messages', description: 'Messages privés et de groupe', importance: Importance.high),
    AndroidNotificationChannel('yann_appels', 'Appels', description: 'Appels audio et vidéo entrants', importance: Importance.max),
    AndroidNotificationChannel('yann_activite', 'Activité', description: 'J’aime, commentaires, abonnés, mentions, lives', importance: Importance.high),
  ];

  static bool get _android => !kIsWeb && defaultTargetPlatform == TargetPlatform.android;

  static Future<void> initialiser() async {
    if (_pret || !_android) return;
    try {
      await _plugin.initialize(
        settings: const InitializationSettings(android: AndroidInitializationSettings('ic_stat_yann')),
        onDidReceiveNotificationResponse: (r) => onTouche?.call(r.payload),
      );
      final a = _plugin.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();
      for (final c in canaux) {
        await a?.createNotificationChannel(c);
      }
      _pret = true;
    } catch (_) {}
  }

  static String canalPour(String? type) => switch (type) {
        'direct_message' || 'message' || 'group_message' => 'yann_messages',
        'call' => 'yann_appels',
        _ => 'yann_activite',
      };

  /// Affiche une notification quand Yann est au premier plan (le système ne le fait pas).
  static Future<void> afficher({required String titre, required String texte, String? type, String? payload}) async {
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
            channelDescription: canal.description, importance: canal.importance, priority: Priority.high, icon: 'ic_stat_yann', color: const Color(0xFF000000)),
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
