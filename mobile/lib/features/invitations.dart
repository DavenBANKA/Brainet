import 'package:flutter/material.dart';
import '../core/api.dart';
import '../core/session.dart';
import '../ui/widgets.dart';
import 'media.dart';
import 'profile.dart';

class InvitationsScreen extends StatefulWidget {
  const InvitationsScreen({super.key});
  @override
  State<InvitationsScreen> createState() => _InvitationsScreenState();
}

class _InvitationsScreenState extends State<InvitationsScreen> {
  Future<List<dynamic>>? future;
  final busy = <String>{};
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    future ??= fetch();
  }

  Future<List<dynamic>> fetch() {
    final api = SessionScope.of(context).api;
    return Future.wait([
      api.get('/api/member/follow-requests'),
      api.get('/api/social/collab/pending'),
    ]);
  }

  void reload() => setState(() => future = fetch());
  Future<void> decide(
    Map<String, dynamic> item,
    bool accept,
    bool collaboration,
  ) async {
    final id = '${item['id']}';
    if (busy.contains(id)) return;
    setState(() => busy.add(id));
    final s = SessionScope.of(context);
    try {
      await s.api.post(
        collaboration
            ? '/api/social/posts/$id/collab/respond'
            : '/api/member/follow-requests/$id',
        collaboration
            ? {'userId': s.id, 'response': accept ? 'accepted' : 'refused'}
            : {'accept': accept},
      );
      if (mounted) {
        showMessage(
          context,
          accept ? 'Invitation acceptée' : 'Invitation refusée',
        );
        reload();
      }
    } catch (e) {
      if (mounted) showError(context, e);
    } finally {
      if (mounted) setState(() => busy.remove(id));
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Demandes et invitations')),
    body: AsyncPanel(
      future: future!,
      retry: reload,
      builder: (data) {
        final follows = rows(data[0]), collaborations = rows(data[1]);
        if (follows.isEmpty && collaborations.isEmpty) {
          return const EmptyState(
            title: 'Aucune demande en attente',
            message: 'Retrouvez ici vos demandes de suivi et de collaboration.',
          );
        }
        return ListView(
          padding: const EdgeInsets.all(16),
          children: [
            if (follows.isNotEmpty)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 12),
                child: Text(
                  'Demandes de suivi',
                  style: TextStyle(fontSize: 20, fontWeight: FontWeight.w600),
                ),
              ),
            ...follows.map((item) {
              final profile = Map<String, dynamic>.from(item['profile'] ?? {});
              return Column(
                children: [
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: Avatar(
                      name: displayName(profile),
                      url: profile['avatar_url'],
                    ),
                    title: Text(displayName(profile)),
                    subtitle: const Text('Souhaite suivre votre compte privé'),
                    onTap: () => openScreen(
                      context,
                      ProfileScreen(userId: '${item['follower_id']}'),
                    ),
                  ),
                  actions(item, false),
                  const Divider(height: 32),
                ],
              );
            }),
            if (collaborations.isNotEmpty)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 12),
                child: Text(
                  'Collaborations',
                  style: TextStyle(fontSize: 20, fontWeight: FontWeight.w600),
                ),
              ),
            ...collaborations.map(
              (item) => Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${item['collabData']?['emitter']?['name'] ?? 'Un membre'} vous invite',
                    style: const TextStyle(fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 8),
                  Text('${item['content'] ?? ''}'),
                  const SizedBox(height: 12),
                  MediaView(source: item['media_url'], type: 'collab'),
                  const SizedBox(height: 12),
                  Text('Rôle : ${item['myRole'] ?? 'invité'}'),
                  const SizedBox(height: 12),
                  actions(item, true),
                  const Divider(height: 32),
                ],
              ),
            ),
          ],
        );
      },
    ),
  );
  Widget actions(Map<String, dynamic> item, bool collaboration) => Row(
    children: [
      Expanded(
        child: OutlinedButton(
          onPressed: busy.contains('${item['id']}')
              ? null
              : () => decide(item, false, collaboration),
          child: const Text('Refuser'),
        ),
      ),
      const SizedBox(width: 12),
      Expanded(
        child: FilledButton(
          onPressed: busy.contains('${item['id']}')
              ? null
              : () => decide(item, true, collaboration),
          child: const Text('Accepter'),
        ),
      ),
    ],
  );
}
