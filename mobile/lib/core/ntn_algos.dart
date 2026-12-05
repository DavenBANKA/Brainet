/// Algorithmes NTN côté téléphone, jumeaux exacts de backend/src/modules/ntn/algos
/// (vérifiés par les vecteurs communs test/fixtures/ntn_vecteurs.json).
library;

import 'dart:convert';
import 'dart:io' show ZLibDecoder;
import 'dart:math' as math;
import 'dart:typed_data';

import 'package:crypto/crypto.dart' as hachage;
import 'package:cryptography/cryptography.dart';

// ─── JSON canonique et signatures Ed25519 ──────────────────────────────────

/// Clés triées récursivement, aucun espace : mêmes octets que `canonique()` côté serveur.
String canonique(Object? v) {
  if (v is Map) {
    final cles = v.keys.map((k) => '$k').toList()..sort();
    return '{${cles.map((k) => '${jsonEncode(k)}:${canonique(v[k])}').join(',')}}';
  }
  if (v is List) return '[${v.map(canonique).join(',')}]';
  if (v is double && v == v.truncateToDouble() && v.abs() < 1e15) return v.toInt().toString();
  return jsonEncode(v);
}

const horsSignature = {'ntn_media', 'v', 'sig'};

String messageNoyau(Map<String, dynamic> noyau) {
  final propre = {for (final e in noyau.entries) if (!horsSignature.contains(e.key)) e.key: e.value};
  final empreinte = hachage.sha256.convert(utf8.encode(canonique(propre))).toString();
  return 'ntn1|post|${noyau['id']}|${(noyau['v'] as num?)?.toInt() ?? 0}|$empreinte';
}

/// Vérifie « kid.signature » avec la clé publique Ed25519 (32 octets, base64) du serveur.
Future<bool> verifierNoyau(Map<String, dynamic> noyau, String? sig, String clePubliqueB64) async {
  final morceaux = (sig ?? '').split('.');
  if (morceaux.length != 2) return false;
  try {
    return await Ed25519().verify(
      utf8.encode(messageNoyau(noyau)),
      signature: Signature(base64Decode(morceaux[1]), publicKey: SimplePublicKey(base64Decode(clePubliqueB64), type: KeyPairType.ed25519)),
    );
  } catch (_) {
    return false;
  }
}

// ─── IBLT : réconciliation d'ensembles {(NUID, version)} ───────────────────

class Iblt {
  Iblt(int m)
      : m = math.max(_k, (m / _k).ceil() * _k),
        octets = Uint8List(math.max(_k, (m / _k).ceil() * _k) * _taille);

  static const _k = 3;
  static const _taille = 32;
  final int m;
  final Uint8List octets;

  /// Même dimensionnement que le serveur (≥ 98 % de décodage, échec = repli sans dommage).
  factory Iblt.pour(int differences) => Iblt(math.max(30, 3 * differences + 12));

  factory Iblt.depuisBase64(String b64) {
    final o = base64Decode(b64);
    if (o.isEmpty || o.length % _taille != 0 || (o.length ~/ _taille) % _k != 0) throw const FormatException('IBLT invalide');
    final t = Iblt(o.length ~/ _taille);
    t.octets.setAll(0, o);
    return t;
  }

  String enBase64() => base64Encode(octets);

  static Uint8List _cle(String id, int v) {
    final hex = id.replaceAll('-', '').toLowerCase();
    if (!RegExp(r'^[0-9a-f]{32}$').hasMatch(hex)) throw FormatException('NUID non UUID : $id');
    if (v < 0 || v > 0xffffffff) throw FormatException('version invalide : $v');
    final b = Uint8List(20);
    for (var i = 0; i < 16; i++) {
      b[i] = int.parse(hex.substring(2 * i, 2 * i + 2), radix: 16);
    }
    ByteData.sublistView(b).setUint32(16, v);
    return b;
  }

  void _appliquer(Uint8List k, int signe) {
    final h = Uint8List.fromList(hachage.sha256.convert(k).bytes);
    final hd = ByteData.sublistView(h);
    final d = ByteData.sublistView(octets);
    final part = m ~/ _k;
    for (var i = 0; i < _k; i++) {
      final o = (i * part + hd.getUint32(4 * i) % part) * _taille;
      d.setInt32(o, d.getInt32(o) + signe);
      for (var j = 0; j < 16; j++) {
        octets[o + 4 + j] ^= k[j];
      }
      d.setUint32(o + 20, d.getUint32(o + 20) ^ ByteData.sublistView(k).getUint32(16));
      for (var j = 0; j < 8; j++) {
        octets[o + 24 + j] ^= h[16 + j];
      }
    }
  }

  void ajouter(String id, int v) => _appliquer(_cle(id, v), 1);

  Iblt moins(Iblt autre) {
    if (autre.m != m) throw const FormatException('IBLT de tailles différentes');
    final r = Iblt(m);
    final a = ByteData.sublistView(octets), b = ByteData.sublistView(autre.octets), d = ByteData.sublistView(r.octets);
    for (var i = 0; i < m; i++) {
      final o = i * _taille;
      d.setInt32(o, a.getInt32(o) - b.getInt32(o));
      for (var j = 4; j < _taille; j++) {
        r.octets[o + j] = octets[o + j] ^ autre.octets[o + j];
      }
    }
    return r;
  }

  ({List<(String, int)> plus, List<(String, int)> moins, bool complet}) decoder() {
    final t = Iblt(m)..octets.setAll(0, octets);
    final d = ByteData.sublistView(t.octets);
    final plus = <(String, int)>[], moins = <(String, int)>[];
    var progres = true;
    while (progres) {
      progres = false;
      for (var i = 0; i < m; i++) {
        final o = i * _taille;
        final n = d.getInt32(o);
        if (n != 1 && n != -1) continue;
        final k = Uint8List.fromList(t.octets.sublist(o + 4, o + 24));
        final h = hachage.sha256.convert(k).bytes;
        var pur = true;
        for (var j = 0; j < 8; j++) {
          if (h[16 + j] != t.octets[o + 24 + j]) pur = false;
        }
        if (!pur) continue;
        final hex = k.sublist(0, 16).map((b) => b.toRadixString(16).padLeft(2, '0')).join();
        final id = '${hex.substring(0, 8)}-${hex.substring(8, 12)}-${hex.substring(12, 16)}-${hex.substring(16, 20)}-${hex.substring(20)}';
        (n == 1 ? plus : moins).add((id, ByteData.sublistView(k).getUint32(16)));
        t._appliquer(k, -n);
        progres = true;
      }
    }
    return (plus: plus, moins: moins, complet: t.octets.every((b) => b == 0));
  }
}

// ─── Compression à dictionnaire ────────────────────────────────────────────

const dictionnaireId = 'v1';

/// Inverse de `compresserAvecDictionnaire` (zlib + dictionnaire préétabli, en-tête FDICT).
String decompresserAvecDictionnaire(List<int> octets, List<int> dictionnaire) =>
    utf8.decode(ZLibDecoder(dictionary: dictionnaire).convert(octets));

// ─── Choix glouton sous budget (sac à dos, ½-approximation garantie) ───────

/// Garde les éléments de meilleur rapport valeur/octets tant que le budget le permet,
/// puis compare au meilleur élément seul : au moins la moitié de l'optimum (sac à dos 0/1).
List<T> choisirSousBudget<T>(List<T> elements, double Function(T) valeur, int Function(T) octets, int budget) {
  final candidats = elements.where((e) => valeur(e) > 0 && octets(e) > 0 && octets(e) <= budget).toList()
    ..sort((a, b) => (valeur(b) / octets(b)).compareTo(valeur(a) / octets(a)));
  final gloutons = <T>[];
  var place = budget;
  var total = 0.0;
  for (final e in candidats) {
    if (octets(e) <= place) {
      gloutons.add(e);
      place -= octets(e);
      total += valeur(e);
    }
  }
  if (candidats.isEmpty) return gloutons;
  final meilleur = candidats.reduce((a, b) => valeur(a) >= valeur(b) ? a : b);
  return valeur(meilleur) > total ? [meilleur] : gloutons;
}

// ─── Topologie entre téléphones (presque Ramanujan, sans coordination) ─────

/// Voisins de `moi` dans un graphe d-régulier (union de d/2 cycles aléatoires).
/// La graine dérive de l'ensemble des pairs : chaque téléphone qui voit le même
/// groupe calcule exactement le même graphe, sans échanger de message.
Set<String> voisinsRamanujan(String moi, Iterable<String> pairs, {int d = 4}) {
  final ids = {...pairs, moi}.toList()..sort();
  final n = ids.length;
  if (n <= d + 1) return ids.where((x) => x != moi).toSet(); // petit groupe : tout le monde
  final graine = ByteData.sublistView(Uint8List.fromList(hachage.sha256.convert(utf8.encode(ids.join('|'))).bytes)).getUint32(0);
  final alea = math.Random(graine);
  final voisins = <String>{};
  for (var c = 0; c < d ~/ 2; c++) {
    final ordre = [...ids]..shuffle(alea);
    final i = ordre.indexOf(moi);
    voisins
      ..add(ordre[(i + 1) % n])
      ..add(ordre[(i - 1 + n) % n]);
  }
  voisins.remove(moi);
  return voisins;
}
