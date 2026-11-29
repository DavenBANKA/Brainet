import 'dart:convert';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/messages/messages_en_direct.dart';
import 'package:brainet_app/features/messages/reglages_espace.dart';
import 'package:brainet_app/features/messages/messages_screen.dart' show BoutonIcone;
import 'package:brainet_app/ui/theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'widget_test.dart' show MemoryTokens;

http.Response _r(Object corps, [int code = 200]) =>
    http.Response.bytes(utf8.encode(jsonEncode(corps)), code, headers: {'content-type': 'application/json; charset=utf-8'});

final messagesExternes = <Map<String, dynamic>>[];

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));
  setUpAll(() async {
    await (FontLoader('Inter')..addFont(rootBundle.load('assets/fonts/Inter.ttf'))).load();
  });

  Future<List<String>> monter(WidgetTester tester, Widget ecran, {Map<String, Object> Function(http.Request)? reponses}) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final appels = <String>[];
    final messages = messagesExternes..clear();
    messages.addAll(<Map<String, dynamic>>[
      {'id': 'm1', 'sender_id': 'leo', 'content': 'On se retrouve à 18 h ?', 'media_type': 'text', 'created_at': '2026-11-20T10:00:00Z'},
    ]);
    await tester.pumpWidget(SessionScope(
      session: Session(BrainetApi(client: MockClient((r) async {
        appels.add('${r.method} ${r.url.path}${r.method == 'POST' || r.method == 'PATCH' ? ' ${r.body}' : ''}');
        final p = r.url.path;
        if (p == '/api/messages/conversations/me') {
          return _r([
            {
              'id': 'c1',
              'otherParticipant': {'id': 'leo', 'first_name': 'Léo', 'last_name': 'Dubois', 'username': 'leo'},
              'lastMessage': {'content': 'On se retrouve à 18 h ?', 'media_type': 'text', 'created_at': '2026-11-20T10:00:00Z'},
            },
          ]);
        }
        if (p == '/api/messages/messages/c1') return _r(messages);
        if (p == '/api/messages/messages' && r.method == 'POST') {
          final b = jsonDecode(r.body) as Map<String, dynamic>;
          messages.add({'id': 'm2', 'sender_id': 'me', 'content': b['content'], 'media_type': 'text', 'created_at': '2026-11-20T10:05:00Z'});
          return _r({'ok': true}, 201);
        }
        if (p == '/api/students/me/groups') {
          return _r([
            {'group': {'id': 'g1', 'name': 'Atelier photo', 'type': 'closed', 'description': 'Sorties du samedi'}},
            {'group': {'id': 'g2', 'name': 'Passion céramique', 'type': 'open', 'description': 'Tour et émaux'}},
          ]);
        }
        if (p == '/api/students/groups/public') return _r([{'id': 'g3', 'name': 'Jardins urbains', 'description': 'Potagers en ville'}]);
        if (p == '/api/groups/g9' && r.method == 'GET') return _r({'id': 'g9', 'name': 'Atelier', 'myRole': 'owner', 'membersCount': 3, 'joinPolicy': 'open', 'rules': ['Bienveillance']});
        if (p == '/api/groups/g9' && r.method == 'PATCH') return _r(jsonDecode(r.body) as Map<String, dynamic>);
        if (p == '/api/groups/g2') return _r({'id': 'g2', 'name': 'Passion céramique', 'type': 'public', 'myRole': 'member', 'membersCount': 12, 'rules': ['Bienveillance']});
        if (p == '/api/students/me/groups/g2/feed' && r.method == 'GET') {
          return _r([
            {'id': 'p9', 'author_id': 'ines', 'content': 'Les pièces du week-end', 'created_at': '2026-11-20T09:00:00Z', 'student_author': {'first_name': 'Inès', 'last_name': 'Morel'}},
          ]);
        }
        if (p == '/api/students/me/groups/g1/feed') {
          return _r([
            {'id': 'p1', 'author_id': 'claire', 'content': 'Rendez-vous au port', 'created_at': '2026-11-20T09:00:00Z', 'student_author': {'first_name': 'Claire', 'last_name': 'Martin'}},
          ]);
        }
        return _r({'ok': true});
      })), tokenStore: MemoryTokens())
        ..user = {'id': 'me', 'first_name': 'Camille'},
      child: MaterialApp(theme: brainetTheme(Brightness.dark), home: Scaffold(body: ecran)),
    ));
    await tester.pumpAndSettle();
    return appels;
  }

  testWidgets('Hub → conversation : lecture et envoi d’un message', (tester) async {
    final appels = await monter(tester, const MessagesEnDirect());
    expect(find.text('Léo Dubois'), findsWidgets);
    await tester.tap(find.text('Léo Dubois').last);
    await tester.pumpAndSettle();
    expect(find.text('On se retrouve à 18 h ?'), findsOneWidget);
    await tester.enterText(find.byType(TextField), 'J’y serai');
    await tester.pump();
    await tester.tap(find.bySemanticsLabel('Envoyer'));
    await tester.pumpAndSettle();
    expect(appels.where((a) => a.startsWith('POST /api/messages/messages ')).single, contains('J’y serai'));
    expect(find.text('J’y serai'), findsOneWidget);
    // Temps réel : un message reçu apparaît sans rafraîchir.
    messagesExternes.add({'id': 'm3', 'sender_id': 'leo', 'content': 'Parfait, à tout à l’heure', 'media_type': 'text', 'created_at': '2026-11-20T10:06:00Z'});
    SessionScope.of(tester.element(find.byType(ConversationEnDirect))).tempsReel.emettre('message:new', {'conversationId': 'c1'});
    await tester.pumpAndSettle();
    expect(find.text('Parfait, à tout à l’heure'), findsOneWidget);
  });

  testWidgets('Groupes privés et communautés', (tester) async {
    final appels = await monter(tester, const GroupesEnDirect());
    expect(find.text('Atelier photo'), findsOneWidget);
    expect(find.text('Passion céramique'), findsNothing);
    await tester.tap(find.text('Atelier photo'));
    await tester.pumpAndSettle();
    expect(find.text('Rendez-vous au port'), findsOneWidget);
    await tester.enterText(find.byType(TextField), 'Je viens');
    await tester.pump();
    await tester.tap(find.bySemanticsLabel('Envoyer'));
    await tester.pumpAndSettle();
    expect(appels, contains('POST /api/students/me/groups/g1/feed {"content":"Je viens"}'));
  });

  testWidgets('Communautés : mes espaces, découvrir, rejoindre', (tester) async {
    final appels = await monter(tester, const CommunautesEnDirect());
    expect(find.text('Passion céramique'), findsOneWidget);
    await tester.tap(find.text('Découvrir'));
    await tester.pumpAndSettle();
    expect(find.text('Jardins urbains'), findsOneWidget);
    await tester.tap(find.text('Rejoindre'));
    await tester.pumpAndSettle();
    expect(appels.any((a) => a.startsWith('POST /api/groups/g3/join')), isTrue);
    expect(find.text('Voir'), findsOneWidget);
    await tester.tap(find.text('Mes communautés'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Passion céramique'));
    await tester.pumpAndSettle();
    expect(find.text('Les pièces du week-end'), findsOneWidget);
    expect(find.text('12 membres'), findsOneWidget);
    await tester.tap(find.bySemanticsLabel('Publier'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), 'Nouvelle fournée');
    await tester.tap(find.text('Publier'));
    await tester.pumpAndSettle();
    expect(appels, contains('POST /api/students/me/groups/g2/feed {"content":"Nouvelle fournée"}'));
  });

  testWidgets('Paramètres d’une communauté : modifier, ajouter une règle, enregistrer', (tester) async {
    final appels = await monter(tester, const ReglagesEspaceEnDirect(groupeId: 'g9'));
    expect(find.text('Paramètres communauté'), findsOneWidget);
    await tester.enterText(find.byType(TextField).first, 'Atelier céramique');
    await tester.pump();
    await tester.scrollUntilVisible(find.text('Règle 1'), 300, scrollable: find.byType(Scrollable).first);
    await tester.pumpAndSettle();
    await tester.tap(find.byWidgetPredicate((w) => w is BoutonIcone && w.libelle == 'Supprimer la règle'));
    await tester.pump();
    await tester.tap(find.text('Enregistrer'));
    await tester.pumpAndSettle();
    final patch = appels.singleWhere((a) => a.startsWith('PATCH /api/groups/g9'));
    expect(patch, contains('"name":"Atelier céramique"'));
    expect(patch, contains('"rules":[]'));
    await tester.scrollUntilVisible(find.text('Les paramètres de la communauté ont été enregistrés.'), -300, scrollable: find.byType(Scrollable).first);
    expect(find.text('Les paramètres de la communauté ont été enregistrés.'), findsOneWidget);
  });
}
