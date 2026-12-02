import 'package:flutter/material.dart';
import '../core/api.dart';
import '../core/session.dart';
import '../ui/widgets.dart';
import 'feed.dart';
import 'invitations.dart';
import 'appels/lives.dart' show LiveSpectateur;
import 'messages/messages_en_direct.dart' show conversationDepuisApi, CommunauteEnDirect, EspaceEnDirect;
import 'profile.dart';

/// Resolve against the authenticated API instead of trusting notification data.
Future<bool> openNotificationTarget(
  BuildContext context,
  Map<String, dynamic> data,
) async {
  final s = SessionScope.of(context);
  final owner = s.id;
  if (s.user == null) return false;
  final id = '${data['resource_id'] ?? ''}';
  final kind = data['resource_type'];
  Widget? screen;
  if (['follow_request', 'collab_invite'].contains(data['type'])) {
    screen = const InvitationsScreen();
  } else if (id.isNotEmpty &&
      ['post', 'collab_post', 'social_post'].contains(kind)) {
    final post = await s.api.get(
      '/api/social/posts/${Uri.encodeComponent(id)}',
      s.identity,
    );
    screen = PostScreen(post: Map<String, dynamic>.from(post));
  } else if (id.isNotEmpty && kind == 'conversation') {
    final conversations = rows(
      await s.api.get('/api/messages/conversations/${s.id}'),
    );
    final matches = conversations.where((row) => '${row['id']}' == id);
    if (matches.isEmpty) {
      throw const ApiException('Cette conversation n’est plus disponible.');
    }
    screen = conversationDepuisApi(context, matches.first);
  } else if (id.isNotEmpty && kind == 'group') {
    // Groupe privé ou communauté : la discussion s'ouvre directement.
    final r = await s.api.get('/api/groups/${Uri.encodeComponent(id)}', s.identity);
    final g = r is Map ? Map<String, dynamic>.from(r['group'] is Map ? r['group'] as Map : r) : <String, dynamic>{'id': id};
    g['id'] ??= id;
    final communaute = data['type'] == 'community_message' || g['type'] == 'public';
    screen = Scaffold(body: communaute ? CommunauteEnDirect(groupe: g) : EspaceEnDirect(groupe: g));
  } else if (id.isNotEmpty && kind == 'live') {
    screen = LiveSpectateur(liveId: id);
  } else if (id.isNotEmpty && ['student', 'user', 'profile'].contains(kind)) {
    screen = ProfileScreen(userId: id);
  }
  if (!context.mounted || s.id != owner || s.user == null) return true;
  if (screen == null) return false;
  await openScreen(context, screen);
  return true;
}
