// 07A — envoi commun des créations (publication, carrousel, Reel, Moment)
// et dialogue d'abandon affiché quand on quitte une création modifiée.
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../../core/session.dart';
import '../../ui/tokens.dart';
import '../profil/personnes.dart' show PersonneVue;
import 'abandon.dart' show DialogueAbandon;

/// Téléverse les fichiers (/api/upload) puis crée le contenu :
/// /api/social/posts, ou /api/social/collab s'il y a des collaborateurs
/// (rôle « invité » : coauteurs après acceptation).
Future<void> publierCreation(
  Session s, {
  required String format,
  List<XFile> fichiers = const [],
  String legende = '',
  String? lieu,
  List<PersonneVue> collaborateurs = const [],
}) async {
  final parts = <Map<String, dynamic>>[];
  for (final f in fichiers) {
    final r = await s.api.upload(await f.readAsBytes(), f.name, mime: f.mimeType);
    parts.add({'type': r['type'], 'mediaType': r['type'], 'mediaUrl': r['url'], 'filename': f.name, 'content': ''});
  }
  final album = parts.length > 1;
  final type = switch (format) {
    'reel' => 'reel',
    'moment' => 'moment',
    _ => album ? 'album' : (parts.isEmpty ? 'text' : parts.first['mediaType'] ?? 'image'),
  };
  await s.api.post(collaborateurs.isEmpty ? '/api/social/posts' : '/api/social/collab', {
    'authorId': s.id,
    'authorType': s.role,
    'content': legende.trim(),
    'mediaType': type,
    'mediaUrl': album ? jsonEncode({'slides': parts, 'coverIndex': 0}) : (parts.isEmpty ? null : parts.first['mediaUrl']),
    'location': ?lieu,
    if (collaborateurs.isNotEmpty) 'collaborators': [for (final p in collaborateurs) {'id': p.id, 'type': 'student', 'role': 'invité'}],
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
    barrierColor: BrainetColors.mediaNoir.withValues(alpha: 0.6),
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
