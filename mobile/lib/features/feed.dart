import 'package:flutter/material.dart';
import 'package:share_plus/share_plus.dart';
import '../core/api.dart';
import '../core/session.dart';
import '../ui/icons.dart';
import '../ui/tokens.dart';
import '../ui/widgets.dart';
import 'media.dart';
import 'profile.dart';
import 'compose.dart';

class FeedView extends StatefulWidget {
  final String? profileId, groupId, mediaType;
  final bool moments;
  const FeedView({
    super.key,
    this.profileId,
    this.groupId,
    this.mediaType,
    this.moments = false,
  });
  @override
  State<FeedView> createState() => _FeedViewState();
}

class _FeedViewState extends State<FeedView> {
  List<Map<String, dynamic>> posts = [], moments = [];
  bool loading = true, more = true, fetching = false;
  Object? error;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (loading && !fetching) load(reset: true);
  }

  Future<void> load({bool reset = false}) async {
    if (fetching) return;
    fetching = true;
    final s = SessionScope.of(context);
    if (reset) {
      setState(() {
        loading = true;
        error = null;
      });
    }
    try {
      final data = rows(
        await s.api.get('/api/social/feed', {
          ...s.identity,
          'limit': 20,
          'offset': reset ? 0 : posts.length,
          if (widget.profileId != null) 'profileUserId': widget.profileId,
          if (widget.groupId != null) 'groupId': widget.groupId,
          if (widget.mediaType != null) 'mediaType': widget.mediaType,
        }),
      );
      List<Map<String, dynamic>>? stories;
      if (widget.moments && reset) {
        stories = rows(
          await s.api.get('/api/social/feed', {
            ...s.identity,
            'mediaType': 'moment',
            'limit': 30,
          }),
        );
      }
      if (mounted) {
        setState(() {
          posts = reset ? data : [...posts, ...data];
          more = data.length == 20;
          loading = false;
          error = null;
          if (stories != null) moments = stories;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          error = e;
          loading = false;
        });
      }
    } finally {
      fetching = false;
    }
  }

  @override
  Widget build(BuildContext context) {
    if (widget.moments && (loading || posts.isEmpty)) {
      return _HomeFeedStatus(
        moments: _momentsRail(context),
        loading: loading,
        failed: error != null,
        retry: () => load(reset: true),
      );
    }
    if (loading) return const Center(child: CircularProgressIndicator());
    if (error != null && posts.isEmpty) {
      return EmptyState(
        title: 'Fil indisponible',
        message: '$error',
        action: 'Réessayer',
        onAction: () => load(reset: true),
      );
    }
    return RefreshIndicator(
      onRefresh: () => load(reset: true),
      child: ListView(
        children: [
          if (widget.moments) _momentsRail(context),
          if (posts.isEmpty)
            const SizedBox(
              height: 320,
              child: EmptyState(
                title: 'Tout commence ici',
                message:
                    'Suivez des personnes et partagez votre première publication.',
              ),
            ),
          ...posts.map(
            (p) => PostCard(
              key: ValueKey(p['id']),
              post: p,
              onDeleted: () => setState(() => posts.remove(p)),
            ),
          ),
          if (error != null)
            TextButton(
              onPressed: () => load(),
              child: const Text('Réessayer le chargement'),
            ),
          if (more)
            Padding(
              padding: const EdgeInsets.all(16),
              child: OutlinedButton(
                onPressed: fetching ? null : () => load(),
                child: const Text('Voir plus'),
              ),
            ),
        ],
      ),
    );
  }

  Widget _momentsRail(BuildContext context) => SizedBox(
    height: 100,
    child: ListView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      children: [
        _moment(
          'Votre Moment',
          null,
          () =>
              openScreen(
                context,
                const ComposerScreen(format: 'moment'),
              ).then((_) {
                if (mounted) load(reset: true);
              }),
          add: true,
        ),
        ...moments.map((p) {
          final a = Map<String, dynamic>.from(p['author'] ?? {});
          return _moment(
            displayName(a),
            a['avatar_url'],
            () => openScreen(context, PostScreen(post: p)),
          );
        }),
      ],
    ),
  );

  Widget _moment(
    String name,
    String? url,
    VoidCallback tap, {
    bool add = false,
  }) => GestureDetector(
    onTap: tap,
    child: SizedBox(
      width: 80,
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(3),
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(color: const Color(0xff737373)),
            ),
            child: Stack(
              children: [
                Avatar(name: name, url: url, radius: 27),
                if (add)
                  const Positioned(
                    bottom: 0,
                    right: 0,
                    child: Icon(Icons.add_circle, size: 20),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 7),
          Text(
            name,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontSize: 11),
          ),
        ],
      ),
    ),
  );
}

class _HomeFeedStatus extends StatelessWidget {
  const _HomeFeedStatus({
    required this.moments,
    required this.loading,
    required this.failed,
    required this.retry,
  });

  final Widget moments;
  final bool loading;
  final bool failed;
  final VoidCallback retry;

  @override
  Widget build(BuildContext context) => Column(
    children: [
      moments,
      Expanded(
        child: loading
            ? const _FeedLoading()
            : SingleChildScrollView(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(minHeight: 450),
                  child: Center(child: _FeedNotice(failed: failed, retry: retry)),
                ),
              ),
      ),
    ],
  );
}

class _FeedLoading extends StatelessWidget {
  const _FeedLoading();

  @override
  Widget build(BuildContext context) {
    final color = BrainetColors.of(context).surfaceSecondaire;
    return Semantics(
      label: 'Chargement du fil',
      child: ListView(
        physics: const NeverScrollableScrollPhysics(),
        padding: const EdgeInsets.only(top: 16),
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _FeedPlaceholder(width: 36, height: 36, radius: 18, color: color),
                const SizedBox(width: 12),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _FeedPlaceholder(width: 120, height: 12, color: color),
                    const SizedBox(height: 6),
                    _FeedPlaceholder(width: 90, height: 10, color: color),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),
          _lines(color, const [(220, 12), (340, 10)], gap: 8),
          const SizedBox(height: 28),
          _FeedPlaceholder(height: 292, radius: 0, color: color),
          const SizedBox(height: 32),
          _lines(color, const [(220, 12), (340, 10), (280, 10)], gap: 12),
        ],
      ),
    );
  }

  Widget _lines(Color color, List<(double, double)> sizes, {required double gap}) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          for (var index = 0; index < sizes.length; index++) ...[
            if (index > 0) SizedBox(height: gap),
            _FeedPlaceholder(width: sizes[index].$1, height: sizes[index].$2, color: color),
          ],
        ],
      ),
    );
  }
}

class _FeedNotice extends StatelessWidget {
  const _FeedNotice({required this.failed, required this.retry});

  final bool failed;
  final VoidCallback retry;

  @override
  Widget build(BuildContext context) {
    final colors = BrainetColors.of(context);
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          BrainetIcon(
            failed ? _wifiOff : BrainetIcons.personnes,
            taille: 36,
            couleur: colors.texteSecondaire,
          ),
          const SizedBox(height: 16),
          _line(
            failed ? "Le fil n'a pas pu être chargé" : 'Votre fil prend vie ici',
            BrainetText.semi15.copyWith(fontSize: 20, height: 1.45, color: colors.texte),
            minHeight: 29,
          ),
          const SizedBox(height: 16),
          if (failed) ...[
            ConstrainedBox(
              constraints: const BoxConstraints(minHeight: 50),
              child: DecoratedBox(
                decoration: BoxDecoration(
                  color: colors.surfaceSecondaire,
                  borderRadius: BorderRadius.circular(BrainetSize.rayonChamp),
                ),
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  child: Row(
                    children: [
                      BrainetIcon(BrainetIcons.info, taille: 18, couleur: colors.texteSecondaire),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          'Vérifiez votre connexion et réessayez.',
                          style: BrainetText.regular13.copyWith(color: colors.texteSecondaire),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              height: BrainetSize.bouton,
              child: FilledButton(onPressed: retry, child: const Text('Réessayer')),
            ),
          ] else
            _line(
              'Suivez des personnes qui vous inspirent pour découvrir leurs publications.',
              BrainetText.regular13.copyWith(fontSize: 14, height: 20 / 14, color: colors.texteSecondaire),
              minHeight: 40,
            ),
        ],
      ),
    );
  }

  Widget _line(String text, TextStyle style, {required double minHeight}) =>
      ConstrainedBox(
        constraints: BoxConstraints(minHeight: minHeight),
        child: Center(child: Text(text, textAlign: TextAlign.center, style: style)),
      );
}

const _wifiOff = BrainetIconData([
  'M12 20h.01M2 8.82a15.9 15.9 0 0 1 4.2-2.64M22 8.82a15.9 15.9 0 0 0-11-3.8',
  'M5 12.86a11 11 0 0 1 4.14-2.13M19 12.86a11 11 0 0 0-4.75-2.5M8.5 16.43a5.5 5.5 0 0 1 7 0M2 2l20 20',
]);

class _FeedPlaceholder extends StatelessWidget {
  const _FeedPlaceholder({required this.height, required this.color, this.width, this.radius = 4});

  final double height;
  final double? width;
  final double radius;
  final Color color;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(radius)),
    child: SizedBox(width: width, height: height),
  );
}

class PostCard extends StatefulWidget {
  final Map<String, dynamic> post;
  final VoidCallback? onDeleted;
  const PostCard({super.key, required this.post, this.onDeleted});
  @override
  State<PostCard> createState() => _PostCardState();
}

class _PostCardState extends State<PostCard> {
  late Map<String, dynamic> post;
  bool busy = false;
  @override
  void initState() {
    super.initState();
    post = Map.of(widget.post);
    post['is_favorited'] =
        post['is_favorited'] ?? post['is_bookmarked'] ?? false;
  }

  Future<void> like() async {
    if (busy) return;
    setState(() => busy = true);
    final s = SessionScope.of(context);
    try {
      final r = await s.api.post(
        '/api/social/posts/${post['id']}/like',
        s.identity,
      );
      if (mounted) {
        setState(() {
          final liked = r['liked'] ?? !(post['is_liked'] == true);
          post['likes_count'] =
              r['likes_count'] ??
              ((post['likes_count'] ?? 0) + (liked ? 1 : -1));
          post['is_liked'] = liked;
        });
      }
    } catch (e) {
      if (mounted) showError(context, e);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> favorite() async {
    final s = SessionScope.of(context);
    try {
      final r = await s.api.post('/api/favorites/toggle', {
        ...s.identity,
        'itemId': post['id'],
        'itemType': 'post',
      });
      if (mounted) {
        setState(() => post['is_favorited'] = r['status'] == 'added');
      }
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  Future<void> menu() async {
    final s = SessionScope.of(context);
    final mine =
        post['author_id'] == s.id || post['author_id'] == s.user?['uid'];
    final choice = await showModalBottomSheet<String>(
      context: context,
      builder: (c) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              title: const Text('Copier ou partager le lien'),
              leading: const Icon(Icons.link),
              onTap: () => Navigator.pop(c, 'share'),
            ),
            ListTile(
              title: Text(
                mine ? 'Supprimer la publication' : 'Signaler la publication',
              ),
              leading: Icon(mine ? Icons.delete_outline : Icons.flag_outlined),
              onTap: () => Navigator.pop(c, mine ? 'delete' : 'report'),
            ),
          ],
        ),
      ),
    );
    if (!mounted) return;
    try {
      if (choice == 'share') {
        await sharePost(context, post);
      } else if (choice == 'delete' &&
          await confirm(
            context,
            'Supprimer la publication ?',
            'Cette publication ne sera plus visible.',
          )) {
        await s.api.delete('/api/social/posts/${post['id']}', s.identity);
        widget.onDeleted?.call();
      }
      if (choice == 'report' && mounted) {
        await openScreen(
          context,
          ReportScreen(targetId: '${post['id']}', targetType: 'post'),
        );
      }
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  @override
  Widget build(BuildContext context) {
    final a = Map<String, dynamic>.from(post['author'] ?? {});
    final name = displayName(a);
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 12),
      decoration: BoxDecoration(
        border: Border(
          bottom: BorderSide(color: Theme.of(context).dividerColor),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              GestureDetector(
                onTap: () => openScreen(
                  context,
                  ProfileScreen(
                    userId: '${post['author_id']}',
                    userType: post['author_type'] ?? 'student',
                  ),
                ),
                child: Avatar(name: name, url: a['avatar_url']),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      name.isEmpty ? 'Membre Brainet' : name,
                      style: const TextStyle(
                        fontWeight: FontWeight.w600,
                        fontSize: 13,
                      ),
                    ),
                    Text(
                      '${a['username'] ?? ''} · ${relativeTime(post['created_at'])}',
                      style: const TextStyle(
                        color: Color(0xffa3a3a3),
                        fontSize: 11,
                      ),
                    ),
                  ],
                ),
              ),
              IconButton(
                tooltip: 'Options de publication',
                onPressed: menu,
                icon: const FigmaIcon('imgEllipsis'),
              ),
            ],
          ),
          if ('${post['content'] ?? ''}'.isNotEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 12),
              child: Text(
                '${post['content']}',
                style: const TextStyle(fontSize: 15, height: 1.45),
              ),
            ),
          MediaView(
            source: post['media_url'],
            type: post['media_type'] ?? 'image',
          ),
          if (post['original_post'] is Map)
            Padding(
              padding: const EdgeInsets.all(12),
              child: Text('${post['original_post']['content'] ?? ''}'),
            ),
          Row(
            children: [
              _action(
                'imgHeart',
                '${post['likes_count'] ?? 0}',
                like,
                active: post['is_liked'] == true,
              ),
              _action(
                'imgMessageCircle',
                '${post['comments_count'] ?? 0}',
                () => openScreen(
                  context,
                  CommentsScreen(postId: '${post['id']}'),
                ),
              ),
              _action('imgRepublierNormal', '', () async {
                final s = SessionScope.of(context);
                if (!await confirm(
                  context,
                  'Republier ?',
                  'Partager cette publication avec vos abonnés ?',
                )) {
                  return;
                }
                try {
                  await s.api.post('/api/social/posts/${post['id']}/repost', {
                    'authorId': s.id,
                    'authorType': s.role,
                  });
                  if (context.mounted) {
                    showMessage(context, 'Publication repartagée');
                  }
                } catch (e) {
                  if (context.mounted) showError(context, e);
                }
              }),
              _action('imgSend', '', () => sharePost(context, post)),
              const Spacer(),
              IconButton(
                tooltip: 'Enregistrer',
                onPressed: favorite,
                icon: FigmaIcon(
                  post['is_favorited'] == true
                      ? 'imgFavorisActif'
                      : 'imgFavorisNormal',
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _action(
    String icon,
    String label,
    VoidCallback tap, {
    bool active = false,
  }) => InkWell(
    onTap: busy ? null : tap,
    child: Padding(
      padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 6),
      child: Row(
        children: [
          FigmaIcon(icon, color: active ? Colors.redAccent : null),
          if (label.isNotEmpty) ...[
            const SizedBox(width: 5),
            Text(label, style: const TextStyle(fontSize: 11)),
          ],
        ],
      ),
    ),
  );
}

String relativeTime(dynamic value) {
  final date = DateTime.tryParse('$value');
  if (date == null) return '';
  final d = DateTime.now().difference(date);
  if (d.inMinutes < 1) return 'À l’instant';
  if (d.inHours < 1) return '${d.inMinutes} min';
  if (d.inDays < 1) return '${d.inHours} h';
  return '${d.inDays} j';
}

Future<void> sharePost(BuildContext context, Map<String, dynamic> post) async {
  final base = const String.fromEnvironment(
    'PUBLIC_WEB_URL',
    defaultValue: 'https://www.lebrainet.com',
  );
  await SharePlus.instance.share(
    ShareParams(
      text:
          '${post['content'] ?? 'Publication Brainet'}\n$base/post/${post['id']}',
    ),
  );
}

class PostScreen extends StatelessWidget {
  final Map<String, dynamic> post;
  const PostScreen({super.key, required this.post});
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Publication')),
    body: ListView(
      children: [
        PostCard(post: post, onDeleted: () => Navigator.pop(context)),
        ListTile(
          title: const Text('Voir les commentaires'),
          trailing: const Icon(Icons.chevron_right),
          onTap: () =>
              openScreen(context, CommentsScreen(postId: '${post['id']}')),
        ),
      ],
    ),
  );
}

class CommentsScreen extends StatefulWidget {
  final String postId;
  const CommentsScreen({super.key, required this.postId});
  @override
  State<CommentsScreen> createState() => _CommentsScreenState();
}

class _CommentsScreenState extends State<CommentsScreen> {
  Future<dynamic>? future;
  final input = TextEditingController();
  bool sending = false;
  Map<String, dynamic>? reply;
  final inputFocus = FocusNode();
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    future ??= fetch();
  }

  Future<dynamic> fetch() => SessionScope.of(context).api.get(
    '/api/social/posts/${widget.postId}/comments',
    SessionScope.of(context).identity,
  );
  void reload() => setState(() => future = fetch());
  @override
  void dispose() {
    input.dispose();
    inputFocus.dispose();
    super.dispose();
  }

  Future<void> send() async {
    if (input.text.trim().isEmpty || sending) return;
    setState(() => sending = true);
    final s = SessionScope.of(context);
    try {
      await s.api.post('/api/social/posts/${widget.postId}/comments', {
        'authorId': s.id,
        'authorType': s.role,
        'content': input.text.trim(),
        if (reply != null) 'parentId': reply!['parent_id'] ?? reply!['id'],
      });
      input.clear();
      if (mounted) {
        setState(() => reply = null);
        reload();
      }
    } catch (e) {
      if (mounted) showError(context, e);
    } finally {
      if (mounted) setState(() => sending = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Commentaires')),
    body: Column(
      children: [
        Expanded(
          child: AsyncPanel(
            future: future!,
            retry: reload,
            builder: (data) {
              final comments = rows(data);
              final list = <Map<String, dynamic>>[];
              for (final root in comments.where(
                (p) => p['parent_id'] == null,
              )) {
                list.add(root);
                list.addAll(
                  comments.where((p) => p['parent_id'] == root['id']),
                );
              }
              return list.isEmpty
                  ? const EmptyState(
                      title: 'Lancez la conversation',
                      message: 'Soyez la première personne à commenter.',
                    )
                  : ListView(
                      children: list.map((p) {
                        final a = Map<String, dynamic>.from(p['author'] ?? {});
                        return ListTile(
                          contentPadding: EdgeInsets.only(
                            left: p['parent_id'] == null ? 16 : 44,
                            right: 8,
                          ),
                          leading: Avatar(
                            name: displayName(a),
                            url: a['avatar_url'],
                            radius: 18,
                          ),
                          title: Text(
                            displayName(a),
                            style: const TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          subtitle: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('${p['content']}'),
                              TextButton(
                                onPressed: () {
                                  setState(() => reply = p);
                                  inputFocus.requestFocus();
                                },
                                child: const Text('Répondre'),
                              ),
                            ],
                          ),
                          onLongPress: () async {
                            final s = SessionScope.of(context);
                            if ('${p['author_id']}' != s.id &&
                                p['author_id'] != s.user?['uid']) {
                              await openScreen(
                                context,
                                ReportScreen(
                                  targetId: '${p['id']}',
                                  targetType: 'comment',
                                ),
                              );
                              return;
                            }
                            if (!await confirm(
                              context,
                              'Supprimer ce commentaire ?',
                              'Les réponses associées seront également supprimées.',
                            )) {
                              return;
                            }
                            try {
                              await s.api.request(
                                'DELETE',
                                '/api/social/posts/${widget.postId}/comments/${p['id']}',
                                body: {'authorId': s.id, 'authorType': s.role},
                              );
                              if (mounted) reload();
                            } catch (e) {
                              if (context.mounted) showError(context, e);
                            }
                          },
                          trailing: IconButton(
                            tooltip: 'Aimer le commentaire',
                            icon: Icon(
                              p['is_liked'] == true
                                  ? Icons.favorite
                                  : Icons.favorite_border,
                              size: 18,
                            ),
                            onPressed: () async {
                              try {
                                await SessionScope.of(context).api.post(
                                  '/api/social/posts/${widget.postId}/comments/${p['id']}/like',
                                  SessionScope.of(context).identity,
                                );
                                if (mounted) reload();
                              } catch (e) {
                                if (context.mounted) showError(context, e);
                              }
                            },
                          ),
                        );
                      }).toList(),
                    );
            },
          ),
        ),
        if (reply != null)
          ListTile(
            dense: true,
            title: Text(
              'Réponse à ${displayName(Map<String, dynamic>.from(reply!['author'] ?? {}))}',
            ),
            trailing: IconButton(
              tooltip: 'Annuler la réponse',
              icon: const Icon(Icons.close),
              onPressed: () => setState(() => reply = null),
            ),
          ),
        SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: input,
                    focusNode: inputFocus,
                    maxLength: 2000,
                    maxLines: null,
                    decoration: const InputDecoration(
                      hintText: 'Ajouter un commentaire…',
                      counterText: '',
                    ),
                  ),
                ),
                IconButton(
                  tooltip: 'Envoyer',
                  onPressed: sending ? null : send,
                  icon: sending
                      ? const CircularProgressIndicator()
                      : const FigmaIcon('imgSend'),
                ),
              ],
            ),
          ),
        ),
      ],
    ),
  );
}

class ReportScreen extends StatefulWidget {
  final String targetId, targetType;
  const ReportScreen({
    super.key,
    required this.targetId,
    required this.targetType,
  });
  @override
  State<ReportScreen> createState() => _ReportScreenState();
}

class _ReportScreenState extends State<ReportScreen> {
  final text = TextEditingController();
  String reason = 'Contenu inapproprié';
  bool busy = false;
  @override
  void dispose() {
    text.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Signaler')),
    body: ListView(
      padding: const EdgeInsets.all(24),
      children: [
        const Text(
          'Pourquoi signalez-vous ce contenu ?',
          style: TextStyle(fontSize: 24, fontWeight: FontWeight.w600),
        ),
        const SizedBox(height: 24),
        DropdownButtonFormField<String>(
          initialValue: reason,
          items: [
            'Contenu inapproprié',
            'Harcèlement',
            'Spam',
            'Usurpation d’identité',
            'Autre',
          ].map((s) => DropdownMenuItem(value: s, child: Text(s))).toList(),
          onChanged: (v) => setState(() => reason = v!),
        ),
        const SizedBox(height: 24),
        FormFieldBox(
          label: 'Précisions (facultatif)',
          controller: text,
          lines: 5,
        ),
        FilledButton(
          onPressed: busy
              ? null
              : () async {
                  setState(() => busy = true);
                  try {
                    await SessionScope.of(
                      context,
                    ).api.post('/api/member/reports', {
                      'targetId': widget.targetId,
                      'targetType': widget.targetType,
                      'reason': reason,
                      'details': text.text,
                    });
                    if (context.mounted) {
                      Navigator.pop(context);
                      showMessage(context, 'Signalement transmis');
                    }
                  } catch (e) {
                    if (context.mounted) showError(context, e);
                  } finally {
                    if (mounted) setState(() => busy = false);
                  }
                },
          child: const Text('Envoyer le signalement'),
        ),
      ],
    ),
  );
}
