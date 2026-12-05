import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import '../core/api.dart';
import '../core/session.dart';
import '../core/systeme.dart';
import '../ui/social_kit.dart';
import 'auth/auth_common.dart' show ouvrirDocument;
import 'creation/creer.dart';
import 'explorer/explorer_screen.dart';
import 'fil/fil_screen.dart';
import 'fil/commentaires.dart';
import 'fil/detail.dart';
import 'fil/partage.dart';
import 'profil/activite.dart';
import 'profil/profil_screen.dart';
import '../ui/widgets.dart';
import 'feed.dart';
import 'media.dart';
import 'messages/messages_en_direct.dart' show MessagesEnDirect;
import 'profile.dart';
import 'settings.dart';
import 'parametres/parcours_parametres.dart';
import 'reels/reels_en_direct.dart';
import 'parametres/parametres_donnees.dart' show BadgeEnDirect, FavorisEnDirect;
import 'groups.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int tab = 0, revision = 0;

  Future<void> _ouvrir(Widget ecran, {bool rafraichir = false}) async {
    // Ouvrir les notifications les lit : le point rouge disparaît tout de suite.
    if (ecran is ActiviteScreen) Systeme.notificationsNonLues.value = 0;
    await openScreen(context, ecran);
    if (mounted) Systeme.actualiserPastille(SessionScope.of(context));
    if (rafraichir && mounted) setState(() => revision++);
  }

  /// Profil d'un membre : écran 08A avec la barre du bas (Profil actif comme dans le Figma).
  void _voirProfil() {
    Navigator.of(context).popUntil((r) => r.isFirst);
    setState(() => tab = 4);
  }

  void _ouvrirMembre(String id) => Navigator.of(context).push(MaterialPageRoute(
        builder: (context) => Scaffold(
          body: ProfilScreen(membreId: id),
          bottomNavigationBar: NavigationInferieure(
            active: Destination.profil,
            initiales: initialesDe(SessionScope.of(context).name),
            onChoisir: (_) => Navigator.of(context).popUntil((r) => r.isFirst),
          ),
        ),
      ));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    SessionScope.of(context).tempsReel.demarrer();
  }

  Map<String, dynamic>? _brut(PublicationVue p) => p.source is Map<String, dynamic> ? p.source as Map<String, dynamic> : null;

  @override
  Widget build(BuildContext context) {
    // #hashtag et @mention touchés dans un texte : recherche correspondante.
    Tags.onHashtag = (h) => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => Scaffold(body: ExplorerScreen(requete: '#$h', actif: true))));
    Tags.onMention = (m) => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => Scaffold(body: ExplorerScreen(requete: m, actif: true, categorie: CategorieRecherche.personnes))));
    final s = SessionScope.of(context);
    return Scaffold(
      body: KeyedSubtree(
        key: ValueKey('$tab-$revision'),
        child: switch (tab) {
          0 => FilScreen(
              navigation: NavigationFil(
                creer: (f) => _ouvrir(CreerScreen(format: f), rafraichir: true),
                notifications: () => _ouvrir(const NotificationsScreen()),
                parametres: () => _ouvrir(ParcoursParametres(onVoirProfil: _voirProfil)),
                favoris: () => _ouvrir(const Scaffold(body: FavorisEnDirect())),
                badge: () => _ouvrir(const Scaffold(body: BadgeEnDirect())),
                aide: () => _ouvrir(const ContactScreen()),
                regles: () => ouvrirDocument('/terms'),
                conditions: () => ouvrirDocument('/terms'),
                publication: (p) => DetailPublication.ouvrir(context, p),
                commentaires: (p) => PanneauCommentaires.ouvrir(context, postId: p.id, total: p.commentaires),
                partager: (p) => PanneauPartage.ouvrir(context, postId: p.id, titre: p.titre),
                profil: (p) {
                  final b = _brut(p);
                  final id = b?['author_id'] ?? (b?['author'] is Map ? b!['author']['id'] : null);
                  if (id != null) _ouvrirMembre('$id');
                },
              ),
            ),
          1 => const ExplorerScreen(),
          2 => const ReelsEnDirect(),
          3 => const MessagesEnDirect(),
          _ => ProfilScreen(
              onCreer: () => _ouvrir(const CreerScreen(), rafraichir: true),
              onNotifications: () => _ouvrir(const ActiviteScreen()),
              onParametres: () => _ouvrir(Scaffold(body: ApercuParametresEnDirect(onVoirProfil: _voirProfil))),
            ),
        },
      ),
      bottomNavigationBar: NavigationInferieure(
        active: Destination.values[tab],
        onChoisir: (d) {
          setState(() => tab = d.index);
          Systeme.actualiserPastille(SessionScope.of(context));
        },
        initiales: initialesDe(s.name),
        avatar: (s.user?['avatar_url'] as String?)?.isNotEmpty == true ? CachedNetworkImageProvider(s.api.mediaUrl(s.user!['avatar_url'])) : null,
      ),
    );
  }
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
              hintText: 'Rechercher sur Yann',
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
