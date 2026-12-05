import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:crypto/crypto.dart' as hachage;
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:yann_app/core/api.dart';
import 'package:yann_app/core/boite_envoi.dart';
import 'package:yann_app/core/ntn.dart';
import 'package:yann_app/core/partage_proche.dart';

/// Deux téléphones reliés en mémoire.
class _Liaison implements TransportProche {
  _Liaison(this.nom);
  final String nom;
  late PartageProche autre;
  final Map<String, Uint8List> fichiers = {};
  int _id = 0;
  @override
  Future<void> envoyer(String pair, Uint8List octets) => autre.recevoir(nom, octets);
  @override
  Future<int?> envoyerFichier(String pair, String chemin) async {
    final id = ++_id;
    // Le fichier arrive après son annonce, comme avec Nearby.
    Future<void>.delayed(const Duration(milliseconds: 5), () => autre.fichierRecu(id, fichiers[chemin]!));
    return id;
  }
}

class _Cache implements CacheMedias {
  final Map<String, Uint8List> parUrl = {};
  @override
  Future<String?> chemin(String url) async => parUrl.containsKey(url) ? url : null;
  @override
  Future<void> ranger(String url, Uint8List octets) async => parUrl[url] = octets;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  final v = jsonDecode(File('test/fixtures/ntn_vecteurs.json').readAsStringSync()) as Map<String, dynamic>;

  group('Boîte d’envoi CRDT', () {
    setUp(() => BoiteEnvoi.instance.reinitialiserPourTests());

    test('HLC : toujours croissante, même si l’heure du téléphone recule', () {
      final h = Hlc('n1');
      final a = h.maintenant(DateTime.utc(2026, 12, 5, 12));
      final b = h.maintenant(DateTime.utc(2026, 12, 5, 11)); // horloge reculée
      final c = h.maintenant(DateTime.utc(2026, 12, 5, 12));
      expect(a.compareTo(b) < 0 && b.compareTo(c) < 0, isTrue);
    });

    test('fusion G-Set : idempotente, sans doublon', () async {
      final m = await BoiteEnvoi.instance.preparer(conversationId: 'c1', senderId: 'moi', senderType: 'student', contenu: 'salut');
      final serveur = [{'id': '1', 'content': 'avant'}];
      final une = BoiteEnvoi.fusionner(serveur, [m]);
      expect(une.length, 2);
      expect(BoiteEnvoi.fusionner(une, [m]).where((x) => x['client_id'] == m.clientId).length, 1);
      // Confirmé par le serveur : la bulle locale disparaît.
      expect(BoiteEnvoi.fusionner([...serveur, {'id': '2', 'client_id': m.clientId}], [m]).length, 2);
    });

    test('hors ligne : gardé ; au retour du réseau : envoyé une fois, avec son clientId', () async {
      var enLigne = false;
      final recus = <String>[];
      final api = YannApi(
        baseUrl: 'https://api.test',
        client: MockClient((req) async {
          if (!enLigne) throw http.ClientException('pas de réseau');
          final b = jsonDecode(req.body) as Map;
          recus.add('${b['clientId']}');
          return http.Response(jsonEncode({'id': 'srv-${recus.length}', 'client_id': b['clientId']}), 201, headers: {'content-type': 'application/json'});
        }),
      );
      final m = await BoiteEnvoi.instance.preparer(conversationId: 'c1', senderId: 'moi', senderType: 'student', contenu: 'hors ligne');
      expect(await BoiteEnvoi.instance.envoyer(api, m), isNull);
      expect(BoiteEnvoi.instance.enAttente.value, 1);
      expect(BoiteEnvoi.instance.pour('c1').single.clientId, m.clientId);
      enLigne = true;
      expect(await BoiteEnvoi.instance.vider(api), 1);
      expect(await BoiteEnvoi.instance.vider(api), 0);
      expect(recus, [m.clientId]);
      expect(BoiteEnvoi.instance.enAttente.value, 0);
    });

    test('refus du serveur (403) : erreur visible, pas de renvoi en boucle', () async {
      final api = YannApi(baseUrl: 'https://api.test', client: MockClient((_) async => http.Response('{"error":"Bloqué"}', 403, headers: {'content-type': 'application/json'})));
      final m = await BoiteEnvoi.instance.preparer(conversationId: 'c1', senderId: 'moi', senderType: 'student', contenu: 'x');
      await expectLater(BoiteEnvoi.instance.envoyer(api, m), throwsA(isA<ApiException>()));
      expect(BoiteEnvoi.instance.enAttente.value, 0);
    });
  });

  group('Partage entre téléphones', () {
    test('le post signé passe ; une copie falsifiée est refusée ; l’image est vérifiée par son empreinte', () async {
      final image = Uint8List.fromList(utf8.encode('octets de l’image'));
      final sha = hachage.sha256.convert(image).toString();
      final urlImage = 'https://pub-x.r2.dev/images/${sha.substring(0, 2)}/$sha.webp';
      final noyau = {...Map<String, dynamic>.from(v['noyau'] as Map), 'sig': 'test.${v['signature']}'};
      final a = Ntn.pourTests(), b = Ntn.pourTests();
      for (final n in [a, b]) {
        n.ajouterCle('test', v['cle_publique'] as String);
      }
      expect(await a.integrerRecu(noyau, {'id': 'a1', 'first_name': 'Ama'}), isTrue);
      // Image : l'adresse du fixture ne porte pas d'empreinte ; on simule une variante adressée par contenu.
      a.retenirMedias({noyau['media_url']: {'w': {'720': urlImage}}});

      final la = _Liaison('A'), lb = _Liaison('B');
      final cacheA = _Cache()..parUrl[urlImage] = image;
      final cacheB = _Cache();
      la.fichiers[urlImage] = image;
      final pa = PartageProche(la, cacheA, ntn: a), pb = PartageProche(lb, cacheB, ntn: b);
      la.autre = pb;
      lb.autre = pa;

      await pa.bonjour('B');
      await pb.bonjour('A');
      await Future<void>.delayed(const Duration(milliseconds: 30));
      expect(b.aLeNoyau(noyau['id'] as String), isTrue);
      expect(pb.bilan.noyauxRecus, 1);
      expect(cacheB.parUrl[urlImage], image);
      expect(pb.bilan.fichiersRecus, 1);

      // Un tiers malveillant modifie le texte : signature invalide, rejet.
      final c = Ntn.pourTests()..ajouterCle('test', v['cle_publique'] as String);
      expect(await c.integrerRecu({...noyau, 'content': 'faux'}, null), isFalse);
      expect(c.aLeNoyau(noyau['id'] as String), isFalse);
    });

    test('empreinte : une image modifiée en route est refusée', () {
      final octets = utf8.encode('vrai');
      final sha = hachage.sha256.convert(octets).toString();
      expect(PartageProche.empreinteConforme('https://r2/x/$sha.webp', octets), isTrue);
      expect(PartageProche.empreinteConforme('https://r2/x/$sha.webp', utf8.encode('faux')), isFalse);
      expect(PartageProche.empreinteConforme('https://r2/x/sans-empreinte.webp', octets), isFalse);
    });
  });
}
