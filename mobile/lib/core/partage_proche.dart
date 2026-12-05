/// Partage entre téléphones proches, sans Internet (Wi-Fi Direct / Bluetooth via Nearby).
///
/// Protocole « ntn-proche/1 » (messages JSON, ≤ 30 Ko chacun) :
///   1. `bonjour` : chacun envoie le résumé IBLT de ses posts signés ;
///   2. chacun soustrait le résumé reçu du sien : ce que l'autre n'a pas sort tout seul ;
///   3. `noyau` : le post et sa signature Ed25519 du serveur ; le receveur vérifie avant d'accepter ;
///   4. `fichier` : un média (variante légère) envoyé en fichier ; le receveur vérifie son
///      SHA-256, déjà inscrit dans son adresse R2 (adressage par contenu), avant de l'utiliser.
/// Rien de ce qu'un téléphone reçoit n'est cru sur parole : signature ou empreinte, sinon rejet.
library;

import 'dart:convert';
import 'dart:typed_data';

import 'package:crypto/crypto.dart' as hachage;

import 'ntn.dart';
import 'ntn_algos.dart';

/// Ce dont le protocole a besoin du canal radio (Nearby en vrai, mémoire en test).
abstract class TransportProche {
  Future<void> envoyer(String pair, Uint8List octets);
  /// Envoie un fichier local ; renvoie l'identifiant de la charge (pour l'annoncer).
  Future<int?> envoyerFichier(String pair, String chemin);
}

/// Accès au cache d'images (DefaultCacheManager en vrai).
abstract class CacheMedias {
  Future<String?> chemin(String url);
  Future<void> ranger(String url, Uint8List octets);
}

class BilanPartage {
  int noyauxEnvoyes = 0, noyauxRecus = 0, noyauxRejetes = 0, fichiersEnvoyes = 0, fichiersRecus = 0, fichiersRejetes = 0;
}

class PartageProche {
  PartageProche(this.transport, this.cache, {Ntn? ntn, this.maxParEchange = 40}) : ntn = ntn ?? Ntn.instance;

  final TransportProche transport;
  final CacheMedias cache;
  final Ntn ntn;
  final int maxParEchange;
  final BilanPartage bilan = BilanPartage();
  final Map<int, String> _fichiersAttendus = {}; // id de charge → URL annoncée

  static const protocole = 'ntn-proche/1';

  Future<void> _envoyerJson(String pair, Map<String, dynamic> m) => transport.envoyer(pair, Uint8List.fromList(utf8.encode(jsonEncode({'p': protocole, ...m}))));

  /// À la connexion : présentation par le résumé IBLT.
  Future<void> bonjour(String pair) => _envoyerJson(pair, {'t': 'bonjour', 'iblt': ntn.resumeSignes().enBase64()});

  /// Message reçu d'un pair.
  Future<void> recevoir(String pair, Uint8List octets) async {
    Map<String, dynamic> m;
    try {
      m = jsonDecode(utf8.decode(octets)) as Map<String, dynamic>;
    } catch (_) {
      return;
    }
    if (m['p'] != protocole) return;
    switch (m['t']) {
      case 'bonjour':
        await _repondreBonjour(pair, '${m['iblt']}');
      case 'noyau':
        final ok = m['noyau'] is Map && await ntn.integrerRecu(Map<String, dynamic>.from(m['noyau'] as Map), m['auteur'] is Map ? Map<String, dynamic>.from(m['auteur'] as Map) : null);
        ok ? bilan.noyauxRecus++ : bilan.noyauxRejetes++;
      case 'fichier':
        final id = (m['id'] as num?)?.toInt();
        if (id != null && m['url'] is String) _fichiersAttendus[id] = m['url'] as String;
    }
  }

  Future<void> _repondreBonjour(String pair, String ibltDistant) async {
    final Iblt distant;
    try {
      distant = Iblt.depuisBase64(ibltDistant);
    } catch (_) {
      return;
    }
    final mien = ntn.resumeSignes(capacite: 60);
    if (mien.m != distant.m) return; // versions de protocole différentes
    final d = mien.moins(distant).decoder();
    // « plus » : ce que j'ai et que l'autre n'a pas (ou en version plus ancienne).
    for (final (id, _) in d.plus.take(maxParEchange)) {
      final paquet = ntn.paquet(id);
      if (paquet == null) continue;
      await _envoyerJson(pair, {'t': 'noyau', ...paquet});
      bilan.noyauxEnvoyes++;
      for (final url in ntn.mediasATransmettre(id)) {
        final chemin = await cache.chemin(url);
        if (chemin == null) continue;
        final charge = await transport.envoyerFichier(pair, chemin);
        if (charge == null) continue;
        await _envoyerJson(pair, {'t': 'fichier', 'id': charge, 'url': url});
        bilan.fichiersEnvoyes++;
      }
    }
  }

  /// Fichier entièrement reçu : accepté seulement si son SHA-256 correspond à son adresse.
  Future<bool> fichierRecu(int idCharge, Uint8List octets) async {
    final url = _fichiersAttendus.remove(idCharge);
    if (url == null) return false;
    if (!empreinteConforme(url, octets)) {
      bilan.fichiersRejetes++;
      return false;
    }
    await cache.ranger(url, octets);
    bilan.fichiersRecus++;
    return true;
  }

  /// Les médias de Yann sont rangés sous …/<sha256>.<ext> : l'adresse prouve le contenu.
  static bool empreinteConforme(String url, List<int> octets) {
    final m = RegExp(r'/([0-9a-f]{64})\.[a-z0-9]+(?:[?#].*)?$').firstMatch(url);
    return m != null && hachage.sha256.convert(octets).toString() == m.group(1);
  }
}
