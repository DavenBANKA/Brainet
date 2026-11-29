import 'package:flutter_test/flutter_test.dart';
import 'package:yann_app/core/api.dart';
import 'package:yann_app/core/session.dart';

Session avec(Map<String, dynamic> user) => Session(YannApi(baseUrl: 'http://test'))
  ..user = user
  ..role = 'student';

void main() {
  test('compte neuf (sans pseudo) : parcours d’accueil', () {
    expect(avec({'id': 'u1', 'settings': {}}).needsOnboarding, isTrue);
  });
  test('compte créé sur le site (pseudo, sans drapeau) : entrée directe', () {
    expect(avec({'id': 'u1', 'settings': {'username': 'daven'}}).needsOnboarding, isFalse);
    expect(avec({'id': 'u1', 'username': 'daven', 'settings': null}).needsOnboarding, isFalse);
  });
  test('parcours terminé : entrée directe', () {
    expect(avec({'id': 'u1', 'settings': {'onboarding_completed': true}}).needsOnboarding, isFalse);
    expect(avec({'id': 'u1', 'onboarding_completed': true}).needsOnboarding, isFalse);
  });
}
