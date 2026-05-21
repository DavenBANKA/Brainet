// Test minimal — l'app ne charge pas la WebView en test (pas de plateforme).
// On vérifie juste que les constantes principales se compilent.
import 'package:flutter_test/flutter_test.dart';

import 'package:brainet/flavors.dart';

void main() {
  test('Flavor enum exposes dev and prod', () {
    expect(Flavor.values.length, 2);
    expect(Flavor.values.map((e) => e.name).toList(), ['dev', 'prod']);
  });

  test('Flavor.prod baseUrl points to lebrainet.com', () {
    F.appFlavor = Flavor.prod;
    expect(F.baseUrl, 'https://www.lebrainet.com');
    expect(F.internalHosts, contains('lebrainet.com'));
  });
}
