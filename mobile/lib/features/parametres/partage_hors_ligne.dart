import 'dart:async';
import 'dart:io';
import 'dart:math' as math;
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:flutter_cache_manager/flutter_cache_manager.dart';
import 'package:nearby_connections/nearby_connections.dart';
import 'package:path_provider/path_provider.dart';
import 'package:permission_handler/permission_handler.dart';

import '../../core/ntn_algos.dart';
import '../../core/partage_proche.dart';
import '../../ui/tokens.dart';

/// « Partager sans Internet » : les téléphones proches échangent les posts qu'ils ont déjà,
/// en Wi-Fi Direct / Bluetooth, sans forfait. Tout est vérifié (signature du serveur pour
/// les posts, empreinte SHA-256 pour les images) avant d'être accepté.
class PartageHorsLigneScreen extends StatefulWidget {
  const PartageHorsLigneScreen({super.key});
  @override
  State<PartageHorsLigneScreen> createState() => _PartageHorsLigneScreenState();
}

class _TransportNearby implements TransportProche {
  @override
  Future<void> envoyer(String pair, Uint8List octets) => Nearby().sendBytesPayload(pair, octets);
  @override
  Future<int?> envoyerFichier(String pair, String chemin) async {
    try {
      return await Nearby().sendFilePayload(pair, chemin);
    } catch (_) {
      return null;
    }
  }
}

class _CacheImages implements CacheMedias {
  @override
  Future<String?> chemin(String url) async => (await DefaultCacheManager().getFileFromCache(url))?.file.path;
  @override
  Future<void> ranger(String url, Uint8List octets) async {
    final ext = RegExp(r'\.([a-z0-9]+)(?:[?#].*)?$').firstMatch(url)?.group(1) ?? 'webp';
    await DefaultCacheManager().putFile(url, octets, fileExtension: ext);
  }
}

class _PartageHorsLigneScreenState extends State<PartageHorsLigneScreen> {
  static const _service = 'com.yann.app.ntn';
  // Pseudonyme de session : jamais le nom ni l'identifiant du compte.
  final _nom = 'yann-${List.generate(6, (_) => math.Random.secure().nextInt(16).toRadixString(16)).join()}';
  late final _moteur = PartageProche(_TransportNearby(), _CacheImages());
  final Map<String, String> _trouves = {}; // endpointId → pseudonyme
  final Set<String> _connectes = {}, _demandes = {};
  final Map<int, String> _fichiers = {}; // charge → uri reçue
  bool _actif = false;
  String? _erreur;
  Timer? _rafraichir;

  Future<bool> _autorisations() async {
    final r = await [
      Permission.locationWhenInUse,
      Permission.bluetoothScan,
      Permission.bluetoothAdvertise,
      Permission.bluetoothConnect,
      Permission.nearbyWifiDevices,
    ].request();
    // Selon la version d'Android, certaines n'existent pas (« restricted ») : seules les refusées bloquent.
    return !r.values.any((s) => s.isPermanentlyDenied || s.isDenied);
  }

  Future<void> _demarrer() async {
    setState(() => _erreur = null);
    if (!await _autorisations()) {
      setState(() => _erreur = 'Autorisez la localisation, le Bluetooth et les appareils à proximité pour partager sans Internet.');
      return;
    }
    try {
      await Nearby().startAdvertising(
        _nom,
        Strategy.P2P_CLUSTER,
        serviceId: _service,
        onConnectionInitiated: _initiee,
        onConnectionResult: _resultat,
        onDisconnected: _deconnecte,
      );
      await Nearby().startDiscovery(
        _nom,
        Strategy.P2P_CLUSTER,
        serviceId: _service,
        onEndpointFound: (id, nom, _) {
          _trouves[id] = nom;
          _connecterVoisins();
        },
        onEndpointLost: (id) => setState(() => _trouves.remove(id)),
      );
      _rafraichir = Timer.periodic(const Duration(seconds: 1), (_) => mounted ? setState(() {}) : null);
      setState(() => _actif = true);
    } catch (e) {
      setState(() => _erreur = 'Partage indisponible sur ce téléphone ($e).');
    }
  }

  /// Avec beaucoup de téléphones autour, chacun ne se relie qu'à ses voisins dans un graphe
  /// presque Ramanujan, calculé à l'identique par tous : peu de liens, diffusion rapide.
  void _connecterVoisins() {
    final voisins = voisinsRamanujan(_nom, _trouves.values);
    for (final e in _trouves.entries) {
      if (!voisins.contains(e.value) || _connectes.contains(e.key) || _demandes.contains(e.key)) continue;
      if (_nom.compareTo(e.value) > 0) continue; // un seul des deux demande la connexion
      _demandes.add(e.key);
      Nearby()
          .requestConnection(_nom, e.key, onConnectionInitiated: _initiee, onConnectionResult: _resultat, onDisconnected: _deconnecte)
          .catchError((_) => _demandes.remove(e.key));
    }
    if (mounted) setState(() {});
  }

  void _initiee(String id, ConnectionInfo info) {
    Nearby().acceptConnection(
      id,
      onPayLoadRecieved: (pair, charge) async {
        if (charge.type == PayloadType.BYTES && charge.bytes != null) {
          await _moteur.recevoir(pair, charge.bytes!);
        } else if (charge.type == PayloadType.FILE && charge.uri != null) {
          _fichiers[charge.id] = charge.uri!;
        }
      },
      onPayloadTransferUpdate: (pair, maj) async {
        if (maj.status != PayloadStatus.SUCCESS) return;
        final uri = _fichiers.remove(maj.id);
        if (uri == null) return;
        final dossier = await getTemporaryDirectory();
        final chemin = '${dossier.path}/ntn-${maj.id}';
        if (await Nearby().copyFileAndDeleteOriginal(uri, chemin)) {
          final f = File(chemin);
          await _moteur.fichierRecu(maj.id, await f.readAsBytes());
          await f.delete();
        }
      },
    );
  }

  void _resultat(String id, Status statut) {
    _demandes.remove(id);
    if (statut == Status.CONNECTED) {
      _connectes.add(id);
      _moteur.bonjour(id);
    }
    if (mounted) setState(() {});
  }

  void _deconnecte(String id) {
    _connectes.remove(id);
    if (mounted) setState(() {});
  }

  Future<void> _arreter() async {
    _rafraichir?.cancel();
    await Nearby().stopAdvertising();
    await Nearby().stopDiscovery();
    await Nearby().stopAllEndpoints();
    _connectes.clear();
    _demandes.clear();
    if (mounted) setState(() => _actif = false);
  }

  @override
  void dispose() {
    if (_actif) unawaited(_arreter());
    _rafraichir?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final b = _moteur.bilan;
    Widget ligne(String libelle, String valeur) => Padding(
          padding: const EdgeInsets.symmetric(vertical: 6),
          child: Row(children: [
            Expanded(child: Text(libelle, style: YannText.texte15.copyWith(color: c.texte))),
            Text(valeur, style: YannText.semi15.copyWith(color: c.texte)),
          ]),
        );
    return Scaffold(
      backgroundColor: c.fond,
      appBar: AppBar(backgroundColor: c.fond, foregroundColor: c.texte, title: const Text('Partager sans Internet')),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        Text(
          'Les téléphones Yann proches de vous échangent les publications qu’ils ont déjà, sans données mobiles. '
          'Chaque publication reçue est vérifiée (signature de Yann) et chaque image aussi (empreinte), avant d’être affichée.',
          style: YannText.meta12.copyWith(color: c.texteSecondaire),
        ),
        const SizedBox(height: 16),
        FilledButton(onPressed: _actif ? _arreter : _demarrer, child: Text(_actif ? 'Arrêter le partage' : 'Commencer le partage')),
        if (_erreur != null) ...[const SizedBox(height: 12), Text(_erreur!, style: YannText.meta12.copyWith(color: Colors.redAccent))],
        const SizedBox(height: 20),
        ligne('Téléphones à proximité', '${_trouves.length}'),
        ligne('Reliés', '${_connectes.length}'),
        ligne('Publications reçues', '${b.noyauxRecus}'),
        ligne('Publications données', '${b.noyauxEnvoyes}'),
        ligne('Images reçues', '${b.fichiersRecus}'),
        if (b.noyauxRejetes + b.fichiersRejetes > 0) ligne('Refusées (non vérifiées)', '${b.noyauxRejetes + b.fichiersRejetes}'),
      ]),
    );
  }
}
