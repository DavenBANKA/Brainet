import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';
import '../core/api.dart';
import '../core/session.dart';
import '../ui/widgets.dart';
import 'feed.dart';
import 'messages/messages_en_direct.dart' show demarrerConversation;
import 'parametres/parcours_parametres.dart';
import 'auth.dart';

class ProfileScreen extends StatefulWidget {
  final String? userId;
  final String userType;
  final bool embedded;
  const ProfileScreen({
    super.key,
    this.userId,
    this.userType = 'student',
    this.embedded = false,
  });
  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  Future<dynamic>? future;
  int tab = 0;
  bool busy = false;
  String get id => widget.userId ?? SessionScope.of(context).id;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    future ??= fetch();
  }

  Future<dynamic> fetch() => SessionScope.of(context).api.get(
    '/api/social/profile/$id',
    {'userType': widget.userType, 'viewerId': SessionScope.of(context).id},
  );
  void reload() => setState(() => future = fetch());
  @override
  Widget build(BuildContext context) {
    final s = SessionScope.of(context);
    final mine = id == s.id || id == s.user?['uid'];
    return Scaffold(
      appBar: AppBar(
        automaticallyImplyLeading: !widget.embedded,
        title: Text(mine ? '@${s.username}' : 'Profil'),
        actions: [
          if (mine)
            IconButton(
              tooltip: 'Paramètres',
              onPressed: () => openScreen(context, const ParcoursParametres()),
              icon: const FigmaIcon('imgSettings'),
            )
          else
            IconButton(
              tooltip: 'Signaler',
              onPressed: () => openScreen(
                context,
                ReportScreen(targetId: id, targetType: widget.userType),
              ),
              icon: const Icon(Icons.more_horiz),
            ),
        ],
      ),
      body: AsyncPanel(
        future: future!,
        retry: reload,
        builder: (data) {
          final p = Map<String, dynamic>.from(data),
              stats = Map<String, dynamic>.from(p['stats'] ?? {});
          return NestedScrollView(
            headerSliverBuilder: (context, innerScrolled) => [
              SliverToBoxAdapter(
                child: Column(
                  children: [
                    Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Avatar(
                                name: displayName(p),
                                url: p['avatar_url'],
                                radius: 44,
                              ),
                              const SizedBox(width: 20),
                              Expanded(
                                child: Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    _stat(
                                      '${stats['postsCount'] ?? 0}',
                                      'Publications',
                                      () => setState(() => tab = 0),
                                    ),
                                    _stat(
                                      '${stats['followersCount'] ?? 0}',
                                      'Abonnés',
                                      () => openScreen(
                                        context,
                                        PeopleScreen(
                                          userId: id,
                                          following: false,
                                        ),
                                      ),
                                    ),
                                    _stat(
                                      '${stats['followingCount'] ?? 0}',
                                      'Abonnements',
                                      () => openScreen(
                                        context,
                                        PeopleScreen(
                                          userId: id,
                                          following: true,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 16),
                          Text(
                            displayName(p),
                            style: const TextStyle(
                              fontSize: 17,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          if ('${p['bio'] ?? ''}'.isNotEmpty)
                            Padding(
                              padding: const EdgeInsets.only(top: 8),
                              child: Text(
                                '${p['bio']}',
                                style: const TextStyle(
                                  fontSize: 13,
                                  height: 1.5,
                                ),
                              ),
                            ),
                          if ('${p['location'] ?? ''}'.isNotEmpty)
                            Padding(
                              padding: const EdgeInsets.only(top: 8),
                              child: Text(
                                '${p['location']}',
                                style: const TextStyle(
                                  color: Color(0xffa3a3a3),
                                  fontSize: 12,
                                ),
                              ),
                            ),
                          if ('${p['pronouns'] ?? ''}'.isNotEmpty)
                            Padding(
                              padding: const EdgeInsets.only(top: 6),
                              child: Text(
                                '${p['pronouns']}',
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: Color(0xffa3a3a3),
                                ),
                              ),
                            ),
                          ...((p['links'] as List?) ?? [])
                              .whereType<String>()
                              .map(
                                (link) => TextButton.icon(
                                  style: TextButton.styleFrom(
                                    padding: EdgeInsets.zero,
                                    alignment: Alignment.centerLeft,
                                  ),
                                  onPressed: () async {
                                    final uri = Uri.tryParse(link);
                                    if (uri != null &&
                                        [
                                          'http',
                                          'https',
                                        ].contains(uri.scheme)) {
                                      await launchUrl(
                                        uri,
                                        mode: LaunchMode.externalApplication,
                                      );
                                    }
                                  },
                                  icon: const FigmaIcon('imgLink', size: 16),
                                  label: Flexible(
                                    child: Text(
                                      link,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                    ),
                                  ),
                                ),
                              ),
                          const SizedBox(height: 16),
                          Row(
                            children: [
                              Expanded(
                                child: OutlinedButton(
                                  onPressed: busy
                                      ? null
                                      : () async {
                                          if (mine) {
                                            await openScreen(
                                              context,
                                              const EditProfileScreen(),
                                            );
                                            if (mounted) reload();
                                          } else {
                                            setState(() => busy = true);
                                            try {
                                              await s.api
                                                  .post('/api/social/follow', {
                                                    'followerId': s.id,
                                                    'followerType': s.role,
                                                    'followingId': id,
                                                    'followingType':
                                                        widget.userType,
                                                  });
                                              if (mounted) reload();
                                            } catch (e) {
                                              if (context.mounted) {
                                                showError(context, e);
                                              }
                                            } finally {
                                              if (mounted) {
                                                setState(() => busy = false);
                                              }
                                            }
                                          }
                                        },
                                  child: Text(
                                    mine
                                        ? 'Modifier le profil'
                                        : p['isFollowing'] == true
                                        ? 'Abonné·e'
                                        : p['followRequested'] == true
                                        ? 'Annuler la demande'
                                        : 'Suivre',
                                  ),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: OutlinedButton(
                                  onPressed: () => mine
                                      ? SharePlus.instance.share(
                                          ShareParams(
                                            text:
                                                '${const String.fromEnvironment('PUBLIC_WEB_URL', defaultValue: 'https://yann.horyzonshq.tech')}/profile/$id',
                                          ),
                                        )
                                      : demarrerConversation(context, {
                                          ...p,
                                          'id': id,
                                        }),
                                  child: Text(
                                    mine ? 'Partager le profil' : 'Message',
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    Row(
                      children: List.generate(
                        3,
                        (i) => Expanded(
                          child: InkWell(
                            onTap: () => setState(() => tab = i),
                            child: Container(
                              padding: const EdgeInsets.symmetric(vertical: 14),
                              decoration: BoxDecoration(
                                border: Border(
                                  bottom: BorderSide(
                                    color: tab == i
                                        ? Theme.of(
                                            context,
                                          ).colorScheme.onSurface
                                        : Theme.of(context).dividerColor,
                                    width: tab == i ? 2 : 1,
                                  ),
                                ),
                              ),
                              child: Icon(
                                [
                                  Icons.grid_on_outlined,
                                  Icons.movie_outlined,
                                  Icons.view_agenda_outlined,
                                ][i],
                                size: 22,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
            body: ProfileContents(
              key: ValueKey('$id-$tab'),
              userId: id,
              tab: tab,
            ),
          );
        },
      ),
    );
  }

  Widget _stat(String number, String label, VoidCallback tap) => InkWell(
    onTap: tap,
    child: Column(
      children: [
        Text(
          number,
          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
        ),
        const SizedBox(height: 5),
        Text(label, style: const TextStyle(fontSize: 10)),
      ],
    ),
  );
}

class ProfileContents extends StatefulWidget {
  final String userId;
  final int tab;
  const ProfileContents({super.key, required this.userId, required this.tab});
  @override
  State<ProfileContents> createState() => _ProfileContentsState();
}

class _ProfileContentsState extends State<ProfileContents> {
  Future<dynamic>? future;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    future ??= fetch();
  }

  Future<dynamic> fetch() =>
      SessionScope.of(context).api.get('/api/social/feed', {
        ...SessionScope.of(context).identity,
        'profileUserId': widget.userId,
        'limit': 100,
        if (widget.tab == 1) 'mediaType': 'reel',
      });
  @override
  Widget build(BuildContext context) => AsyncPanel(
    future: future!,
    retry: () => setState(() => future = fetch()),
    builder: (data) {
      final list = rows(
        data,
      ).where((p) => widget.tab != 2 || p['media_type'] == 'album').toList();
      if (list.isEmpty) {
        return const EmptyState(
          title: 'Aucune publication',
          message: 'Les contenus partagés apparaîtront ici.',
        );
      }
      return GridView.builder(
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: 3,
          crossAxisSpacing: 3,
          mainAxisSpacing: 3,
        ),
        itemCount: list.length,
        itemBuilder: (c, i) {
          final p = list[i];
          return InkWell(
            onTap: () => openScreen(context, PostScreen(post: p)),
            child: Container(
              color: Theme.of(context).colorScheme.surface,
              child: p['media_type'] == 'image'
                  ? Image.network(
                      SessionScope.of(
                        context,
                      ).api.mediaUrl('${p['media_url']}'),
                      fit: BoxFit.cover,
                      errorBuilder: (_, e, s) =>
                          const Icon(Icons.image_outlined),
                    )
                  : Padding(
                      padding: const EdgeInsets.all(8),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          if (['video', 'reel'].contains(p['media_type']))
                            const Icon(Icons.play_arrow),
                          Flexible(
                            child: Text(
                              '${p['content'] ?? ''}',
                              maxLines: 5,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(fontSize: 12),
                            ),
                          ),
                        ],
                      ),
                    ),
            ),
          );
        },
      );
    },
  );
}

class PeopleScreen extends StatefulWidget {
  final String userId;
  final bool following;
  const PeopleScreen({
    super.key,
    required this.userId,
    required this.following,
  });
  @override
  State<PeopleScreen> createState() => _PeopleScreenState();
}

class _PeopleScreenState extends State<PeopleScreen> {
  Future<dynamic>? future;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    future ??= fetch();
  }

  Future<dynamic> fetch() => SessionScope.of(context).api.get(
    '/api/social/profile/${widget.userId}/${widget.following ? 'following' : 'followers'}',
  );
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text(widget.following ? 'Abonnements' : 'Abonnés')),
    body: AsyncPanel(
      future: future!,
      retry: () => setState(() => future = fetch()),
      builder: (data) {
        final list = rows(data);
        return list.isEmpty
            ? const EmptyState(
                title: 'Aucune connexion pour le moment',
                message: 'Vos nouvelles connexions apparaîtront ici.',
              )
            : ListView(
                children: list
                    .map(
                      (p) => ListTile(
                        leading: Avatar(
                          name: displayName(p),
                          url: p['avatar_url'],
                        ),
                        title: Text(displayName(p)),
                        onTap: () => openScreen(
                          context,
                          ProfileScreen(
                            userId: '${p['id']}',
                            userType: p['type'] ?? 'student',
                          ),
                        ),
                      ),
                    )
                    .toList(),
              );
      },
    ),
  );
}

class EditProfileScreen extends StatefulWidget {
  const EditProfileScreen({super.key});
  @override
  State<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends State<EditProfileScreen> {
  final name = TextEditingController(),
      username = TextEditingController(),
      bio = TextEditingController(),
      pronouns = TextEditingController(),
      location = TextEditingController(),
      links = TextEditingController();
  final form = GlobalKey<FormState>();
  bool initialized = false, busy = false;
  String? avatar;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (initialized) return;
    initialized = true;
    final s = SessionScope.of(context);
    name.text = s.name;
    username.text = s.username;
    bio.text = s.user?['bio'] ?? '';
    pronouns.text = s.user?['settings']?['pronouns'] ?? '';
    location.text = s.user?['location'] ?? '';
    links.text = (s.user?['settings']?['links'] as List? ?? []).join('\n');
    avatar = s.user?['avatar_url'];
  }

  @override
  void dispose() {
    for (final c in [name, username, bio, pronouns, location, links]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> photo() async {
    final s = SessionScope.of(context);
    try {
      final f = await ImagePicker().pickImage(source: ImageSource.gallery);
      if (f == null) return;
      setState(() => busy = true);
      final r = await s.api.upload(
        await f.readAsBytes(),
        f.name,
        type: 'avatar',
        mime: f.mimeType,
        fields: s.identity.map((k, v) => MapEntry(k, '$v')),
      );
      await s.refreshUser();
      if (mounted) setState(() => avatar = r['url']);
    } catch (e) {
      if (mounted) showError(context, e);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> submit() async {
    if (!form.currentState!.validate()) return;
    final s = SessionScope.of(context);
    setState(() => busy = true);
    try {
      await s.api.put('/api/member/profile', {
        'displayName': name.text.trim(),
        'username': username.text.trim().toLowerCase(),
        'bio': bio.text.trim(),
        'pronouns': pronouns.text.trim(),
        'location': location.text.trim(),
        'links': links.text
            .split('\n')
            .where((e) => e.trim().isNotEmpty)
            .map((e) => e.trim())
            .toList(),
      });
      await s.refreshUser();
      if (mounted) Navigator.pop(context, true);
    } catch (e) {
      if (mounted) showError(context, e);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Modifier le profil'),
      actions: [
        TextButton(
          onPressed: busy ? null : submit,
          child: const Text('Enregistrer'),
        ),
      ],
    ),
    body: Form(
      key: form,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Center(
            child: Avatar(name: name.text, url: avatar, radius: 40),
          ),
          TextButton(
            onPressed: busy ? null : photo,
            child: const Text('Modifier la photo'),
          ),
          const Center(
            child: Text(
              'Ces informations sont visibles sur votre profil.',
              style: TextStyle(color: Color(0xffa3a3a3), fontSize: 12),
            ),
          ),
          const SizedBox(height: 20),
          FormFieldBox(
            label: 'Nom affiché',
            controller: name,
            validator: (v) =>
                requiredValue(v) ??
                (v!.length > 50 ? '50 caractères maximum.' : null),
          ),
          FormFieldBox(
            label: '@pseudo',
            controller: username,
            validator: (v) => RegExp(r'^[a-z0-9._]{3,30}$').hasMatch(v ?? '')
                ? null
                : '3 à 30 lettres, chiffres, points ou underscores.',
          ),
          FormFieldBox(
            label: 'Biographie',
            controller: bio,
            lines: 3,
            validator: (v) =>
                (v?.length ?? 0) > 150 ? '150 caractères maximum.' : null,
          ),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: FormFieldBox(
                  label: 'Pronoms · optionnel',
                  controller: pronouns,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: FormFieldBox(
                  label: 'Localisation publique',
                  controller: location,
                ),
              ),
            ],
          ),
          FormFieldBox(
            label: 'Site et liens (un par ligne, 3 maximum)',
            controller: links,
            lines: 3,
            validator: (v) {
              final urls = (v ?? '')
                  .split('\n')
                  .where((e) => e.trim().isNotEmpty);
              return urls.length > 3 ||
                      urls.any((u) {
                        final url = Uri.tryParse(u.trim());
                        return url == null ||
                            !['http', 'https'].contains(url.scheme) ||
                            url.host.isEmpty;
                      })
                  ? 'Saisissez au maximum 3 liens HTTPS valides.'
                  : null;
            },
          ),
          if (busy) const LinearProgressIndicator(),
        ],
      ),
    ),
  );
}
