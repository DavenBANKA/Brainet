import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:yann_app/core/api.dart';
import 'package:yann_app/core/ntn.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Dynamique des traces (port de ntn/trace.py)', () {
    test('mêmes valeurs que le moteur Python', () {
      // Python : Dynamique(0.01, 2.0).evoluer(evoluer(0, 0.05, 1), 72) = 0.046
      const d = DynamiqueTrace(oubli: 0.01, renforcement: 2.0);
      expect(d.evoluer(d.evoluer(0, 0.05, 1), 72), closeTo(0.046, 0.0005));
      const d3 = DynamiqueTrace(oubli: 0.03, renforcement: 2.0);
      expect(d3.evoluer(d3.evoluer(0, 0.05, 1), 72), closeTo(0.011, 0.0005));
      // Sans activation : décroissance exacte I·e^(−oubli·t).
      expect(d.evoluer(0.8, 10), closeTo(0.8 * 0.904837, 1e-6));
    });

    test('renforcement ponctuel I ← I + f(1 − I)', () {
      final t = TraceLocale(intensite: 0.5);
      t.renforcer(0.4);
      expect(t.intensite, closeTo(0.7, 1e-3));
    });

    test('extinction après 24 h sous le seuil, pas avant', () {
      final debut = DateTime(2026, 12, 1);
      final t = TraceLocale(intensite: 0.3, vue: debut);
      // 0,3 → 0,2 après ln(1,5)/0,01 ≈ 40,5 h ; extinction 24 h plus tard ≈ 64,5 h.
      t.avancer(debut.add(const Duration(hours: 60)));
      expect(t.eteinte, isFalse);
      t.avancer(debut.add(const Duration(hours: 66)));
      expect(t.eteinte, isTrue);
      expect(t.intensite, 0);
    });

    test('un contenu consulté chaque jour ne s’éteint jamais', () {
      var jour = DateTime(2026, 12, 1);
      final t = TraceLocale(intensite: 0, vue: jour);
      for (var i = 0; i < 30; i++) {
        t.renforcer(0.3, maintenant: jour);
        jour = jour.add(const Duration(days: 1));
        t.avancer(jour);
      }
      expect(t.eteinte, isFalse);
    });
  });

  group('Fil par delta', () {
    setUp(() => Ntn.instance.reinitialiserPourTests());

    Map<String, dynamic> noyau(String id, int v) => {
          'id': id, 'v': v, 'author_id': 'a1', 'author_ref': 'a1', 'content': 'texte $id', 'media_type': 'text',
        };

    test('le second chargement ne redemande aucun noyau', () async {
      final appels = <String>[];
      var version = 3;
      final client = MockClient((req) async {
        appels.add('${req.method} ${req.url.path}');
        if (req.url.path == '/api/social/feed') {
          return http.Response(jsonEncode({
            'rev': 10,
            'ordre': [['p1', version], ['p2', 0]],
            'etats': [['p1', 4, 1, 0, 0, 30, 1], ['p2', 0, 0, 0, 0, 2, 0]],
          }), 200, headers: {'content-type': 'application/json'});
        }
        final ids = (jsonDecode(req.body)['ids'] as List).cast<String>();
        return http.Response(jsonEncode({
          'posts': [for (final id in ids) noyau(id, id == 'p1' ? version : 0)],
          'auteurs': {'a1': {'id': 'a1', 'first_name': 'Ama'}},
          'etats': [],
          'absents': [],
        }), 200, headers: {'content-type': 'application/json'});
      });
      final api = YannApi(baseUrl: 'https://api.test', client: client);
      final q = {'userId': 'moi', 'userType': 'student', 'limit': 20, 'offset': 0};

      final premier = await Ntn.instance.fil(api, q);
      expect(premier.map((p) => p['id']), ['p1', 'p2']);
      expect(premier.first['author']['first_name'], 'Ama');
      expect(premier.first['likes_count'], 4);
      expect(premier.first['is_liked'], true);
      expect(appels.where((a) => a.startsWith('POST')).length, 1);

      appels.clear();
      final second = await Ntn.instance.fil(api, q);
      expect(second.length, 2);
      expect(appels, ['GET /api/social/feed'], reason: 'tout est déjà en cache : seul l’ordre est demandé');

      // Le noyau de p1 change de version : seul p1 est redemandé.
      version = 4;
      appels.clear();
      await Ntn.instance.fil(api, q);
      expect(appels, ['GET /api/social/feed', 'POST /api/ntn/demande']);

      // Local d'abord : le dernier fil se recompose sans réseau.
      expect(Ntn.instance.dernierFil(q).map((p) => p['id']), ['p1', 'p2']);
    });

    test('retrait annoncé : le post quitte le cache et le fil', () async {
      final client = MockClient((req) async {
        if (req.url.path == '/api/social/feed') {
          return http.Response(jsonEncode({'rev': 1, 'ordre': [['p9', 1]], 'etats': []}), 200, headers: {'content-type': 'application/json'});
        }
        if (req.url.path == '/api/ntn/annonces') {
          return http.Response(jsonEncode({'rev': 5, 'a': [[5, 'p', 'p9', 'R']]}), 200, headers: {'content-type': 'application/json'});
        }
        return http.Response(jsonEncode({'posts': [noyau('p9', 1)], 'auteurs': {}, 'absents': []}), 200, headers: {'content-type': 'application/json'});
      });
      final api = YannApi(baseUrl: 'https://api.test', client: client);
      final q = {'limit': 20};
      await Ntn.instance.fil(api, q);
      expect(Ntn.instance.aLeNoyau('p9'), isTrue);
      Ntn.instance.rev = 1;
      await Ntn.instance.synchroniser(api, const {});
      expect(Ntn.instance.aLeNoyau('p9'), isFalse);
      expect(Ntn.instance.dernierFil(q), isEmpty);
      expect(Ntn.instance.rev, 5);
    });

    test('serveur ancien (liste complète) : repli transparent', () async {
      final client = MockClient((req) async => http.Response(jsonEncode([{'id': 'x1', 'content': 'a', 'author': {'id': 'u'}}]), 200, headers: {'content-type': 'application/json'}));
      final api = YannApi(baseUrl: 'https://api.test', client: client);
      final r = await Ntn.instance.fil(api, const {});
      expect(r.single['id'], 'x1');
      expect(Ntn.instance.aLeNoyau('x1'), isTrue);
    });
  });

  group('Médias adaptés', () {
    setUp(() => Ntn.instance.reinitialiserPourTests());

    test('largeur la plus proche, bornée en économie de données', () {
      expect(Ntn.largeurPour(780), 720);
      expect(Ntn.largeurPour(1170), 1080);
      Ntn.economie = () => true;
      expect(Ntn.largeurPour(1170), 480);
      Ntn.economie = () => false;
    });

    test('variante connue utilisée directement, sinon produite à la demande', () {
      final api = YannApi(baseUrl: 'https://api.test', client: MockClient((_) async => http.Response('', 404)));
      const src = 'https://pub-x.r2.dev/images/ab/ab.webp';
      expect(Ntn.instance.image(api, src, largeurEcran: 720), 'https://api.test/api/media/v?src=${Uri.encodeQueryComponent(src)}&w=720');
      Ntn.instance.retenirMedias({src: {'b': 'LKO2', 'w': {'720': 'https://pub-x.r2.dev/images/cd/cd.webp'}}});
      expect(Ntn.instance.image(api, src, largeurEcran: 720), 'https://pub-x.r2.dev/images/cd/cd.webp');
      expect(Ntn.instance.blurhash(src), 'LKO2');
      // Hôte étranger : jamais de variante.
      expect(Ntn.instance.image(api, 'https://autre.test/a.webp'), 'https://autre.test/a.webp');
    });

    test('vidéo : 360p hors Wi-Fi, original en Wi-Fi', () {
      final api = YannApi(baseUrl: 'https://api.test', client: MockClient((_) async => http.Response('', 404)));
      const src = 'https://pub-x.r2.dev/videos/f7/f7.mp4';
      expect(Ntn.instance.video(api, src), contains('&h=360'));
      Ntn.instance.forcerWifi(true);
      expect(Ntn.instance.video(api, src), src);
    });
  });
}
