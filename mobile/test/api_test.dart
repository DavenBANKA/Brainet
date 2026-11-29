import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:brainet_app/core/api.dart';

void main() {
  test('API encodes query and sends bearer token and JSON', () async {
    final api = BrainetApi(
      baseUrl: 'http://localhost:8080/',
      client: MockClient((r) async {
        expect(r.headers['Authorization'], 'Bearer verified-token');
        expect(jsonDecode(r.body), {'content': 'Bonjour été'});
        expect(r.url.toString(), 'http://localhost:8080/api/posts');
        return http.Response('{"id":"post-1"}', 201);
      }),
    )..token = 'verified-token';
    expect(
      (await api.post('/api/posts', {'content': 'Bonjour été'}))['id'],
      'post-1',
    );
    expect(
      api.uri('/search', {'q': 'photo & art'}).queryParameters['q'],
      'photo & art',
    );
  });
  test('401 invalidates a session; a forbidden action does not', () async {
    var invalidations = 0, status = 401;
    final api =
        BrainetApi(
            client: MockClient(
              (r) async => http.Response('{"error":"Denied"}', status),
            ),
          )
          ..token = 'old'
          ..onUnauthorized = () {
            invalidations++;
          };
    await expectLater(
      api.get('/private'),
      throwsA(isA<ApiException>().having((e) => e.status, 'status', 401)),
    );
    status = 403;
    await expectLater(api.get('/private'), throwsA(isA<ApiException>()));
    expect(invalidations, 1);
  });
  test('invalid response is surfaced instead of empty success', () async {
    final api = BrainetApi(
      client: MockClient((r) async => http.Response('<html>Error</html>', 502)),
    );
    await expectLater(api.get('/feed'), throwsA(isA<ApiException>()));
  });
}
