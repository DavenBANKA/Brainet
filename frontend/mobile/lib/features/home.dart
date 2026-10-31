import 'package:flutter/material.dart';
import '../core/api.dart';
import '../core/session.dart';
import '../ui/widgets.dart';
import 'feed.dart';
import 'media.dart';
import 'compose.dart';
import 'messages.dart';
import 'profile.dart';
import 'settings.dart';
import 'groups.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int tab = 0, revision = 0;
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: tab == 0
        ? AppBar(
            leading: IconButton(
              tooltip: 'Créer',
              icon: const FigmaIcon('imgCreer'),
              onPressed: () async {
                await openScreen(context, const CreateScreen());
                if (mounted) setState(() => revision++);
              },
            ),
            title: const Brand(),
            centerTitle: true,
            actions: [
              IconButton(
                tooltip: 'Notifications',
                onPressed: () =>
                    openScreen(context, const NotificationsScreen()),
                icon: const FigmaIcon('imgBell'),
              ),
              IconButton(
                tooltip: 'Paramètres',
                onPressed: () => openScreen(context, const SettingsScreen()),
                icon: const FigmaIcon('imgSettings'),
              ),
            ],
          )
        : null,
    body: KeyedSubtree(
      key: ValueKey('$tab-$revision'),
      child: switch (tab) {
        0 => const FeedView(moments: true),
        1 => const ExploreScreen(),
        2 => const ReelsScreen(),
        3 => const MessagesScreen(),
        _ => const ProfileScreen(embedded: true),
      },
    ),
    bottomNavigationBar: SafeArea(
      top: false,
      child: Container(
        height: 58,
        decoration: BoxDecoration(
          border: Border(
            top: BorderSide(color: Theme.of(context).dividerColor),
          ),
        ),
        child: Row(
          children: List.generate(
            5,
            (i) => Expanded(
              child: Semantics(
                selected: i == tab,
                button: true,
                label: [
                  'Accueil',
                  'Explorer',
                  'Reels',
                  'Messages',
                  'Profil',
                ][i],
                child: InkWell(
                  onTap: () => setState(() => tab = i),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      if (i == 4)
                        Avatar(
                          name: SessionScope.of(context).name,
                          url: SessionScope.of(context).user?['avatar_url'],
                          radius: 12,
                        )
                      else
                        FigmaIcon(
                          [
                            'imgAccueil',
                            'imgSearch',
                            'imgClapperboard',
                            'imgMessageCircle',
                          ][i],
                          color: i == tab ? null : const Color(0xff737373),
                        ),
                      const SizedBox(height: 4),
                      Container(
                        width: 4,
                        height: 4,
                        decoration: BoxDecoration(
                          color: i == tab
                              ? Theme.of(context).colorScheme.onSurface
                              : Colors.transparent,
                          shape: BoxShape.circle,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

class ExploreScreen extends StatefulWidget {
  const ExploreScreen({super.key});
  @override
  State<ExploreScreen> createState() => _ExploreScreenState();
}

class _ExploreScreenState extends State<ExploreScreen> {
  final query = TextEditingController();
  Future<dynamic>? future;
  bool searching = false;
  int category = 0;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    future ??= SessionScope.of(context).api.get('/api/social/feed', {
      ...SessionScope.of(context).identity,
      'limit': 60,
    });
  }

  @override
  void dispose() {
    query.dispose();
    super.dispose();
  }

  void search() {
    final s = SessionScope.of(context);
    setState(() {
      searching = query.text.trim().isNotEmpty;
      future = searching
          ? s.api.get('/api/social/explore', {
              'q': query.text.trim(),
              'userId': s.id,
            })
          : s.api.get('/api/social/feed', {...s.identity, 'limit': 60});
    });
  }

  @override
  Widget build(BuildContext context) => SafeArea(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Padding(
          padding: EdgeInsets.fromLTRB(16, 20, 16, 16),
          child: Text(
            'Explorer',
            style: TextStyle(fontSize: 24, fontWeight: FontWeight.w600),
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: TextField(
            controller: query,
            textInputAction: TextInputAction.search,
            onSubmitted: (_) => search(),
            decoration: InputDecoration(
              hintText: 'Rechercher sur Brainet',
              prefixIcon: const Icon(Icons.search),
              suffixIcon: IconButton(
                tooltip: 'Rechercher',
                onPressed: search,
                icon: const Icon(Icons.arrow_forward),
              ),
            ),
          ),
        ),
        if (searching)
          Padding(
            padding: const EdgeInsets.all(16),
            child: Wrap(
              spacing: 8,
              children: List.generate(
                3,
                (i) => ChoiceChip(
                  label: Text(['Publications', 'Personnes', 'Groupes'][i]),
                  selected: category == i,
                  onSelected: (_) => setState(() => category = i),
                ),
              ),
            ),
          ),
        const SizedBox(height: 12),
        Expanded(
          child: AsyncPanel(
            future: future!,
            retry: search,
            builder: (data) {
              final list = searching
                  ? rows(data, ['posts', 'students', 'groups'][category])
                  : rows(data);
              if (list.isEmpty) {
                return const EmptyState(
                  title: 'Aucun résultat',
                  message: 'Essayez un autre mot-clé.',
                );
              }
              if (searching && category == 1) {
                return ListView(
                  children: list
                      .map(
                        (p) => ListTile(
                          leading: Avatar(
                            name: displayName(p),
                            url: p['avatar_url'],
                          ),
                          title: Text(displayName(p)),
                          subtitle: Text(
                            '@${p['username'] ?? p['settings']?['username'] ?? ''}',
                          ),
                          onTap: () => openScreen(
                            context,
                            ProfileScreen(userId: '${p['id'] ?? p['uid']}'),
                          ),
                        ),
                      )
                      .toList(),
                );
              }
              if (searching && category == 2) {
                return ListView(
                  children: list
                      .map(
                        (g) => ListTile(
                          title: Text('${g['name']}'),
                          subtitle: Text('${g['description'] ?? ''}'),
                          onTap: () =>
                              openScreen(context, GroupScreen(group: g)),
                        ),
                      )
                      .toList(),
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
                  final p = list[i], url = p['media_url'];
                  return InkWell(
                    onTap: () => openScreen(context, PostScreen(post: p)),
                    child: Container(
                      color: Theme.of(context).colorScheme.surface,
                      child:
                          url is String &&
                              url.startsWith('http') &&
                              !['reel', 'video'].contains(p['media_type'])
                          ? Image.network(
                              url,
                              fit: BoxFit.cover,
                              errorBuilder: (_, e, s) =>
                                  const Icon(Icons.image_outlined),
                            )
                          : Padding(
                              padding: const EdgeInsets.all(10),
                              child: Text(
                                '${p['content'] ?? ''}',
                                maxLines: 6,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(fontSize: 12),
                              ),
                            ),
                    ),
                  );
                },
              );
            },
          ),
        ),
      ],
    ),
  );
}

class ReelsScreen extends StatefulWidget {
  const ReelsScreen({super.key});
  @override
  State<ReelsScreen> createState() => _ReelsScreenState();
}

class _ReelsScreenState extends State<ReelsScreen> {
  Future<dynamic>? future;
  int index = 0;
  bool paused = false;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    future ??= fetch();
  }

  Future<dynamic> fetch() => SessionScope.of(context).api.get(
    '/api/social/feed',
    {...SessionScope.of(context).identity, 'mediaType': 'reel', 'limit': 50},
  );
  @override
  Widget build(BuildContext context) => SafeArea(
    child: AsyncPanel(
      future: future!,
      retry: () => setState(() => future = fetch()),
      builder: (data) {
        final reels = rows(data);
        if (reels.isEmpty) {
          return const EmptyState(
            title: 'Les Reels arrivent',
            message: 'Créez une vidéo courte pour la partager ici.',
          );
        }
        return PageView.builder(
          scrollDirection: Axis.vertical,
          itemCount: reels.length,
          onPageChanged: (i) => setState(() => index = i),
          itemBuilder: (c, i) {
            final p = reels[i],
                a = Map<String, dynamic>.from(p['author'] ?? {});
            return Stack(
              fit: StackFit.expand,
              children: [
                Center(
                  child: MediaView(
                    source: p['media_url'],
                    type: 'reel',
                    active: i == index && !paused,
                  ),
                ),
                const Positioned(
                  top: 20,
                  left: 16,
                  child: Text(
                    'Reels',
                    style: TextStyle(fontSize: 24, fontWeight: FontWeight.w600),
                  ),
                ),
                Positioned(
                  bottom: 18,
                  left: 16,
                  right: 54,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Avatar(
                            name: displayName(a),
                            url: a['avatar_url'],
                            radius: 16,
                          ),
                          const SizedBox(width: 10),
                          Text(displayName(a)),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Text(
                        '${p['content'] ?? ''}',
                        maxLines: 3,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ),
                ),
                Positioned(
                  bottom: 24,
                  right: 6,
                  child: Column(
                    children: [
                      IconButton(
                        tooltip: 'Aimer',
                        icon: Icon(
                          p['is_liked'] == true
                              ? Icons.favorite
                              : Icons.favorite_border,
                        ),
                        onPressed: () async {
                          try {
                            final r = await SessionScope.of(context).api.post(
                              '/api/social/posts/${p['id']}/like',
                              SessionScope.of(context).identity,
                            );
                            if (mounted) {
                              setState(
                                () => p['is_liked'] =
                                    r['liked'] ?? !(p['is_liked'] == true),
                              );
                            }
                          } catch (e) {
                            if (context.mounted) showError(context, e);
                          }
                        },
                      ),
                      IconButton(
                        tooltip: 'Commentaires',
                        icon: const FigmaIcon('imgMessageCircle'),
                        onPressed: () async {
                          setState(() => paused = true);
                          await openScreen(
                            context,
                            CommentsScreen(postId: '${p['id']}'),
                          );
                          if (mounted) setState(() => paused = false);
                        },
                      ),
                      IconButton(
                        tooltip: 'Partager',
                        icon: const FigmaIcon('imgSend'),
                        onPressed: () => sharePost(context, p),
                      ),
                    ],
                  ),
                ),
              ],
            );
          },
        );
      },
    ),
  );
}
