import 'package:brainet_app/features/fil/detail.dart' show PartieCombine;
import 'package:brainet_app/features/fil/lecture_combine.dart';
import 'package:brainet_app/ui/theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  setUpAll(() async {
    await (FontLoader('Inter')..addFont(rootBundle.load('assets/fonts/Inter.ttf'))).load();
  });

  testWidgets('Lecture du Combiné : suivante, précédente, sommaire', (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    const parties = [
      PartieCombine(type: 'Mémo', titre: 'Arrivée', texte: 'Le Douro au petit matin.'),
      PartieCombine(type: 'Mémo', titre: 'Ruelles', texte: 'Azulejos et escaliers.'),
      PartieCombine(type: 'Mémo', titre: 'Retour', texte: 'Dernier tram.'),
    ];
    await tester.pumpWidget(MaterialApp(theme: brainetTheme(Brightness.dark), home: const Scaffold(body: LectureCombineEnDirect(parties: parties, titre: 'Porto'))));
    expect(find.text('Le Douro au petit matin.'), findsOneWidget);
    expect(find.text('Partie 1 sur 3'), findsOneWidget);
    await tester.tap(find.bySemanticsLabel('Partie suivante'));
    await tester.pump();
    expect(find.text('Azulejos et escaliers.'), findsOneWidget);
    await tester.tap(find.bySemanticsLabel('Partie précédente'));
    await tester.pump();
    expect(find.text('Partie 1 sur 3'), findsOneWidget);
    await tester.tap(find.text('Sommaire'));
    await tester.pump();
    await tester.tap(find.bySemanticsLabel(RegExp(r'^Partie 3 .* : Retour$')));
    await tester.pump();
    expect(find.text('Dernier tram.'), findsOneWidget);
  });
}
