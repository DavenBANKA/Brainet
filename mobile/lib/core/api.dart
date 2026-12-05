import 'package:flutter/foundation.dart';
import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';
import 'package:http/http.dart' as http;

import 'ntn_algos.dart' show decompresserAvecDictionnaire, dictionnaireId;
import 'package:http_parser/http_parser.dart';

class ApiException implements Exception {
  final String message;
  final int status;
  const ApiException(this.message, [this.status = 0]);
  @override
  String toString() => message;
}

/// API URLs are configuration, never credentials. Tests inject a real HTTP
/// transport against the isolated local fixture server.
/// API de production dans les builds publiés, serveur local en développement ;
/// --dart-define=API_BASE_URL=… remplace les deux.
String _urlParDefaut() {
  const choisi = String.fromEnvironment('API_BASE_URL');
  if (choisi.isNotEmpty) return choisi;
  return kReleaseMode ? 'https://api.horyzonshq.tech' : 'http://localhost:8080';
}

class YannApi {
  final String baseUrl;
  final http.Client client;

  /// Dictionnaire de compression NTN (assets/ntn/dictionnaire-v1.txt), chargé par Ntn.
  List<int>? dictionnaire;

  /// Dernières réponses GET avec leur ETag (LRU, 160 entrées, 512 Ko max chacune).
  final Map<String, ({String etag, List<int> corps})> _etags = {};
  String? token;
  Future<String?> Function()? refreshToken;
  void Function()? onUnauthorized;
  YannApi({String? baseUrl, http.Client? client})
    : baseUrl =
          (baseUrl ?? _urlParDefaut()).replaceFirst(RegExp(r'/$'), ''),
      client = client ?? http.Client();

  Uri uri(String path, [Map<String, dynamic>? query]) =>
      Uri.parse('$baseUrl$path').replace(
        queryParameters: query?.map((key, value) => MapEntry(key, '$value')),
      );

  Future<dynamic> request(
    String method,
    String path, {
    Map<String, dynamic>? query,
    Object? body,
  }) async {
    if (refreshToken != null) token = await refreshToken!();
    final adresse = uri(path, query);
    final req = http.Request(method, adresse);
    req.headers['Accept'] = 'application/json';
    if (token != null) req.headers['Authorization'] = 'Bearer $token';
    if (body != null) {
      req.headers['Content-Type'] = 'application/json';
      req.body = jsonEncode(body);
    }
    // ETag : une lecture déjà vue ne coûte qu'un « 304 », quelques octets.
    // Compression à dictionnaire pour les réponses NTN (en plus de gzip).
    if (dictionnaire != null && (path.startsWith('/api/ntn/') || query?['forme'] == 'ntn')) req.headers['X-NTN-Dict'] = dictionnaireId;
    final cle = method == 'GET' ? '${token.hashCode}|$adresse' : null;
    final connu = cle == null ? null : _etags[cle];
    if (connu != null) req.headers['If-None-Match'] = connu.etag;
    try {
      var response = await http.Response.fromStream(
        await client.send(req).timeout(const Duration(seconds: 25)),
      );
      final dict = dictionnaire;
      if (dict != null && response.headers['x-ntn-dict'] == dictionnaireId && response.statusCode < 300) {
        response = http.Response.bytes(
          utf8.encode(decompresserAvecDictionnaire(response.bodyBytes, dict)),
          response.statusCode,
          headers: {...response.headers, 'content-type': 'application/json; charset=utf-8'},
        );
      }
      if (response.statusCode == 304 && connu != null) {
        _etags.remove(cle);
        _etags[cle!] = connu; // remis en tête (plus récemment utilisé)
        response = http.Response.bytes(connu.corps, 200, headers: response.headers);
      } else if (cle != null) {
        final etag = response.headers['etag'];
        if (response.statusCode == 200 && etag != null && response.bodyBytes.length <= 512 * 1024) {
          _etags.remove(cle);
          _etags[cle] = (etag: etag, corps: response.bodyBytes);
          while (_etags.length > 160) {
            _etags.remove(_etags.keys.first);
          }
        }
      }
      if (method != 'GET' && (response.statusCode >= 200 && response.statusCode < 300)) {
        // Une écriture peut changer n'importe quelle lecture : on repart à neuf.
        _etags.clear();
      }
      return decode(response, path);
    } on TimeoutException {
      throw const ApiException(
        'Le serveur met trop de temps à répondre. Réessayez.',
      );
    } on http.ClientException {
      throw const ApiException(
        'Connexion impossible. Vérifiez votre connexion et réessayez.',
      );
    }
  }

  /// [chemin] : un 401 sur une vérification de mot de passe (mot de passe actuel faux)
  /// ne ferme pas la session.
  dynamic decode(http.Response response, [String? chemin]) {
    dynamic data;
    try {
      data = response.body.isEmpty
          ? null
          : jsonDecode(utf8.decode(response.bodyBytes));
    } on FormatException {
      throw ApiException('Réponse du serveur invalide.', response.statusCode);
    }
    if (response.statusCode < 200 || response.statusCode >= 300) {
      final verificationMotDePasse = chemin != null && (chemin.endsWith('/change-password') || chemin.endsWith('/me/email'));
      if (token != null &&
          !verificationMotDePasse &&
          (response.statusCode == 401 ||
              (response.statusCode == 403 &&
                  data is Map &&
                  '${data['error']}'.contains('Token invalide')))) {
        onUnauthorized?.call();
      }
      throw ApiException(
        data is Map
            ? '${data['error'] ?? data['message'] ?? 'Action impossible.'}'
            : 'Action impossible.',
        response.statusCode,
      );
    }
    return data;
  }

  Future<dynamic> get(String path, [Map<String, dynamic>? query]) =>
      request('GET', path, query: query);
  Future<dynamic> post(String path, [Object? body]) =>
      request('POST', path, body: body);
  Future<dynamic> put(String path, Object body) =>
      request('PUT', path, body: body);
  Future<dynamic> patch(String path, Object body) =>
      request('PATCH', path, body: body);
  Future<dynamic> delete(String path, [Map<String, dynamic>? query, Object? body]) =>
      request('DELETE', path, query: query, body: body);

  Future<Map<String, dynamic>> upload(
    Uint8List bytes,
    String filename, {
    String type = 'post',
    String? mime,
    Map<String, String> fields = const {},
    void Function(double)? progression,
  }) async {
    if (refreshToken != null) token = await refreshToken!();
    final route = type == 'avatar'
        ? 'avatar'
        : type == 'audio'
        ? 'audio'
        : 'media';
    final req = _EnvoiSuivi('POST', uri('/api/upload/$route'), progression);
    if (token != null) req.headers['Authorization'] = 'Bearer $token';
    req.fields.addAll(fields);
    final extension = filename.split('.').last.toLowerCase();
    final contentType =
        mime ??
        switch (extension) {
          'jpg' || 'jpeg' => 'image/jpeg',
          'png' => 'image/png',
          'webp' => 'image/webp',
          'mp4' => 'video/mp4',
          'mov' => 'video/quicktime',
          'm4a' => 'audio/mp4',
          'wav' => 'audio/wav',
          'webm' => type == 'audio' ? 'audio/webm' : 'video/webm',
          _ => 'application/octet-stream',
        };
    req.files.add(
      http.MultipartFile.fromBytes(
        route == 'avatar' ? 'avatar' : 'file',
        bytes,
        filename: filename,
        contentType: MediaType.parse(contentType),
      ),
    );
    try {
      final response = await http.Response.fromStream(
        await client.send(req).timeout(const Duration(minutes: 3)),
      );
      return Map<String, dynamic>.from(decode(response) as Map);
    } on TimeoutException {
      throw const ApiException(
        'Le transfert a expiré. Votre brouillon est conservé.',
      );
    } on http.ClientException {
      throw const ApiException('Transfert interrompu. Réessayez.');
    }
  }

  /// Adresse absolue d'un média (« uploads/x.mp4 » comme « /uploads/x.mp4 »).
  String mediaUrl(String value) {
    final v = value.trim();
    if (v.isEmpty || RegExp(r'^(https?:|data:|blob:|file:|content:)').hasMatch(v)) return v;
    return '$baseUrl${v.startsWith('/') ? '' : '/'}$v';
  }
  void close() => client.close();
}

List<Map<String, dynamic>> rows(dynamic data, [String? key]) {
  final value = key == null ? data : (data is Map ? data[key] : null);
  return value is List
      ? value.whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList()
      : [];
}

String displayName(Map<String, dynamic> data) =>
    '${data['name'] ?? data['displayName'] ?? [data['first_name'] ?? data['firstName'], data['last_name'] ?? data['lastName']].where((v) => v != null && '$v'.isNotEmpty).join(' ')}'
        .trim();

/// Envoi multipart qui signale sa progression (0 → 1) octet par octet.
class _EnvoiSuivi extends http.MultipartRequest {
  _EnvoiSuivi(super.method, super.url, this.progression);
  final void Function(double)? progression;

  @override
  http.ByteStream finalize() {
    final flux = super.finalize();
    final p = progression;
    if (p == null) return flux;
    final total = contentLength;
    var envoye = 0;
    return http.ByteStream(flux.transform(StreamTransformer<List<int>, List<int>>.fromHandlers(handleData: (d, sink) {
      envoye += d.length;
      if (total > 0) p((envoye / total).clamp(0, 1).toDouble());
      sink.add(d);
    })));
  }
}
