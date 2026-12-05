// 07A — envoi commun des créations (publication, carrousel, Reel, Moment)
// et dialogue d'abandon affiché quand on quitte une création modifiée.
import 'dart:convert';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../../core/session.dart';
import '../../ui/envoi_publication.dart';
import '../../ui/tokens.dart';
import '../profil/personnes.dart' show PersonneVue;
import 'abandon.dart' show DialogueAbandon;

/// Téléverse les fichiers (/api/upload) puis crée le contenu :
/// /api/social/posts, ou /api/social/collab s'il y a des collaborateurs
/// (rôle « invité » : coauteurs après acceptation).
/// Retouches d'une vidéo choisies avant la publication (appliquées par le serveur).
class RetoucheVideo {
  /// Son coupé.
  bool muet = false;
  /// Passage gardé (secondes) ; null = du début / jusqu'à la fin.
  double? debut, fin;
  /// Image de couverture choisie dans la galerie (sinon une image de la vidéo).
  Uint8List? couverture;
  String couvertureNom = 'couverture.jpg';

  Map<String, String> get champs => {
        if (muet) 'muet': '1',
        if (debut != null && debut! > 0) 'debut': debut!.toStringAsFixed(2),
        if (fin != null) 'fin': fin!.toStringAsFixed(2),
      };
}

Future<void> publierCreation(
  Session s, {
  required String format,
  List<XFile> fichiers = const [],
  String legende = '',
  String? lieu,
  List<PersonneVue> collaborateurs = const [],
  RetoucheVideo? retouche,
}) async {
  final libelle = switch (format) {
    'reel' => 'Reel',
    'moment' => 'Moment',
    'text' => 'Mémo',
    _ => 'Publication',
  };
  final octets = [for (final f in fichiers) await f.readAsBytes()];
  final apercu = fichiers.isNotEmpty && '${fichiers.first.mimeType ?? fichiers.first.name}'.contains(RegExp(r'image|\.(jpe?g|png|webp|heic)$', caseSensitive: false)) ? octets.first : null;
  await EnvoiPublication.instance.suivre(libelle, miniature: apercu, (avance) async {
    final total = octets.fold<int>(0, (a, b) => a + b.length);
    var faits = 0;
    final parts = <Map<String, dynamic>>[];
    for (final (i, f) in fichiers.indexed) {
      final taille = octets[i].length;
      final r = await s.api.upload(octets[i], f.name, mime: f.mimeType, fields: retouche?.champs ?? const {}, progression: (p) {
        if (total > 0) avance(0.92 * (faits + p * taille) / total);
      });
      faits += taille;
      parts.add({'type': r['type'], 'mediaType': r['type'], 'mediaUrl': r['url'], 'filename': f.name, 'content': ''});
    }
    String? couverture;
    final c = retouche?.couverture;
    if (c != null) {
      try {
        couverture = '${(await s.api.upload(c, retouche!.couvertureNom, mime: 'image/jpeg'))['url']}';
      } catch (_) {}
    }
    avance(0.95);
    final album = parts.length > 1;
    final type = switch (format) {
      'reel' => 'reel',
      'moment' => 'moment',
      _ => album ? 'album' : (parts.isEmpty ? 'text' : parts.first['mediaType'] ?? 'image'),
    };
    // Même format que le site : collaborateurs, mémo et durée du Moment dans « extra ».
    final hashtags = {for (final m in RegExp(r'#([\p{L}\p{N}_]{2,40})', unicode: true).allMatches(legende)) m.group(1)!.toLowerCase()}.toList();
    await s.api.post('/api/social/posts', {
      'authorId': s.id,
      'authorType': s.role,
      'content': legende.trim(),
      'mediaType': type,
      'mediaUrl': album ? jsonEncode({'slides': parts, 'coverIndex': 0}) : (parts.isEmpty ? null : parts.first['mediaUrl']),
      if (lieu != null && lieu.trim().isNotEmpty) 'location': lieu.trim(),
      'coverUrl': ?couverture,
      'extra': {
        if (format == 'text') 'memo': true,
        if (format == 'moment') 'expiresAt': DateTime.now().toUtc().add(const Duration(hours: 24)).toIso8601String(),
        if (collaborateurs.isNotEmpty) 'collaborators': [for (final p in collaborateurs) p.id],
        if (hashtags.isNotEmpty) 'hashtags': hashtags,
      },
    });
  });
  await s.clearDraft('creation-en-cours');
}

/// Dialogue « Abandonner cette création ? ». Renvoie true si l'on peut quitter
/// (brouillon enregistré ou abandon) ; false pour continuer à modifier.
Future<bool> confirmerAbandon(BuildContext context, {required Map<String, dynamic> brouillon}) async {
  final s = SessionScope.of(context);
  final choix = await showGeneralDialog<String>(
    context: context,
    barrierDismissible: true,
    barrierLabel: 'Fermer',
    barrierColor: YannColors.mediaNoir.withValues(alpha: 0.6),
    pageBuilder: (ctx, _, _) => Material(
      type: MaterialType.transparency,
      child: SafeArea(
        child: Align(
          alignment: Alignment.bottomCenter,
          child: DialogueAbandon(
            onContinuer: () => Navigator.pop(ctx, 'continuer'),
            onBrouillon: () => Navigator.pop(ctx, 'brouillon'),
            onAbandonner: () => Navigator.pop(ctx, 'abandonner'),
          ),
        ),
      ),
    ),
  );
  switch (choix) {
    case 'brouillon':
      final id = '${brouillon['draftId'] ?? DateTime.now().microsecondsSinceEpoch}';
      await s.updateCreation(id, {...brouillon, 'draftId': id, 'updatedAt': DateTime.now().toIso8601String()});
      return true;
    case 'abandonner':
      return true;
    default:
      return false;
  }
}

/// Enveloppe d'éditeur : intercepte le retour si [modifie] et propose l'abandon.
class GardeAbandon extends StatelessWidget {
  const GardeAbandon({super.key, required this.modifie, required this.brouillon, required this.child});
  final bool modifie;
  final Map<String, dynamic> Function() brouillon;
  final Widget child;
  @override
  Widget build(BuildContext context) => PopScope(
        canPop: !modifie,
        onPopInvokedWithResult: (fait, _) async {
          if (fait) return;
          final nav = Navigator.of(context);
          if (await confirmerAbandon(context, brouillon: brouillon())) nav.pop();
        },
        child: child,
      );
}
