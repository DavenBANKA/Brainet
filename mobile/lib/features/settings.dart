import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:share_plus/share_plus.dart';
import '../core/api.dart';
import '../core/session.dart';
import '../ui/widgets.dart';
import 'auth.dart';
import 'feed.dart';
import 'profile.dart';
import 'invitations.dart';
import 'security.dart';
import 'notification_target.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final s = SessionScope.of(context);
    return Scaffold(
      appBar: AppBar(title: const Text('Paramètres')),
      body: ListView(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        children: [
          _heading('Compte'),
          _entry(
            context,
            'Informations personnelles',
            Icons.person_outline,
            const PersonalScreen(),
          ),
          _entry(
            context,
            'Sécurité',
            Icons.shield_outlined,
            const SecurityScreen(),
          ),
          _entry(
            context,
            'Notifications',
            Icons.notifications_none,
            const NotificationSettingsScreen(),
          ),
          _entry(
            context,
            'Confidentialité',
            Icons.lock_outline,
            const PrivacyScreen(),
          ),
          _entry(
            context,
            'Comptes bloqués',
            Icons.person_off_outlined,
            const BlockedScreen(),
          ),
          _heading('Préférences'),
          _entry(
            context,
            'Thème',
            Icons.dark_mode_outlined,
            const ThemeScreen(),
          ),
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: const Icon(Icons.language),
            title: const Text('Langue', style: TextStyle(fontSize: 14)),
            trailing: const Text(
              'Français',
              style: TextStyle(color: Color(0xffa3a3a3)),
            ),
          ),
          const Divider(height: 1),
          _heading('Votre activité'),
          _entry(
            context,
            'Demandes et invitations',
            Icons.person_add_outlined,
            const InvitationsScreen(),
          ),
          _entry(
            context,
            'Favoris',
            Icons.bookmark_border,
            const FavoritesScreen(),
          ),
          _entry(
            context,
            'Parrainage',
            Icons.people_outline,
            const ReferralScreen(),
          ),
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: const Icon(Icons.verified_outlined),
            title: const Text('Badge Brainet', style: TextStyle(fontSize: 14)),
            subtitle: const Text(
              'Les offres et le paiement sont en attente.',
              style: TextStyle(fontSize: 12, color: Color(0xffa3a3a3)),
            ),
          ),
          _heading('Aide et informations'),
          _entry(
            context,
            'Nous faire un retour',
            Icons.chat_bubble_outline,
            const ContactScreen(feedback: true),
          ),
          _entry(
            context,
            'Contacter le support',
            Icons.help_outline,
            const ContactScreen(),
          ),
          _entry(
            context,
            'Conditions et confidentialité',
            Icons.description_outlined,
            const LegalScreen(),
          ),
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: const Text('À propos de Brainet'),
            subtitle: const Text('Brainet · Version 1.0.0'),
          ),
          const Divider(),
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: const Icon(Icons.logout),
            title: const Text('Se déconnecter'),
            onTap: () async {
              if (await confirm(
                context,
                'Se déconnecter ?',
                'Vous pourrez retrouver votre compte en vous reconnectant.',
              )) {
                await s.signOut();
                if (context.mounted) {
                  Navigator.popUntil(context, (r) => r.isFirst);
                }
              }
            },
          ),
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: const Text(
              'Supprimer mon compte',
              style: TextStyle(color: Colors.redAccent),
            ),
            onTap: () => openScreen(context, const DeleteAccountScreen()),
          ),
          const SizedBox(height: 24),
        ],
      ),
    );
  }

  Widget _heading(String title) => Padding(
    padding: const EdgeInsets.only(top: 24, bottom: 12),
    child: Text(
      title,
      style: const TextStyle(color: Color(0xffa3a3a3), fontSize: 13),
    ),
  );
  Widget _entry(BuildContext c, String title, IconData icon, Widget screen) =>
      Column(
        children: [
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: Icon(icon, size: 22),
            title: Text(title, style: const TextStyle(fontSize: 14)),
            trailing: const Icon(Icons.chevron_right, size: 18),
            onTap: () => openScreen(c, screen),
          ),
          const Divider(height: 1),
        ],
      );
}

class PersonalScreen extends StatelessWidget {
  const PersonalScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final s = SessionScope.of(context);
    return Scaffold(
      appBar: AppBar(title: const Text('Informations personnelles')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          const Text(
            'Informations publiques',
            style: TextStyle(color: Color(0xffa3a3a3)),
          ),
          ListTile(
            title: Text(s.name),
            subtitle: Text('@${s.username}'),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => openScreen(context, const EditProfileScreen()),
          ),
          const Divider(),
          const Text(
            'Informations privées',
            style: TextStyle(color: Color(0xffa3a3a3)),
          ),
          ListTile(
            leading: const Icon(Icons.mail_outline),
            title: const Text('Adresse e-mail'),
            subtitle: Text('${s.user?['email'] ?? ''}'),
          ),
          ListTile(
            leading: const Icon(Icons.cake_outlined),
            title: const Text('Date de naissance'),
            subtitle: Text(
              '${s.user?['settings']?['date_of_birth'] ?? 'Non renseignée'}',
            ),
          ),
          TextButton(
            onPressed: () async {
              try {
                await s.api.post('/api/referrals/email-verification/request');
                if (context.mounted) {
                  showMessage(context, 'Demande de vérification envoyée');
                }
              } catch (e) {
                if (context.mounted) showError(context, e);
              }
            },
            child: const Text('Vérifier mon adresse e-mail'),
          ),
          const SizedBox(height: 24),
          const Text(
            'Pour corriger des informations privées, contactez le support.',
            style: TextStyle(color: Color(0xffa3a3a3)),
          ),
          OutlinedButton(
            onPressed: () => openScreen(context, const ContactScreen()),
            child: const Text('Contacter le support'),
          ),
        ],
      ),
    );
  }
}

class ThemeScreen extends StatelessWidget {
  const ThemeScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final s = SessionScope.of(context);
    return Scaffold(
      appBar: AppBar(title: const Text('Thème')),
      body: Column(
        children: ThemeMode.values
            .map(
              (v) => ListTile(
                title: Text(switch (v) {
                  ThemeMode.system => 'Automatique',
                  ThemeMode.light => 'Clair',
                  ThemeMode.dark => 'Sombre',
                }),
                trailing: Icon(
                  s.themeMode == v
                      ? Icons.check_circle_outline
                      : Icons.circle_outlined,
                ),
                onTap: () => s.setTheme(v),
              ),
            )
            .toList(),
      ),
    );
  }
}

class PasswordScreen extends StatefulWidget {
  const PasswordScreen({super.key});
  @override
  State<PasswordScreen> createState() => _PasswordScreenState();
}

class _PasswordScreenState extends State<PasswordScreen> {
  final current = TextEditingController(),
      next = TextEditingController(),
      confirmation = TextEditingController();
  final form = GlobalKey<FormState>();
  bool busy = false;
  @override
  void dispose() {
    current.dispose();
    next.dispose();
    confirmation.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Sécurité')),
    body: Form(
      key: form,
      child: ListView(
        padding: const EdgeInsets.all(24),
        children: [
          const Text(
            'Modifier le mot de passe',
            style: TextStyle(fontSize: 24, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 24),
          FormFieldBox(
            label: 'Mot de passe actuel',
            controller: current,
            password: true,
            validator: requiredValue,
          ),
          FormFieldBox(
            label: 'Nouveau mot de passe',
            controller: next,
            password: true,
            validator: passwordValidator,
          ),
          FormFieldBox(
            label: 'Confirmer le nouveau mot de passe',
            controller: confirmation,
            password: true,
            validator: (v) => v == next.text
                ? null
                : 'Les mots de passe ne correspondent pas.',
          ),
          FilledButton(
            onPressed: busy
                ? null
                : () async {
                    if (!form.currentState!.validate()) return;
                    setState(() => busy = true);
                    try {
                      final s = SessionScope.of(context);
                      final result = await s.api.post(
                        '/api/auth/change-password',
                        {
                          'currentPassword': current.text,
                          'newPassword': next.text,
                        },
                      );
                      if (result['token'] != null) {
                        await s.accept(result['token'], s.user!, s.role);
                      }
                      if (context.mounted) {
                        showMessage(context, 'Mot de passe modifié');
                        Navigator.pop(context);
                      }
                    } catch (e) {
                      if (context.mounted) showError(context, e);
                    } finally {
                      if (mounted) setState(() => busy = false);
                    }
                  },
            child: const Text('Enregistrer'),
          ),
          const SizedBox(height: 24),
          const Text(
            'Compte Google : gérez le mot de passe depuis votre compte Google.',
            style: TextStyle(color: Color(0xffa3a3a3), fontSize: 13),
          ),
        ],
      ),
    ),
  );
}

class NotificationSettingsScreen extends StatefulWidget {
  const NotificationSettingsScreen({super.key});
  @override
  State<NotificationSettingsScreen> createState() =>
      _NotificationSettingsScreenState();
}

class _NotificationSettingsScreenState
    extends State<NotificationSettingsScreen> {
  Map<String, dynamic>? values;
  bool busy = false;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    values ??= Map<String, dynamic>.from(
      SessionScope.of(context).user?['settings']?['notifications'] ?? {},
    );
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Notifications'),
      actions: [
        TextButton(
          onPressed: busy
              ? null
              : () async {
                  setState(() => busy = true);
                  try {
                    await SessionScope.of(
                      context,
                    ).saveSettings({'notifications': values});
                    if (context.mounted) {
                      showMessage(context, 'Préférences enregistrées');
                      Navigator.pop(context);
                    }
                  } catch (e) {
                    if (context.mounted) showError(context, e);
                  } finally {
                    if (mounted) setState(() => busy = false);
                  }
                },
          child: const Text('Enregistrer'),
        ),
      ],
    ),
    body: ListView(
      padding: const EdgeInsets.all(16),
      children: [
        AnimatedBuilder(
          animation: SessionScope.of(context).notifications,
          builder: (context, _) {
            final s = SessionScope.of(context);
            final notifications = s.notifications;
            return Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Sur cet appareil',
                  style: TextStyle(fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 8),
                Text(
                  notifications.error ??
                      (notifications.active
                          ? 'Les notifications du téléphone sont activées.'
                          : 'Recevez vos nouvelles activités même lorsque Brainet est fermé.'),
                ),
                const SizedBox(height: 12),
                OutlinedButton(
                  onPressed: busy
                      ? null
                      : () async {
                          setState(() => busy = true);
                          try {
                            if (notifications.active) {
                              await notifications.disable(s.id);
                            } else {
                              if (values!['enabled'] == false) {
                                throw const ApiException(
                                  'Activez d’abord « Autoriser les notifications ».',
                                );
                              }
                              await s.saveSettings({'notifications': values});
                              await notifications.enable(s.id);
                            }
                          } catch (e) {
                            if (context.mounted) showError(context, e);
                          } finally {
                            if (mounted) setState(() => busy = false);
                          }
                        },
                  child: Text(
                    notifications.active
                        ? 'Désactiver sur cet appareil'
                        : 'Activer sur cet appareil',
                  ),
                ),
                const SizedBox(height: 20),
              ],
            );
          },
        ),
        ...{
          'enabled': 'Autoriser les notifications',
          'likes': 'J’aime et réactions',
          'comments': 'Commentaires et réponses',
          'follows': 'Nouveaux abonnés',
          'follow_requests': 'Demandes de suivi',
          'mentions': 'Mentions et identifications',
          'collaborations': 'Collaborations',
          'messages': 'Messages privés',
          'groups': 'Groupes privés',
          'communities': 'Communautés',
        }.entries.map(
          (e) => Column(
            children: [
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: Text(e.value, style: const TextStyle(fontSize: 14)),
                value: values![e.key] != false,
                onChanged: busy
                    ? null
                    : (v) => setState(() => values![e.key] = v),
              ),
              const Divider(height: 1),
            ],
          ),
        ),
      ],
    ),
  );
}

class PrivacyScreen extends StatefulWidget {
  const PrivacyScreen({super.key});
  @override
  State<PrivacyScreen> createState() => _PrivacyScreenState();
}

class _PrivacyScreenState extends State<PrivacyScreen> {
  Map<String, dynamic>? privacy;
  bool busy = false;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    privacy ??= Map<String, dynamic>.from(
      SessionScope.of(context).user?['settings']?['privacy'] ?? {},
    );
  }

  Future<void> save(String key, dynamic value) async {
    if (busy) return;
    setState(() => busy = true);
    final s = SessionScope.of(context);
    try {
      final next = {...privacy!, key: value};
      await s.api.put('/api/member/privacy', next);
      await s.refreshUser();
      if (mounted) setState(() => privacy = next);
    } catch (e) {
      if (mounted) showError(context, e);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Confidentialité')),
    body: ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Text(
          'Visibilité du compte',
          style: TextStyle(color: Color(0xffa3a3a3)),
        ),
        ...['public', 'private'].map(
          (value) => ListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(value == 'public' ? 'Public' : 'Privé'),
            subtitle: Text(
              value == 'public'
                  ? 'Vos contenus publics sont visibles sur Brainet.'
                  : 'Seuls les abonnés approuvés voient vos contenus privés.',
              style: const TextStyle(fontSize: 12),
            ),
            trailing: Icon(
              (privacy!['visibility'] ?? 'public') == value
                  ? Icons.check_circle_outline
                  : Icons.circle_outlined,
            ),
            onTap: busy ? null : () => save('visibility', value),
          ),
        ),
        const Divider(),
        const Text('Qui peut…', style: TextStyle(color: Color(0xffa3a3a3))),
        ...{
          'messages': 'M’envoyer un message',
          'comments': 'Commenter mes publications',
          'mentions': 'Me mentionner',
          'collaborations': 'M’inviter comme collaborateur',
        }.entries.map(
          (e) => Padding(
            padding: const EdgeInsets.symmetric(vertical: 12),
            child: DropdownButtonFormField<String>(
              initialValue: privacy![e.key] ?? 'everyone',
              decoration: InputDecoration(labelText: e.value),
              items: const [
                DropdownMenuItem(
                  value: 'everyone',
                  child: Text('Tout le monde'),
                ),
                DropdownMenuItem(
                  value: 'followers',
                  child: Text('Mes abonnés'),
                ),
                DropdownMenuItem(value: 'nobody', child: Text('Personne')),
              ],
              onChanged: busy ? null : (v) => save(e.key, v),
            ),
          ),
        ),
      ],
    ),
  );
}

class FavoritesScreen extends StatefulWidget {
  const FavoritesScreen({super.key});
  @override
  State<FavoritesScreen> createState() => _FavoritesScreenState();
}

class _FavoritesScreenState extends State<FavoritesScreen> {
  Future<dynamic>? future;
  String filter = 'all';
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    future ??= fetch();
  }

  Future<dynamic> fetch() {
    final s = SessionScope.of(context);
    return s.api.get('/api/favorites/${s.id}/${s.role}', {'filter': filter});
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Favoris')),
    body: Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: Wrap(
            spacing: 8,
            children: ['all', 'posts', 'videos']
                .map(
                  (v) => ChoiceChip(
                    label: Text(
                      v == 'all'
                          ? 'Tous'
                          : v == 'posts'
                          ? 'Publications'
                          : 'Vidéos',
                    ),
                    selected: filter == v,
                    onSelected: (_) => setState(() {
                      filter = v;
                      future = fetch();
                    }),
                  ),
                )
                .toList(),
          ),
        ),
        Expanded(
          child: AsyncPanel(
            future: future!,
            retry: () => setState(() => future = fetch()),
            builder: (data) {
              final list = rows(data);
              return list.isEmpty
                  ? const EmptyState(
                      title: 'Retrouvez vos favoris ici',
                      message:
                          'Enregistrez les publications qui vous inspirent.',
                    )
                  : ListView(
                      children: list
                          .map(
                            (p) => PostCard(
                              post: {
                                ...Map<String, dynamic>.from(p['details'] ?? p),
                                'is_favorited': true,
                              },
                            ),
                          )
                          .toList(),
                    );
            },
          ),
        ),
      ],
    ),
  );
}

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});
  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  Future<dynamic>? future;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    future ??= fetch();
  }

  Future<dynamic> fetch() => SessionScope.of(
    context,
  ).api.get('/api/students/${SessionScope.of(context).id}/notifications');
  void reload() => setState(() => future = fetch());
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Notifications'),
      actions: [
        IconButton(
          tooltip: 'Tout marquer comme lu',
          onPressed: () async {
            try {
              await SessionScope.of(context).api.put(
                '/api/students/${SessionScope.of(context).id}/notifications/read-all',
                {},
              );
              if (mounted) reload();
            } catch (e) {
              if (context.mounted) showError(context, e);
            }
          },
          icon: const Icon(Icons.done_all),
        ),
      ],
    ),
    body: AsyncPanel(
      future: future!,
      retry: reload,
      builder: (data) {
        final list = rows(data);
        return list.isEmpty
            ? const EmptyState(
                title: 'Vous êtes à jour',
                message: 'Vos nouvelles interactions apparaîtront ici.',
              )
            : ListView(
                children: list
                    .map(
                      (n) => ListTile(
                        leading: Icon(
                          n['read'] == true
                              ? Icons.notifications_none
                              : Icons.notifications_active_outlined,
                        ),
                        title: Text('${n['title'] ?? 'Nouvelle activité'}'),
                        subtitle: Text('${n['message'] ?? ''}'),
                        trailing: Text(
                          relativeTime(n['created_at']),
                          style: const TextStyle(fontSize: 11),
                        ),
                        onTap: () async {
                          try {
                            final s = SessionScope.of(context);
                            await s.api.put(
                              '/api/students/${s.id}/notifications/${n['id']}/read',
                              {},
                            );
                            if (context.mounted) {
                              await openNotificationTarget(context, n);
                            }
                            if (mounted) reload();
                          } catch (e) {
                            if (context.mounted) showError(context, e);
                          }
                        },
                      ),
                    )
                    .toList(),
              );
      },
    ),
  );
}

class BlockedScreen extends StatefulWidget {
  const BlockedScreen({super.key});
  @override
  State<BlockedScreen> createState() => _BlockedScreenState();
}

class _BlockedScreenState extends State<BlockedScreen> {
  Future<dynamic>? future;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    future ??= fetch();
  }

  Future<dynamic> fetch() =>
      SessionScope.of(context).api.get('/api/member/blocked');
  void reload() => setState(() => future = fetch());
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Comptes bloqués')),
    body: AsyncPanel(
      future: future!,
      retry: reload,
      builder: (data) {
        final list = rows(data);
        return list.isEmpty
            ? const EmptyState(
                title: 'Aucun compte bloqué',
                message:
                    'Vous pouvez bloquer un compte depuis une conversation.',
              )
            : ListView(
                children: list
                    .map(
                      (p) => ListTile(
                        title: Text('${p['name'] ?? 'Membre'}'),
                        trailing: TextButton(
                          onPressed: () async {
                            try {
                              await SessionScope.of(context).api.post(
                                '/api/messages/conversations/${p['conversation_id']}/unblock',
                                SessionScope.of(context).identity,
                              );
                              if (mounted) reload();
                            } catch (e) {
                              if (context.mounted) showError(context, e);
                            }
                          },
                          child: const Text('Débloquer'),
                        ),
                      ),
                    )
                    .toList(),
              );
      },
    ),
  );
}

class ReferralScreen extends StatefulWidget {
  const ReferralScreen({super.key});
  @override
  State<ReferralScreen> createState() => _ReferralScreenState();
}

class _ReferralScreenState extends State<ReferralScreen> {
  Future<dynamic>? future;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    future ??= fetch();
  }

  Future<dynamic> fetch() =>
      SessionScope.of(context).api.get('/api/referrals/me');
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Parrainage')),
    body: AsyncPanel(
      future: future!,
      retry: () => setState(() => future = fetch()),
      builder: (data) => ListView(
        padding: const EdgeInsets.all(16),
        children: [
          const Icon(Icons.people_outline, size: 32),
          const SizedBox(height: 16),
          const Text(
            'Invitez vos proches sur Brainet',
            style: TextStyle(fontSize: 23, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 12),
          const Text(
            'Partagez votre code ou votre lien personnel.',
            style: TextStyle(color: Color(0xffa3a3a3)),
          ),
          const SizedBox(height: 24),
          const Text('Votre code personnel'),
          const SizedBox(height: 8),
          SelectableText(
            '${data['code']}',
            style: const TextStyle(fontSize: 22),
          ),
          ListTile(
            leading: const Icon(Icons.copy),
            title: const Text('Copier le code'),
            onTap: () {
              Clipboard.setData(ClipboardData(text: '${data['code']}'));
              showMessage(context, 'Code copié');
            },
          ),
          const Divider(),
          const Text('Votre lien personnel'),
          const SizedBox(height: 8),
          SelectableText('${data['invitationUrl']}'),
          ListTile(
            leading: const Icon(Icons.link),
            title: const Text('Copier le lien'),
            onTap: () {
              Clipboard.setData(
                ClipboardData(text: '${data['invitationUrl']}'),
              );
              showMessage(context, 'Lien copié');
            },
          ),
          ListTile(
            leading: const Icon(Icons.share_outlined),
            title: const Text('Partager l’invitation'),
            onTap: () => SharePlus.instance.share(
              ShareParams(
                text: 'Rejoignez-moi sur Brainet : ${data['invitationUrl']}',
              ),
            ),
          ),
          const Divider(),
          ListTile(
            title: const Text('Mes filleuls'),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => openScreen(context, const ReferralListScreen()),
          ),
          ListTile(
            title: const Text('Mes avantages'),
            trailing: const Icon(Icons.chevron_right),
            onTap: () =>
                openScreen(context, const ReferralListScreen(rewards: true)),
          ),
          const SizedBox(height: 24),
          const Text(
            'Le paiement du badge est en attente. Aucun achat n’est proposé dans cette version.',
            style: TextStyle(color: Color(0xffa3a3a3), fontSize: 12),
          ),
        ],
      ),
    ),
  );
}

class ReferralListScreen extends StatefulWidget {
  final bool rewards;
  const ReferralListScreen({super.key, this.rewards = false});
  @override
  State<ReferralListScreen> createState() => _ReferralListScreenState();
}

class _ReferralListScreenState extends State<ReferralListScreen> {
  Future<dynamic>? future;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    future ??= fetch();
  }

  Future<dynamic> fetch() => SessionScope.of(
    context,
  ).api.get('/api/referrals/${widget.rewards ? 'rewards' : 'referrals'}');
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: Text(widget.rewards ? 'Mes avantages' : 'Mes filleuls'),
    ),
    body: AsyncPanel(
      future: future!,
      retry: () => setState(() => future = fetch()),
      builder: (data) {
        final list = widget.rewards ? rows(data) : rows(data, 'items');
        return list.isEmpty
            ? const EmptyState(
                title: 'Aucun élément pour le moment',
                message: 'Invitez vos proches pour commencer.',
              )
            : ListView(
                children: list
                    .map(
                      (r) => ListTile(
                        title: Text(
                          widget.rewards
                              ? 'Remise de ${r['discount_percent']} %'
                              : 'Invitation ${relativeTime(r['created_at'])}',
                        ),
                        subtitle: Text('${r['status'] ?? r['state']}'),
                      ),
                    )
                    .toList(),
              );
      },
    ),
  );
}

class ContactScreen extends StatefulWidget {
  final bool feedback;
  const ContactScreen({super.key, this.feedback = false});
  @override
  State<ContactScreen> createState() => _ContactScreenState();
}

class _ContactScreenState extends State<ContactScreen> {
  final text = TextEditingController(), subject = TextEditingController();
  final form = GlobalKey<FormState>();
  int rating = 5;
  bool busy = false, public = false;
  String category = 'account';
  @override
  void dispose() {
    text.dispose();
    subject.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      leading: IconButton(
        tooltip: 'Retour',
        onPressed: () => Navigator.pop(context),
        icon: const FigmaIcon('imgArrowLeft'),
      ),
      title: Text(widget.feedback ? 'Votre avis' : 'Contacter l’assistance'),
    ),
    body: Form(
      key: form,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (!widget.feedback) ...[
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 8),
              child: Text(
                'Catégorie',
                style: TextStyle(fontSize: 13, color: Color(0xffa3a3a3)),
              ),
            ),
            for (final item in const <String, String>{
              'account': 'Compte',
              'security': 'Sécurité',
              'post': 'Publication',
              'messaging': 'Messagerie',
              'referral': 'Parrainage',
              'badge': 'Badge et paiement',
              'report': 'Signalement',
              'general': 'Autre',
            }.entries)
              Semantics(
                selected: category == item.key,
                child: DecoratedBox(
                  decoration: const BoxDecoration(
                    border: Border(
                      bottom: BorderSide(color: Color(0xff262626)),
                    ),
                  ),
                  child: ListTile(
                    contentPadding: EdgeInsets.zero,
                    minTileHeight: 48,
                    title: Text(
                      item.value,
                      style: const TextStyle(fontSize: 14),
                    ),
                    trailing: SvgPicture.asset(
                      'assets/figma/${category == item.key ? 'imgChoiceCircleCheck' : 'imgChoiceCircle'}.svg',
                      colorFilter: ColorFilter.mode(
                        Theme.of(context).colorScheme.onSurface,
                        BlendMode.srcIn,
                      ),
                    ),
                    onTap: () => setState(() => category = item.key),
                  ),
                ),
              ),
            const SizedBox(height: 12),
          ],
          if (!widget.feedback)
            FormFieldBox(
              label: 'Sujet',
              controller: subject,
              validator: (v) =>
                  requiredValue(v) ??
                  (v!.length > 150 ? '150 caractères maximum.' : null),
            ),
          if (widget.feedback)
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: List.generate(
                5,
                (i) => IconButton(
                  tooltip: '${i + 1} étoiles',
                  onPressed: () => setState(() => rating = i + 1),
                  icon: Icon(i < rating ? Icons.star : Icons.star_border),
                ),
              ),
            ),
          FormFieldBox(
            label: 'Votre message',
            controller: text,
            lines: 6,
            validator: (v) =>
                requiredValue(v) ??
                (v!.length > 5000 ? '5 000 caractères maximum.' : null),
          ),
          if (widget.feedback)
            CheckboxListTile(
              value: public,
              onChanged: (v) => setState(() => public = v!),
              title: const Text('Autoriser la publication de mon avis'),
            ),
          FilledButton(
            onPressed: busy
                ? null
                : () async {
                    if (!form.currentState!.validate()) return;
                    setState(() => busy = true);
                    try {
                      await SessionScope.of(context).api.post(
                        widget.feedback
                            ? '/api/feedbacks'
                            : '/api/member/support',
                        widget.feedback
                            ? {
                                'content': text.text.trim(),
                                'rating': rating,
                                'is_public': public,
                              }
                            : {
                                'subject': subject.text.trim(),
                                'message': text.text.trim(),
                                'category': category,
                              },
                      );
                      if (context.mounted) {
                        Navigator.pop(context);
                        showMessage(context, 'Votre message a été transmis');
                      }
                    } catch (e) {
                      if (context.mounted) showError(context, e);
                    } finally {
                      if (mounted) setState(() => busy = false);
                    }
                  },
            child: Text(
              busy
                  ? 'Envoi…'
                  : widget.feedback
                  ? 'Envoyer'
                  : 'Envoyer la demande',
            ),
          ),
          if (!widget.feedback)
            TextButton(
              onPressed: () =>
                  openScreen(context, const SupportHistoryScreen()),
              child: const Text('Mes demandes et réponses'),
            ),
        ],
      ),
    ),
  );
}

class SupportHistoryScreen extends StatefulWidget {
  const SupportHistoryScreen({super.key});
  @override
  State<SupportHistoryScreen> createState() => _SupportHistoryScreenState();
}

class _SupportHistoryScreenState extends State<SupportHistoryScreen> {
  Future<dynamic>? future;
  Future<dynamic> fetch() =>
      SessionScope.of(context).api.get('/api/member/support');
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    future ??= fetch();
  }

  void reload() => setState(() => future = fetch());
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Mes demandes'),
      actions: [
        IconButton(
          tooltip: 'Actualiser',
          onPressed: reload,
          icon: const Icon(Icons.refresh),
        ),
      ],
    ),
    body: AsyncPanel(
      future: future!,
      retry: reload,
      builder: (data) {
        final tickets = rows(data);
        if (tickets.isEmpty) {
          return const EmptyState(
            title: 'Aucune demande',
            message: 'Vos échanges avec l’assistance apparaîtront ici.',
          );
        }
        return ListView(
          padding: const EdgeInsets.all(16),
          children: tickets.map((ticket) {
            final messages = rows(ticket['admin_support_messages'])
              ..sort(
                (a, b) => '${a['created_at']}'.compareTo('${b['created_at']}'),
              );
            final status = switch (ticket['status']) {
              'closed' => 'Fermée',
              'waiting_member' => 'Réponse de l’assistance',
              'assigned' => 'En cours',
              _ => 'Ouverte',
            };
            return ExpansionTile(
              title: Text('${ticket['subject']}'),
              subtitle: Text(status),
              children: messages
                  .map(
                    (message) => ListTile(
                      title: Text(
                        message['sender_type'] == 'admin'
                            ? 'Assistance Brainet'
                            : 'Vous',
                        style: const TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      subtitle: SelectableText('${message['body']}'),
                    ),
                  )
                  .toList(),
            );
          }).toList(),
        );
      },
    ),
  );
}

class DeleteAccountScreen extends StatefulWidget {
  const DeleteAccountScreen({super.key});
  @override
  State<DeleteAccountScreen> createState() => _DeleteAccountScreenState();
}

class _DeleteAccountScreenState extends State<DeleteAccountScreen> {
  final confirmation = TextEditingController();
  bool busy = false;
  @override
  void dispose() {
    confirmation.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Supprimer mon compte')),
    body: ListView(
      padding: const EdgeInsets.all(24),
      children: [
        const Text(
          'Cette action est définitive',
          style: TextStyle(fontSize: 26, fontWeight: FontWeight.w600),
        ),
        const SizedBox(height: 16),
        const Text(
          'Votre profil sera supprimé et vos publications ne seront plus visibles. Vous perdrez l’accès à vos conversations et aux groupes.\n\nSaisissez SUPPRIMER pour confirmer.',
        ),
        const SizedBox(height: 24),
        FormFieldBox(
          label: 'Confirmation',
          controller: confirmation,
          onChanged: (_) => setState(() {}),
        ),
        FilledButton(
          onPressed: busy || confirmation.text != 'SUPPRIMER'
              ? null
              : () async {
                  final s = SessionScope.of(context);
                  if (!await confirm(
                    context,
                    'Dernière confirmation',
                    'Supprimer définitivement votre compte Brainet ?',
                  )) {
                    return;
                  }
                  setState(() => busy = true);
                  try {
                    await s.api.delete('/api/students/${s.id}/account');
                    await s.signOut();
                    if (context.mounted) {
                      Navigator.popUntil(context, (r) => r.isFirst);
                    }
                  } catch (e) {
                    if (context.mounted) showError(context, e);
                  } finally {
                    if (mounted) setState(() => busy = false);
                  }
                },
          child: const Text('Supprimer définitivement'),
        ),
      ],
    ),
  );
}
