/// Messagerie hors ligne : une boîte d'envoi CRDT, branchée sur la messagerie existante.
///
/// * Chaque message reçoit sur le téléphone un identifiant unique (`clientId`) et un
///   horodatage d'horloge logique hybride (HLC) : l'ordre reste correct même si l'heure
///   du téléphone est fausse ou si plusieurs messages partent hors ligne.
/// * L'ensemble des messages est un G-Set (ensemble croissant) : fusionner la liste du
///   serveur et la boîte d'envoi ne crée jamais de doublon ni de perte, dans n'importe
///   quel ordre et autant de fois qu'on veut (union idempotente, commutative).
/// * Le serveur reconnaît `clientId` : un renvoi après coupure rend le message déjà reçu.
library;

import 'dart:async';
import 'dart:convert';
import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'api.dart';

/// Horloge logique hybride (Kulkarni et al., 2014) : « millisecondes.compteur.nœud », triable.
class Hlc {
  Hlc(this.noeud);
  final String noeud;
  int _ms = 0, _compteur = 0;

  String maintenant([DateTime? physique]) {
    final p = (physique ?? DateTime.now()).millisecondsSinceEpoch;
    if (p > _ms) {
      _ms = p;
      _compteur = 0;
    } else {
      _compteur++;
    }
    return '${_ms.toString().padLeft(15, '0')}.${_compteur.toString().padLeft(5, '0')}.$noeud';
  }

  /// Réception d'un horodatage distant : l'horloge ne recule jamais.
  void recevoir(String distant) {
    final ms = int.tryParse(distant.split('.').first) ?? 0;
    if (ms > _ms) {
      _ms = ms;
      _compteur = 0;
    }
  }
}

class MessageHorsLigne {
  MessageHorsLigne({required this.clientId, required this.conversationId, required this.senderId, required this.senderType, required this.contenu, required this.type, required this.hlc, this.tentatives = 0});
  final String clientId, conversationId, senderId, senderType, contenu, type, hlc;
  int tentatives;

  Map<String, dynamic> enJson() => {'c': clientId, 'v': conversationId, 's': senderId, 'r': senderType, 'x': contenu, 't': type, 'h': hlc, 'n': tentatives};

  static MessageHorsLigne depuisJson(Map j) => MessageHorsLigne(
        clientId: '${j['c']}',
        conversationId: '${j['v']}',
        senderId: '${j['s']}',
        senderType: '${j['r']}',
        contenu: '${j['x']}',
        type: '${j['t']}',
        hlc: '${j['h']}',
        tentatives: (j['n'] as num?)?.toInt() ?? 0,
      );

  /// Bulle provisoire affichée tant que le serveur n'a pas confirmé.
  Map<String, dynamic> enBulle() => {
        'id': 'local-$clientId',
        'client_id': clientId,
        'sender_id': senderId,
        'content': contenu,
        'media_type': type,
        'created_at': DateTime.fromMillisecondsSinceEpoch(int.tryParse(hlc.split('.').first) ?? 0, isUtc: true).toIso8601String(),
        '_etat': 'envoi',
      };
}

class BoiteEnvoi {
  BoiteEnvoi._();
  static final BoiteEnvoi instance = BoiteEnvoi._();

  final List<MessageHorsLigne> _file = [];
  final ValueNotifier<int> enAttente = ValueNotifier(0);
  Hlc? _hlc;
  bool _charge = false, _envoiEnCours = false;
  final _alea = math.Random.secure();

  String _nouvelId() => List.generate(16, (_) => _alea.nextInt(256).toRadixString(16).padLeft(2, '0')).join();

  Future<void> charger() async {
    if (_charge) return;
    _charge = true;
    try {
      final p = await SharedPreferences.getInstance();
      final noeud = p.getString('ntn.noeud') ?? _nouvelId().substring(0, 8);
      await p.setString('ntn.noeud', noeud);
      _hlc = Hlc(noeud);
      for (final j in jsonDecode(p.getString('ntn.boite_envoi') ?? '[]') as List) {
        _file.add(MessageHorsLigne.depuisJson(j as Map));
      }
    } catch (_) {
      _hlc ??= Hlc('local');
    }
    enAttente.value = _file.length;
  }

  Future<void> _sauver() async {
    enAttente.value = _file.length;
    try {
      final p = await SharedPreferences.getInstance();
      await p.setString('ntn.boite_envoi', jsonEncode([for (final m in _file) m.enJson()]));
    } catch (_) {}
  }

  /// Prépare un message (identifiant + HLC) sans l'envoyer.
  Future<MessageHorsLigne> preparer({required String conversationId, required String senderId, required String senderType, required String contenu, String type = 'text'}) async {
    await charger();
    return MessageHorsLigne(clientId: 'tel-${_nouvelId()}', conversationId: conversationId, senderId: senderId, senderType: senderType, contenu: contenu, type: type, hlc: _hlc!.maintenant());
  }

  static bool _horsLigne(Object e) => e is ApiException && (e.status == 0 || e.status >= 500 || e.status == 408 || e.status == 429);

  /// Envoie ; hors ligne, garde le message pour plus tard et renvoie null (pas une erreur).
  /// Une vraie erreur (refus du serveur, membre bloqué…) est relancée telle quelle.
  Future<dynamic> envoyer(YannApi api, MessageHorsLigne m) async {
    try {
      final r = await _poster(api, m);
      _file.removeWhere((x) => x.clientId == m.clientId);
      await _sauver();
      return r;
    } catch (e) {
      if (!_horsLigne(e)) rethrow;
      if (!_file.any((x) => x.clientId == m.clientId)) _file.add(m);
      m.tentatives++;
      await _sauver();
      return null;
    }
  }

  Future<dynamic> _poster(YannApi api, MessageHorsLigne m) => api.post('/api/messages/messages', {
        'conversationId': m.conversationId,
        'senderId': m.senderId,
        'senderType': m.senderType,
        'content': m.contenu,
        'mediaType': m.type,
        'clientId': m.clientId,
      });

  /// Renvoie tout ce qui attend (retour du réseau, retour dans l'app). Idempotent côté serveur.
  Future<int> vider(YannApi api) async {
    await charger();
    if (_envoiEnCours || _file.isEmpty) return 0;
    _envoiEnCours = true;
    var envoyes = 0;
    try {
      for (final m in [..._file]..sort((a, b) => a.hlc.compareTo(b.hlc))) {
        try {
          await _poster(api, m);
          _file.remove(m);
          envoyes++;
        } catch (e) {
          if (_horsLigne(e)) break; // toujours hors ligne : on réessaiera
          _file.remove(m); // refus définitif : ne pas réessayer sans fin
        }
      }
      await _sauver();
    } finally {
      _envoiEnCours = false;
    }
    return envoyes;
  }

  List<MessageHorsLigne> pour(String conversationId) => [for (final m in _file) if (m.conversationId == conversationId) m];

  /// Union G-Set : messages du serveur + bulles locales non encore confirmées (sans doublon).
  static List<Map<String, dynamic>> fusionner(List<Map<String, dynamic>> serveur, List<MessageHorsLigne> locaux) {
    final confirmes = {for (final m in serveur) if (m['client_id'] != null) '${m['client_id']}'};
    return [
      ...serveur,
      for (final l in locaux)
        if (!confirmes.contains(l.clientId)) l.enBulle(),
    ];
  }

  @visibleForTesting
  void reinitialiserPourTests() {
    _file.clear();
    _charge = true;
    _hlc = Hlc('test');
    enAttente.value = 0;
  }
}
