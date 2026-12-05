import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:yann_app/core/ntn_algos.dart';

void main() {
  final v = jsonDecode(File('test/fixtures/ntn_vecteurs.json').readAsStringSync()) as Map<String, dynamic>;

  test('JSON canonique et message signé identiques au serveur', () {
    final noyau = Map<String, dynamic>.from(v['noyau'] as Map);
    expect(messageNoyau(noyau), v['message']);
    final propre = {for (final e in noyau.entries) if (!horsSignature.contains(e.key)) e.key: e.value};
    expect(canonique(propre), v['canonique']);
  });

  test('signature Ed25519 du serveur vérifiée ; altération refusée', () async {
    final noyau = Map<String, dynamic>.from(v['noyau'] as Map);
    final sig = 'test.${v['signature']}';
    expect(await verifierNoyau(noyau, sig, v['cle_publique'] as String), isTrue);
    expect(await verifierNoyau({...noyau, 'content': 'falsifié'}, sig, v['cle_publique'] as String), isFalse);
    expect(await verifierNoyau(noyau, 'sans-point', v['cle_publique'] as String), isFalse);
  });

  test('IBLT : mêmes octets que le serveur et même différence décodée', () {
    final i = v['iblt'] as Map<String, dynamic>;
    final a = Iblt(i['m'] as int);
    for (final e in i['elements'] as List) {
      a.ajouter(e[0] as String, e[1] as int);
    }
    expect(a.enBase64(), i['a']);
    final d = a.moins(Iblt.depuisBase64(i['b'] as String)).decoder();
    final attendu = i['difference'] as Map<String, dynamic>;
    expect(d.complet, attendu['complet']);
    expect({for (final x in d.plus) '${x.$1}:${x.$2}'}, {for (final x in attendu['plus'] as List) '${x[0]}:${x[1]}'});
    expect({for (final x in d.moins) '${x.$1}:${x.$2}'}, {for (final x in attendu['moins'] as List) '${x[0]}:${x[1]}'});
  });

  test('dictionnaire : le téléphone décompresse ce que le serveur compresse', () {
    final dict = File('assets/ntn/dictionnaire-v1.txt').readAsBytesSync();
    expect(dict, File('../backend/src/modules/ntn/dictionnaire-v1.txt').readAsBytesSync(), reason: 'les deux copies doivent rester identiques');
    final d = v['dictionnaire'] as Map<String, dynamic>;
    expect(decompresserAvecDictionnaire(base64Decode(d['deflate'] as String), dict), d['json']);
  });

  test('sac à dos glouton : meilleur rapport valeur/octets, jamais au-delà du budget', () {
    final items = [('a', 0.9, 60000), ('b', 0.5, 20000), ('c', 0.45, 20000), ('d', 0.1, 50000)];
    final choix = choisirSousBudget(items, (e) => e.$2, (e) => e.$3, 50000);
    expect(choix.map((e) => e.$1), ['b', 'c']);
    expect(choisirSousBudget(items, (e) => e.$2, (e) => e.$3, 0), isEmpty);
    // Garantie ½ : un seul gros élément très précieux bat une poussière d'éléments.
    final g = choisirSousBudget([('x', 10.0, 100), ('y', 1.0, 1)], (e) => e.$2, (e) => e.$3, 100);
    expect(g.single.$1, 'x');
  });

  test('topologie : tous les téléphones calculent le même graphe, degré borné, symétrique', () {
    final pairs = [for (var i = 0; i < 30; i++) 'tel$i'];
    final graphe = {for (final p in pairs) p: voisinsRamanujan(p, pairs)};
    for (final e in graphe.entries) {
      expect(e.value.length, inInclusiveRange(2, 4));
      for (final w in e.value) {
        expect(graphe[w], contains(e.key), reason: 'arête ${e.key}–$w vue des deux côtés');
      }
    }
    expect(voisinsRamanujan('tel0', pairs.reversed), graphe['tel0']);
    expect(voisinsRamanujan('a', ['a', 'b', 'c']), {'b', 'c'});
  });
}
