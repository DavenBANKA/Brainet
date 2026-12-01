import 'dart:convert';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/parametres/badge_en_direct.dart';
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

  testWidgets('sécurité : sessions, déconnexion des autres appareils', (tester) async {
    tester.view.physicalSize = const Size(390, 1200);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    String? revoque;
    await tester.pumpWidget(ecran(
      const SecuriteEnDirect(),
      MockClient((r) async {
        if (r.method == 'POST') {
          revoque = r.url.path;
          return _r({'revoked': 1});
        }
        return _r([
          {'id': 's1', 'device': 'iPhone · iOS', 'current': true, 'lastSeenAt': DateTime.now().toIso8601String()},
          {'id': 's2', 'device': 'Navigateur · Chrome', 'current': false, 'lastSeenAt': '2026-11-01T10:00:00Z'},
        ]);
      }),
    ));
    await tester.pumpAndSettle();
    expect(find.textContaining('Cet appareil', findRichText: true), findsOneWidget);
    await tester.tap(find.textContaining('Déconnecter tous les autres appareils', findRichText: true));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Déconnecter les autres appareils'));
    await tester.pumpAndSettle();
    expect(revoque, '/api/me/sessions/revoke-others');
  });

  testWidgets('mot de passe : actuel incorrect (401) sans fermer la session', (tester) async {
    tester.view.physicalSize = const Size(390, 1200);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final session = Session(
      BrainetApi(client: MockClient((r) async {
        if (r.url.path.endsWith('/change-password')) return _r({'error': 'Le mot de passe actuel est incorrect'}, 401);
        return _r([{'id': 's1', 'device': 'iPhone', 'current': true}]);
      })),
      tokenStore: MemoryTokens(),
    )..user = {'id': 'me', 'first_name': 'Camille'};
    var deconnecte = false;
    session.api.token = 'jeton';
    session.api.onUnauthorized = () => deconnecte = true;
    await tester.pumpWidget(SessionScope(session: session, child: MaterialApp(theme: brainetTheme(Brightness.dark), home: const Scaffold(body: SecuriteEnDirect()))));
    await tester.pumpAndSettle();
    await tester.tap(find.textContaining('Modifier le mot de passe', findRichText: true));
    await tester.pumpAndSettle();
    final champs = find.byType(TextField);
    await tester.enterText(champs.at(0), 'ancien123');
    await tester.enterText(champs.at(1), 'Nouveau123');
    await tester.enterText(champs.at(2), 'Nouveau123');
    await tester.pump();
    await tester.tap(find.text('Enregistrer'));
    await tester.pumpAndSettle();
    expect(find.text('Le mot de passe actuel est incorrect.'), findsOneWidget);
    expect(deconnecte, isFalse);
  });

  testWidgets('informations : profil enregistré, e-mail refusé sans déconnexion', (tester) async {
    tester.view.physicalSize = const Size(390, 1600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    Object? profil;
    var deconnecte = false;
    final session = Session(
      BrainetApi(client: MockClient((r) async {
        if (r.method == 'PATCH') {
          profil = jsonDecode(r.body);
          return _r({'ok': true});
        }
        if (r.url.path.endsWith('/me/email')) return _r({'error': 'Mot de passe incorrect.'}, 401);
        return _r({'id': 'me', 'first_name': 'Camille', 'last_name': 'Martin', 'username': 'camille.m'});
      })),
      tokenStore: MemoryTokens(),
    )..user = {'id': 'me', 'first_name': 'Camille', 'last_name': 'Martin', 'username': 'camille.martin', 'email': 'c@exemple.fr'};
    session.api.token = 'jeton';
    session.api.onUnauthorized = () => deconnecte = true;
    await tester.pumpWidget(SessionScope(session: session, child: MaterialApp(theme: brainetTheme(Brightness.dark), home: const Scaffold(body: InfosEnDirect()))));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField).at(2), 'camille.m');
    await tester.tap(find.text('Enregistrer'));
    await tester.pumpAndSettle();
    expect(profil, {'firstName': 'Camille', 'lastName': 'Martin', 'username': 'camille.m'});
    await tester.enterText(find.byType(TextField).at(3), 'nouvelle@exemple.fr');
    await tester.enterText(find.byType(TextField).at(4), 'faux');
    await tester.tap(find.text('Changer d’adresse'));
    await tester.pumpAndSettle();
    expect(find.text('Mot de passe incorrect.'), findsOneWidget);
    expect(deconnecte, isFalse);
  });

  testWidgets('badge : vente fermée, inscription à la liste d’attente', (tester) async {
    tester.view.physicalSize = const Size(390, 1200);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    var inscrit = false;
    await tester.pumpWidget(ecran(
      const BadgeEnDirect(),
      MockClient((r) async {
        if (r.url.path.endsWith('/status')) return _r({'active': false, 'salesOpen': false});
        if (r.url.path.endsWith('/offers')) return _r({'available': false, 'offers': [], 'providerConfigured': false});
        if (r.url.path.endsWith('/waitlist')) {
          if (r.method == 'POST') inscrit = true;
          return _r({'joined': inscrit});
        }
        return _r({});
      }),
    ));
    await tester.pumpAndSettle();
    expect(find.textContaining('Le badge Brainet sera bientôt disponible.'), findsOneWidget);
    await tester.tap(find.text('Me prévenir à l’ouverture'));
    await tester.pumpAndSettle();
    expect(inscrit, isTrue);
    expect(find.text('Quitter la liste d’attente'), findsOneWidget);
  });

  testWidgets('badge : offres ouvertes, choix puis paiement', (tester) async {
    tester.view.physicalSize = const Size(390, 1200);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    Object? commande;
    await tester.pumpWidget(ecran(
      const BadgeEnDirect(),
      MockClient((r) async {
        if (r.url.path.endsWith('/status')) return _r({'active': false, 'salesOpen': true});
        if (r.url.path.endsWith('/offers')) {
          return _r({
            'available': true,
            'providerConfigured': true,
            'offers': [
              {'code': 'monthly', 'label': 'Mensuel', 'months': 1, 'amount': 2500},
              {'code': 'annual', 'label': 'Annuel', 'months': 12, 'amount': 25000},
            ],
          });
        }
        if (r.url.path.endsWith('/rewards')) return _r([]);
        if (r.url.path.endsWith('/checkout')) {
          commande = jsonDecode(r.body);
          return _r({'checkoutUrl': null}, 201);
        }
        return _r({});
      }),
    ));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Voir les offres'));
    await tester.pumpAndSettle();
    expect(find.text('Annuelle'), findsOneWidget);
    await tester.tap(find.text('Annuelle'));
    await tester.pump();
    await tester.tap(find.text('Continuer'));
    await tester.pumpAndSettle();
    expect(find.textContaining('Aucune remise disponible', findRichText: true), findsOneWidget);
    await tester.tap(find.textContaining('Payer'));
    await tester.pumpAndSettle();
    expect(commande, {'offerCode': 'annual'});
    expect(find.text('Le paiement n’a pas pu être lancé.'), findsOneWidget);
  });
}
