import 'dart:convert';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/parametres/parametres_donnees.dart';
import 'package:brainet_app/ui/theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'widget_test.dart' show MemoryTokens;

http.Response _r(Object corps, [int code = 200]) =>
    http.Response.bytes(utf8.encode(jsonEncode(corps)), code, headers: {'content-type': 'application/json; charset=utf-8'});

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));
  Widget ecran(Widget child, MockClient client) => SessionScope(
        session: Session(BrainetApi(client: client), tokenStore: MemoryTokens())
          ..user = {'id': 'me', 'first_name': 'Camille', 'last_name': 'Martin', 'username': 'camille.martin'},
        child: MaterialApp(theme: brainetTheme(Brightness.dark), home: Scaffold(body: child)),
      );

  Future<void> taille(WidgetTester tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
  }

  testWidgets('parrainage : code et lien de l’API', (tester) async {
    await taille(tester);
    await tester.pumpWidget(ecran(const ParrainageEnDirect(), MockClient((r) async => _r({'code': 'CAMI42', 'invitationUrl': 'https://brainet.app/i/CAMI42'}))));
    await tester.pumpAndSettle();
    expect(find.textContaining('CAMI42'), findsWidgets);
    expect(find.text('Copier le code'), findsOneWidget);
  });

  testWidgets('comptes bloqués : confirmation puis déblocage', (tester) async {
    await taille(tester);
    var comptes = [
      {'id': 'u2', 'name': 'Claire Martin', 'username': 'claire.photo', 'blockedAt': '2026-11-01T10:00:00Z'},
    ];
    String? debloque;
    await tester.pumpWidget(ecran(
      const BloquesEnDirect(),
      MockClient((r) async {
        if (r.method == 'DELETE') {
          debloque = r.url.path;
          comptes = [];
          return _r({'blocked': false});
        }
        if (r.url.path.endsWith('/conversations')) return _r([]);
        return _r(comptes);
      }),
    ));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Débloquer @claire.photo'));
    await tester.pumpAndSettle();
    expect(find.text('Débloquer @claire.photo ?'), findsOneWidget);
    await tester.tap(find.text('Débloquer'));
    await tester.pumpAndSettle();
    expect(debloque, '/api/me/blocks/u2');
    expect(find.text('Aucun compte bloqué'), findsOneWidget);
  });

  testWidgets('suppression : case, SUPPRIMER exact, requête confirmée', (tester) async {
    await taille(tester);
    Object? corps;
    await tester.pumpWidget(ecran(
      const SuppressionEnDirect(),
      MockClient((r) async {
        if (r.method == 'DELETE') {
          corps = jsonDecode(r.body);
          return _r({'deleted': true});
        }
        if (r.url.path.endsWith('/consequences')) return _r({'posts': 3, 'comments': 5, 'groups': 2, 'activeSubscriptions': 0});
        return _r({});
      }),
    ));
    await tester.pumpAndSettle();
    expect(find.textContaining('3 publication(s)'), findsOneWidget);
    await tester.tap(find.text('Continuer'));
    await tester.pump();
    expect(find.text('Supprimer définitivement le compte ?'), findsNothing);
    await tester.tap(find.textContaining('Je comprends'));
    await tester.pump();
    await tester.tap(find.text('Continuer'));
    await tester.pumpAndSettle();
    expect(find.text('Supprimer définitivement le compte ?'), findsOneWidget);
    await tester.enterText(find.byType(TextField), 'SUPP');
    await tester.pump();
    await tester.tap(find.text('Supprimer définitivement mon compte'));
    await tester.pump();
    expect(corps, isNull);
    await tester.enterText(find.byType(TextField), 'SUPPRIMER');
    await tester.pump();
    await tester.tap(find.text('Supprimer définitivement mon compte'));
    await tester.pumpAndSettle();
    expect(corps, {'confirmation': 'SUPPRIMER'});
  });

  testWidgets('assistance : validation, envoi du ticket, succès', (tester) async {
    tester.view.physicalSize = const Size(390, 1600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    Map? corps;
    await tester.pumpWidget(ecran(
      const AssistanceEnDirect(),
      MockClient((r) async {
        corps = jsonDecode(r.body) as Map;
        return _r({'id': 'abcdef1234', 'status': 'open'}, 201);
      }),
    ));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.text('Badge et paiement'));
    await tester.tap(find.text('Badge et paiement'));
    await tester.pump();
    await tester.enterText(find.byType(TextField).at(0), 'Paiement du badge');
    await tester.enterText(find.byType(TextField).at(1), 'Je souhaite vérifier le statut.');
    await tester.enterText(find.byType(TextField).at(2), 'PAY-42');
    await tester.pump();
    await tester.ensureVisible(find.text('Envoyer une demande'));
    await tester.tap(find.text('Envoyer une demande'));
    await tester.pumpAndSettle();
    expect(corps!['category'], 'billing');
    expect(corps!['body'], contains('PAY-42'));
    expect(find.text('Votre demande a été envoyée'), findsOneWidget);
    expect(find.textContaining('ABCDEF12', findRichText: true), findsOneWidget);
  });

  testWidgets('assistance : sujet et description requis', (tester) async {
    tester.view.physicalSize = const Size(390, 1600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    var envois = 0;
    await tester.pumpWidget(ecran(const AssistanceEnDirect(), MockClient((r) async => (envois++, _r({})).$2)));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Envoyer une demande'));
    await tester.pump();
    expect(find.text('Renseignez un sujet.'), findsOneWidget);
    expect(find.text('Décrivez votre demande.'), findsOneWidget);
    expect(envois, 0);
  });

  testWidgets('confidentialité : compte privé et audience des commentaires', (tester) async {
    tester.view.physicalSize = const Size(390, 1600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final envois = <Object?>[];
    await tester.pumpWidget(ecran(
      const ConfidentialiteEnDirect(),
      MockClient((r) async {
        if (r.method == 'PATCH') {
          envois.add(jsonDecode(r.body));
          return _r({'ok': true});
        }
        return _r({'isPrivate': false, 'privacy': {'comment': 'everyone'}, 'notifications': {}});
      }),
    ));
    await tester.pumpAndSettle();
    await tester.tap(find.textContaining('Privé', findRichText: true).first);
    await tester.pumpAndSettle();
    expect(envois.last, {'isPrivate': true});
    await tester.tap(find.textContaining('Commenter mes publications', findRichText: true));
    await tester.pumpAndSettle();
    await tester.tap(find.text('○ Abonnés'));
    await tester.pump();
    await tester.tap(find.text('Enregistrer'));
    await tester.pumpAndSettle();
    expect(envois.last, {'privacy': {'comment': 'followers'}});
  });

  testWidgets('notifications : bascule envoyée, retour en arrière si échec', (tester) async {
    tester.view.physicalSize = const Size(390, 1600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    var echec = false;
    Object? envoi;
    await tester.pumpWidget(ecran(
      const NotificationsEnDirect(),
      MockClient((r) async {
        if (r.method == 'PATCH') {
          envoi = jsonDecode(r.body);
          return echec ? _r({'error': 'non'}, 500) : _r({'ok': true});
        }
        return _r({'notifications': {'likes': true}, 'privacy': {}});
      }),
    ));
    await tester.pumpAndSettle();
    await tester.tap(find.textContaining('J’aime', findRichText: true));
    await tester.pumpAndSettle();
    expect(envoi, {'notifications': {'likes': false}});
    echec = true;
    await tester.tap(find.textContaining('J’aime', findRichText: true));
    await tester.pumpAndSettle();
    expect(envoi, {'notifications': {'likes': true}});
    expect(find.text('Le réglage n’a pas pu être enregistré.'), findsOneWidget);
  });

  testWidgets('favoris : liste de l’API et retrait', (tester) async {
    tester.view.physicalSize = const Size(390, 1600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    Object? retrait;
    await tester.pumpWidget(ecran(
      const FavorisEnDirect(),
      MockClient((r) async {
        if (r.method == 'POST') {
          retrait = jsonDecode(r.body);
          return _r({'status': 'removed'});
        }
        return _r([
          {
            'item_id': 'p1',
            'details': {
              'id': 'p1',
              'content': 'Ce matin à Porto',
              'created_at': '2026-11-20T10:00:00Z',
              'author': {'first_name': 'Claire', 'last_name': 'Martin', 'username': 'claire.photo'},
            },
          },
        ]);
      }),
    ));
    await tester.pumpAndSettle();
    expect(find.text('Ce matin à Porto'), findsOneWidget);
    await tester.tap(find.bySemanticsLabel('Retirer des favoris'));
    await tester.pumpAndSettle();
    expect((retrait as Map)['itemId'], 'p1');
    expect(find.text('Aucun favori'), findsOneWidget);
  });
}
