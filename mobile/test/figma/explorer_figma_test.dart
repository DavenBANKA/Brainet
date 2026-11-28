// Captures 390 × 844 de la page Figma « 03B — Explorer », sombre et clair.
// Les tuiles « Photo » des grilles ne sont pas mesurées (masques : défaut du
// Figma, voir figma-exports/03B-explorer/ref/LISEZMOI-masques.md). Les médias
// des autres tuiles et le clavier sont découpés dans les références
// (tool/figma/extraire_tuiles_explorer.py).
import 'dart:convert';
import 'dart:io';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/explorer/explorer_screen.dart';
import 'package:brainet_app/features/explorer/profil_recherche.dart';
import 'package:brainet_app/features/profil/personnes.dart' show PersonneVue, SuiviLigne;
import 'package:brainet_app/features/profil/profil_screen.dart' show FormatTuile, ProfilVue, TuileVue;
import 'package:brainet_app/ui/social_kit.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'fil_figma_test.dart' show cadreFil, detailDemo, JetonsTest;

ImageProvider _f(String nom, bool clair) => MemoryImage(File('test/figma/fixtures/03B/${nom}_${clair ? 'clair' : 'sombre'}.png').readAsBytesSync());

TuileVue _p(bool c, {bool haute = false}) => TuileVue(id: 'p', image: _f('7344f8d013_128', c), haute: haute);
TuileVue _v(bool c, String img) => TuileVue(id: 'v', image: _f('${img}_128', c), format: FormatTuile.video);
TuileVue _car(bool c, String img) => TuileVue(id: 'c', image: _f('${img}_128', c), format: FormatTuile.carrousel);
TuileVue _comb(bool c) => TuileVue(id: 'm', image: _f('099142057a_128', c), format: FormatTuile.combine);
const _texte = TuileVue(id: 't', format: FormatTuile.memo, extrait: 'À Porto, prendre le temps de se perdre.', auteur: 'claire.photo');

/// Ordre de remplissage : chaque tuile va dans la colonne la plus courte.
List<TuileVue> _decouverte(bool c) => [
      _p(c), _v(c, '7344f8d013'), _p(c, haute: true),
      _comb(c), _texte,
      _p(c), _v(c, 'fb14f85360'), _car(c, '2ada0586c2'),
      _car(c, '51fa713186'), _p(c), _p(c),
      _p(c), _v(c, '7344f8d013'), _p(c),
    ];

List<TuileVue> _publications(bool c) => [
      _p(c), _v(c, '7344f8d013'), _p(c),
      _comb(c), _texte, _car(c, '2ada0586c2'),
      _p(c), _v(c, 'fb14f85360'), _p(c),
      _car(c, '51fa713186'), _p(c), _p(c),
    ];

const _historique = ['Porto', 'Céramique', '@claire.photo'];

Widget _clavier(bool c) => Image(image: _f('clavier', c), width: 390, height: 322);

ExplorerScreen _porto(bool c, {EtatRecherche etat = EtatRecherche.charge, int tuiles = 12}) => ExplorerScreen(
      requete: 'Porto',
      decouverte: const [],
      historique: const [],
      publications: _publications(c).take(tuiles).toList(),
      etat: etat,
      curseur: false,
    );

List<PersonneVue> _personnes(bool c) => [
      PersonneVue(id: 'claire', nom: 'Claire Martin', pseudo: 'claire.photo', avatar: _f('bb5f297578_40', c), officiel: true, contexte: 'Photographe · La lumière de Porto'),
      PersonneVue(id: 'leo', nom: 'Léo Dubois', pseudo: 'leo.vagabond', avatar: _f('5bebceba9d_40', c), contexte: 'À pied, de Porto à ailleurs.', suivi: SuiviLigne.abonne),
      PersonneVue(id: 'ines', nom: 'Inès Moreau', pseudo: 'ines.cree', avatar: _f('ca1635cb4f_40', c), contexte: 'Céramique et carnets, à Porto.', suivi: SuiviLigne.demander),
      const PersonneVue(id: 'alex', nom: 'Alexandre de Saint-Ex…', pseudo: 'alexandre.porto', initiales: 'AS', suivi: SuiviLigne.demande),
      const PersonneVue(id: 'moi', nom: 'Camille Martin', pseudo: 'camille.martin', initiales: 'CM', contexte: 'Balades et petits instants à Porto.'),
      const PersonneVue(id: 'marion', nom: 'Marion Petit', pseudo: 'marion.atelier', initiales: 'MP', contexte: 'Illustration et ateliers à Porto.'),
    ];

List<CommunauteVue> _communautes(bool c, {String nom = 'Photographes de Porto', bool description = true}) => [
      CommunauteVue(id: '1', nom: nom, image: _f('46a07f33c3_48', c), description: description ? 'Partager un regard, une lumière et des adresses à photographier.' : '', membres: '1 248 membres'),
      CommunauteVue(id: '2', nom: 'Créateurs du Douro', image: _f('566bd8ccd3_48', c), description: 'Ateliers, idées et rencontres pour créer ensemble au bord du Douro.', membres: '386 membres'),
      CommunauteVue(id: '3', nom: 'Balades et découvertes à Porto', image: _f('54021fb21a_48', c), description: 'La ville à pied, ses ruelles et les détours qui valent le coup.', membres: '892 membres'),
      CommunauteVue(id: '4', nom: 'Porto, café et quotidien', image: _f('f136395cdb_48', c), description: 'Nos cafés de quartier et les petits moments de tous les jours.'),
    ];

ExplorerScreen _cat(bool c, CategorieRecherche k, {String requete = 'Porto', EtatRecherche etat = EtatRecherche.charge, bool vide = false, bool echec = false, List<CommunauteVue>? communautes}) => ExplorerScreen(
      requete: requete,
      categorie: k,
      decouverte: const [],
      historique: const [],
      publications: vide ? const [] : _publications(c),
      personnes: vide || etat != EtatRecherche.charge ? const [] : _personnes(c),
      communautes: vide || etat != EtatRecherche.charge ? const [] : (communautes ?? _communautes(c)),
      etat: etat,
      echecSuivi: echec,
      idMoi: 'moi',
      curseur: false,
    );

ProfilVue _profil(bool c, String pseudo, String nom, String bio, (int, int, int) n, {String? avatar, String initiales = '', bool badge = false}) => ProfilVue(
      id: pseudo,
      pseudo: pseudo,
      nom: nom,
      initiales: initiales,
      avatar: avatar == null ? null : _f('${avatar}_80', c),
      publications: n.$1,
      abonnes: n.$2,
      abonnements: n.$3,
      bio: bio,
      badge: badge,
    );

ProfilRecherche _claire(bool c) => ProfilRecherche(
      profil: _profil(c, 'claire.photo', 'Claire Martin', 'Photographe. Suivre la lumière, à Porto et ailleurs.', (128, 2416, 312), avatar: 'bb5f297578', badge: true),
      suivi: SuiviLigne.suivre,
      tuiles: [_p(c), _v(c, '7344f8d013'), _p(c), _comb(c), _texte, _car(c, '2ada0586c2'), _p(c), _v(c, 'fb14f85360'), _p(c)],
    );

ProfilRecherche _ines(bool c, SuiviLigne s) => ProfilRecherche(
      profil: _profil(c, 'ines.cree', 'Inès Moreau', 'Céramique, carnets et idées en chemin. Porto.', (36, 284, 196), avatar: 'ca1635cb4f'),
      suivi: s,
      prive: true,
    );

/// Écran : (avec clavier, constructeur selon le thème).
typedef Ecran = (bool clavier, Widget Function(bool clair));

/// Section 26 — Explorer, recherche active. Section 27 — Publications.
final Map<(String, String), Ecran> ecrans = {
  ('109-39382', '113-9800'): (false, (c) => ExplorerScreen(decouverte: _decouverte(c), historique: const [])),
  ('109-41035', '113-9934'): (true, (c) => ExplorerScreen(actif: true, decouverte: const [], historique: const [], curseur: false, clavier: _clavier(c))),
  ('109-42022', '113-10065'): (true, (c) => ExplorerScreen(actif: true, decouverte: const [], historique: _historique, curseur: false, clavier: _clavier(c))),
  ('109-42997', '113-10218'): (true, (c) => ExplorerScreen(actif: true, requete: 'Porto', decouverte: const [], historique: _historique, etat: EtatRecherche.saisie, curseur: false, clavier: _clavier(c))),
  ('109-39840', '113-10359'): (false, (c) => _porto(c)),
  ('109-41189', '113-10494'): (false, (c) => _porto(c, etat: EtatRecherche.chargement, tuiles: 0)),
  ('109-42193', '113-10569'): (false, (c) => _porto(c, etat: EtatRecherche.suite, tuiles: 9)),
  ('109-43160', '113-10689'): (false, (c) => _porto(c, etat: EtatRecherche.erreur, tuiles: 0)),
  ('109-43543', '113-10753'): (false, (c) => _porto(c, etat: EtatRecherche.fin, tuiles: 9)),
  // 28 — Personnes.
  ('109-40255', '113-10871'): (false, (c) => _cat(c, CategorieRecherche.personnes)),
  ('109-41285', '113-11009'): (false, (c) => _cat(c, CategorieRecherche.personnes, etat: EtatRecherche.chargement)),
  ('109-42505', '113-11103'): (false, (c) => _cat(c, CategorieRecherche.personnes, echec: true)),
  // 29 — Communautés publiques.
  ('109-40441', '113-11246'): (false, (c) => _cat(c, CategorieRecherche.communautes)),
  ('109-41400', '113-11340'): (false, (c) => _cat(c, CategorieRecherche.communautes, communautes: _communautes(c, description: false))),
  ('109-42696', '113-11433'): (false, (c) => _cat(c, CategorieRecherche.communautes, communautes: _communautes(c, nom: 'Photographes et passionnés de lumière dans les quartiers de Porto'))),
  ('109-43244', '113-11527'): (false, (c) => _cat(c, CategorieRecherche.communautes, etat: EtatRecherche.chargement)),
  ('109-43854', '113-11621'): (false, (c) => _cat(c, CategorieRecherche.communautes, etat: EtatRecherche.erreur)),
  // 30 — Sans résultat.
  ('109-40556', '113-11685'): (false, (c) => _cat(c, CategorieRecherche.publications, requete: 'portoxyz', vide: true)),
  ('109-41514', '113-11751'): (false, (c) => _cat(c, CategorieRecherche.personnes, requete: 'portoxyz', vide: true)),
  ('109-42811', '113-11817'): (false, (c) => _cat(c, CategorieRecherche.communautes, requete: 'portoxyz', vide: true)),
  ('109-43359', '113-11883'): (false, (c) => _cat(c, CategorieRecherche.publications, etat: EtatRecherche.erreur, vide: true)),
  // 31A — Profil ouvert depuis la recherche.
  ('109-40642', '113-11947'): (false, _claire),
  ('109-41600', '113-12078'): (false, (c) => ProfilRecherche(
        profil: _profil(c, 'leo.vagabond', 'Léo Dubois', 'À pied, de Porto à ailleurs. Les détours font les plus beaux souvenirs.', (86, 1206, 348), avatar: '5bebceba9d'),
        suivi: SuiviLigne.abonne,
        tuiles: [_p(c), _v(c, 'fb14f85360'), _p(c), _car(c, '51fa713186'), _p(c), _p(c), _p(c), _v(c, '7344f8d013'), _p(c)],
      )),
  ('109-42897', '113-12210'): (false, (c) => _ines(c, SuiviLigne.demander)),
  ('109-43443', '113-12281'): (false, (c) => _ines(c, SuiviLigne.demande)),
  ('109-43938', '113-12352'): (false, (c) => ProfilRecherche(
        profil: _profil(c, 'camille.martin', 'Camille Martin', 'Balades, images et petits instants du quotidien. Porto, souvent.', (24, 182, 214), initiales: 'CM'),
        tuiles: [_comb(c), _texte, _car(c, '2ada0586c2'), _p(c), _v(c, 'fb14f85360'), _p(c), _car(c, '51fa713186'), _p(c), _p(c)],
      )),
  // 31B — Publication ouverte depuis la recherche (références recomposées).
  ('111-8770', '113-12520'): (false, (c) => detailDemo(c)),
  ('111-8899', '113-12627'): (false, (c) => detailDemo(c, combine: true)),
  ('111-9032', '113-12738'): (false, (c) => detailDemo(c, indisponible: true)),
  ('111-9102', '113-12786'): (false, (c) => detailDemo(c, enregistre: true)),
  // 31C — Retour aux résultats (défilement et états conservés).
  ('111-9261', '113-12893'): (false, (c) => _porto(c)),
  ('111-9396', '113-13028'): (false, (c) => ExplorerScreen(
        requete: 'Porto',
        categorie: CategorieRecherche.personnes,
        decouverte: const [],
        historique: const [],
        personnes: [
          for (final p in _personnes(c))
            p.id == 'ines' ? PersonneVue(id: p.id, nom: p.nom, pseudo: p.pseudo, avatar: p.avatar, suivi: SuiviLigne.demande) : p,
        ],
        idMoi: 'moi',
        curseur: false,
      )),
  ('111-9534', '113-13166'): (false, (c) => _cat(c, CategorieRecherche.communautes)),
};

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    await (FontLoader('Inter')..addFont(rootBundle.load('assets/fonts/Inter.ttf'))).load();
  });
  setUp(() => SharedPreferences.setMockInitialValues({}));

  for (final e in ecrans.entries) {
    for (final clair in [false, true]) {
      final id = clair ? e.key.$2 : e.key.$1;
      testWidgets('Figma 03B · $id', (tester) async {
        tester.view.physicalSize = const Size(390, 844);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        final (clavier, ecran) = e.value;
        final session = Session(
          BrainetApi(client: MockClient((r) async => http.Response(jsonEncode([]), 200))),
          tokenStore: JetonsTest(),
        )..loading = false;
        await tester.pumpWidget(RepaintBoundary(
          key: const ValueKey('ecran'),
          child: cadreFil(session, ecran(clair), clair: clair, actif: Destination.explorer, navigation: !clavier),
        ));
        await tester.runAsync(() async {
          final ctx = tester.element(find.byType(Scaffold).first);
          for (final w in tester.widgetList<Image>(find.byType(Image))) {
            await precacheImage(w.image, ctx);
          }
          for (final w in tester.widgetList<Container>(find.byType(Container))) {
            final d = w.decoration;
            if (d is BoxDecoration && d.image != null) await precacheImage(d.image!.image, ctx);
          }
        });
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 300));
        expect(tester.takeException(), isNull);
        await expectLater(find.byKey(const ValueKey('ecran')), matchesGoldenFile('goldens/03B/$id.png'));
      });
    }
  }
}
