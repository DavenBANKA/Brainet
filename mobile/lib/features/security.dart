import 'package:flutter/material.dart';
import '../core/api.dart';
import '../core/session.dart';
import '../ui/widgets.dart';
import 'feed.dart' show relativeTime;
import 'settings.dart' show PasswordScreen;

class SecurityScreen extends StatefulWidget {
  const SecurityScreen({super.key});
  @override
  State<SecurityScreen> createState() => _SecurityScreenState();
}

class _SecurityScreenState extends State<SecurityScreen> {
  Future<dynamic>? future;
  bool busy = false;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    future ??= fetch();
  }

  Future<dynamic> fetch() =>
      SessionScope.of(context).api.get('/api/member/sessions');
  void reload() => setState(() => future = fetch());
  Future<void> revoke([String? id]) async {
    if (!await confirm(
      context,
      'Déconnecter ${id == null ? 'les autres appareils' : 'cet appareil'} ?',
      'Une nouvelle connexion sera nécessaire sur les appareils concernés.',
    )) {
      return;
    }
    if (!mounted) return;
    setState(() => busy = true);
    try {
      final api = SessionScope.of(context).api;
      if (id == null) {
        await api.post('/api/member/sessions/revoke-others', {});
      } else {
        await api.delete('/api/member/sessions/$id');
      }
      if (mounted) {
        showMessage(context, 'Sessions déconnectées');
        reload();
      }
    } catch (e) {
      if (mounted) showError(context, e);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final hasPassword = SessionScope.of(context).user?['hasPassword'] != false;
    return Scaffold(
      appBar: AppBar(title: const Text('Sécurité')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: const Icon(Icons.lock_outline),
            title: const Text('Mot de passe'),
            subtitle: Text(
              hasPassword
                  ? 'Modifier votre mot de passe'
                  : 'Votre connexion est gérée par Google',
            ),
            trailing: hasPassword ? const Icon(Icons.chevron_right) : null,
            onTap: hasPassword
                ? () => openScreen(context, const PasswordScreen())
                : null,
          ),
          const Divider(),
          const SizedBox(height: 24),
          const Text(
            'Sessions actives',
            style: TextStyle(fontSize: 22, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 8),
          const Text(
            'Consultez les appareils connectés à votre compte.',
            style: TextStyle(color: Color(0xffa3a3a3)),
          ),
          const SizedBox(height: 20),
          AsyncPanel(
            future: future!,
            retry: reload,
            builder: (data) {
              final sessions = rows(data);
              return Column(
                children: [
                  ...sessions.map(
                    (item) => ListTile(
                      contentPadding: EdgeInsets.zero,
                      leading: const Icon(Icons.devices_outlined),
                      title: Text(
                        '${item['device'] ?? 'Application Brainet'}',
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 13),
                      ),
                      subtitle: Text(
                        item['current'] == true
                            ? 'Cet appareil'
                            : 'Dernière activité ${relativeTime(item['last_seen_at'])}',
                      ),
                      trailing: item['current'] == true
                          ? const Icon(Icons.check_circle_outline, size: 20)
                          : IconButton(
                              tooltip: 'Déconnecter cet appareil',
                              onPressed: busy
                                  ? null
                                  : () => revoke('${item['id']}'),
                              icon: const Icon(Icons.logout),
                            ),
                    ),
                  ),
                  const SizedBox(height: 24),
                  OutlinedButton(
                    onPressed:
                        busy ||
                            sessions.where((s) => s['current'] != true).isEmpty
                        ? null
                        : revoke,
                    child: const Text('Déconnecter les autres appareils'),
                  ),
                ],
              );
            },
          ),
        ],
      ),
    );
  }
}
