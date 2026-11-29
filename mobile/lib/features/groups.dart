import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../core/api.dart';
import '../core/session.dart';
import '../ui/widgets.dart';
import 'auth.dart';
import 'compose.dart';
import 'feed.dart';
import 'messages/creation_espaces.dart';

class GroupsScreen extends StatefulWidget {
  final bool private;
  const GroupsScreen({super.key, this.private = false});
  @override
  State<GroupsScreen> createState() => _GroupsScreenState();
}

class _GroupsScreenState extends State<GroupsScreen> {
  Future<dynamic>? future;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    future ??= fetch();
  }

  Future<dynamic> fetch() => SessionScope.of(context).api.get(
    widget.private
        ? '/api/students/${SessionScope.of(context).id}/groups'
        : '/api/students/groups/public',
  );
  void reload() => setState(() => future = fetch());
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: Text(widget.private ? 'Groupes privés' : 'Communautés'),
      actions: [
        IconButton(
          tooltip: 'Créer',
          icon: const Icon(Icons.add),
          onPressed: () async {
            await openScreen(
              context,
              (widget.private ? const ParcoursCreationGroupe() : const ParcoursCreationCommunaute()),
            );
            if (mounted) reload();
          },
        ),
      ],
    ),
    body: AsyncPanel(
      future: future!,
      retry: reload,
      builder: (data) {
        final groups = rows(data)
            .map(
              (g) => g['group'] is Map
                  ? Map<String, dynamic>.from(g['group'])
                  : g['organization_groups'] is Map
                  ? Map<String, dynamic>.from(g['organization_groups'])
                  : g,
            )
            .where((g) => !widget.private || g['type'] == 'closed')
            .toList();
        return groups.isEmpty
            ? EmptyState(
                title: widget.private
                    ? 'Votre cercle privé'
                    : 'Les communautés',
                message: widget.private
                    ? 'Créez un groupe et invitez vos proches.'
                    : 'Créez un espace autour de vos passions.',
                action: 'Créer',
                onAction: () => openScreen(
                  context,
                  (widget.private ? const ParcoursCreationGroupe() : const ParcoursCreationCommunaute()),
                ).then((_) => reload()),
              )
            : ListView(
                children: groups
                    .map(
                      (g) => ListTile(
                        leading: Avatar(
                          name: '${g['name']}',
                          url: g['avatar_url'],
                          radius: 24,
                        ),
                        title: Text('${g['name']}'),
                        subtitle: Text(
                          '${g['description'] ?? ''}',
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () => openScreen(context, GroupScreen(group: g)),
                      ),
                    )
                    .toList(),
              );
      },
    ),
  );
}

class CreateGroupScreen extends StatefulWidget {
  final bool private;
  const CreateGroupScreen({super.key, this.private = false});
  @override
  State<CreateGroupScreen> createState() => _CreateGroupScreenState();
}

class _CreateGroupScreenState extends State<CreateGroupScreen> {
  final name = TextEditingController(), description = TextEditingController();
  final form = GlobalKey<FormState>();
  bool busy = false;
  String? cover;
  @override
  void dispose() {
    name.dispose();
    description.dispose();
    super.dispose();
  }

  Future<void> image() async {
    try {
      final file = await ImagePicker().pickImage(source: ImageSource.gallery);
      if (file == null || !mounted) return;
      setState(() => busy = true);
      final r = await SessionScope.of(
        context,
      ).api.upload(await file.readAsBytes(), file.name, mime: file.mimeType);
      if (mounted) setState(() => cover = r['url']);
    } catch (e) {
      if (mounted) showError(context, e);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> submit() async {
    if (!form.currentState!.validate()) return;
    setState(() => busy = true);
    final s = SessionScope.of(context);
    try {
      final group = await s.api.post(
        '/api/students/${s.id}/${widget.private ? 'private-groups' : 'communities'}',
        {
          'name': name.text.trim(),
          'description': description.text.trim(),
          if (cover != null) 'cover_url': cover,
        },
      );
      if (mounted) {
        Navigator.pushReplacement(
          context,
          MaterialPageRoute(
            builder: (_) =>
                GroupScreen(group: Map<String, dynamic>.from(group)),
          ),
        );
      }
    } catch (e) {
      if (mounted) showError(context, e);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: Text(widget.private ? 'Créer un groupe' : 'Créer une communauté'),
    ),
    body: Form(
      key: form,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (cover != null)
            ClipRRect(
              borderRadius: BorderRadius.circular(12),
              child: Image.network(
                SessionScope.of(context).api.mediaUrl(cover!),
                height: 164,
                fit: BoxFit.cover,
              ),
            ),
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: const Text('Modifier l’image'),
            subtitle: const Text('Facultatif'),
            trailing: const Icon(Icons.camera_alt_outlined),
            onTap: busy ? null : image,
          ),
          const Divider(),
          FormFieldBox(
            label: widget.private ? 'Nom du groupe' : 'Nom de la communauté',
            controller: name,
            validator: (v) =>
                requiredValue(v) ??
                ((v!.length > 80) ? '80 caractères maximum.' : null),
          ),
          FormFieldBox(
            label: 'Description (facultatif)',
            controller: description,
            lines: 3,
          ),
          const Text(
            'Vous serez responsable de cet espace.',
            style: TextStyle(color: Color(0xffa3a3a3)),
          ),
        ],
      ),
    ),
    bottomNavigationBar: SafeArea(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: FilledButton(
          onPressed: busy ? null : submit,
          child: Text(busy ? 'Création…' : 'Créer'),
        ),
      ),
    ),
  );
}

class GroupScreen extends StatefulWidget {
  final Map<String, dynamic> group;
  const GroupScreen({super.key, required this.group});
  @override
  State<GroupScreen> createState() => _GroupScreenState();
}

class _GroupScreenState extends State<GroupScreen> {
  Future<dynamic>? future;
  int revision = 0;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    future ??= fetch();
  }

  Future<dynamic> fetch() => SessionScope.of(
    context,
  ).api.get('/api/students/groups/${widget.group['id']}');
  void reload() => setState(() {
    future = fetch();
    revision++;
  });
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text('${widget.group['name']}')),
    body: AsyncPanel(
      future: future!,
      retry: reload,
      builder: (data) {
        final g = Map<String, dynamic>.from(data);
        return Column(
          children: [
            ListTile(
              leading: Avatar(
                name: '${g['name']}',
                url: g['avatar_url'],
                radius: 24,
              ),
              title: Text('${g['name']}'),
              subtitle: Text(
                '${g['member_count'] ?? 0} membres · ${g['type'] == 'closed' ? 'Groupe privé' : 'Communauté'}',
              ),
              trailing: IconButton(
                tooltip: 'Informations du groupe',
                icon: const Icon(Icons.info_outline),
                onPressed: () => openScreen(
                  context,
                  GroupInfoScreen(group: g),
                ).then((_) => reload()),
              ),
            ),
            Expanded(
              child: FeedView(key: ValueKey(revision), groupId: '${g['id']}'),
            ),
          ],
        );
      },
    ),
    floatingActionButton: FloatingActionButton(
      tooltip: 'Publier dans le groupe',
      onPressed: () async {
        await openScreen(
          context,
          ComposerScreen(groupId: '${widget.group['id']}'),
        );
        if (mounted) reload();
      },
      child: const Icon(Icons.add),
    ),
  );
}

class GroupInfoScreen extends StatefulWidget {
  final Map<String, dynamic> group;
  const GroupInfoScreen({super.key, required this.group});
  @override
  State<GroupInfoScreen> createState() => _GroupInfoScreenState();
}

class _GroupInfoScreenState extends State<GroupInfoScreen> {
  Future<dynamic>? members;
  bool busy = false;
  late final name = TextEditingController(text: widget.group['name']),
      description = TextEditingController(text: widget.group['description']);
  late String who = widget.group['who_can_post'] ?? 'all';
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    members ??= fetch();
  }

  Future<dynamic> fetch() => SessionScope.of(context).api.get(
    '/api/students/${SessionScope.of(context).id}/groups/${widget.group['id']}/members',
  );
  void reload() => setState(() => members = fetch());
  @override
  void dispose() {
    name.dispose();
    description.dispose();
    super.dispose();
  }

  Future<void> invite() async {
    final email = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('Inviter un membre'),
        content: FormFieldBox(
          label: 'Adresse e-mail',
          controller: email,
          keyboard: TextInputType.emailAddress,
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(c),
            child: const Text('Annuler'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(c, true),
            child: const Text('Inviter'),
          ),
        ],
      ),
    );
    if (ok == true && mounted) {
      try {
        await SessionScope.of(context).api.post(
          '/api/students/${SessionScope.of(context).id}/groups/${widget.group['id']}/members',
          {'email': email.text.trim()},
        );
        if (mounted) {
          showMessage(context, 'Membre ajouté');
          reload();
        }
      } catch (e) {
        if (mounted) showError(context, e);
      }
    }
    email.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final s = SessionScope.of(context), g = widget.group;
    final admin = g['viewer_is_admin'] == true;
    return Scaffold(
      appBar: AppBar(title: const Text('Informations')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (admin) ...[
            FormFieldBox(label: 'Nom', controller: name),
            FormFieldBox(
              label: 'Description',
              controller: description,
              lines: 3,
            ),
            DropdownButtonFormField<String>(
              initialValue: who,
              decoration: const InputDecoration(
                labelText: 'Qui peut publier ?',
              ),
              items: const [
                DropdownMenuItem(value: 'all', child: Text('Tous les membres')),
                DropdownMenuItem(
                  value: 'admin',
                  child: Text('Administrateur uniquement'),
                ),
              ],
              onChanged: (v) => setState(() => who = v!),
            ),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: busy
                  ? null
                  : () async {
                      setState(() => busy = true);
                      try {
                        await s.api.put(
                          '/api/students/groups/${g['id']}/permissions',
                          {
                            'userId': s.id,
                            'whoCanPost': who,
                            'name': name.text.trim(),
                            'description': description.text.trim(),
                          },
                        );
                        if (context.mounted) {
                          showMessage(context, 'Modifications enregistrées');
                        }
                      } catch (e) {
                        if (context.mounted) showError(context, e);
                      } finally {
                        if (mounted) setState(() => busy = false);
                      }
                    },
              child: const Text('Enregistrer'),
            ),
            if (g['type'] == 'closed')
              ListTile(
                leading: const Icon(Icons.person_add_alt),
                title: const Text('Ajouter un membre par e-mail'),
                onTap: invite,
              ),
          ] else ...[
            Text(
              '${g['name']}',
              style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 12),
            Text('${g['description'] ?? ''}'),
            if (g['type'] != 'closed')
              FilledButton(
                onPressed: () async {
                  try {
                    await s.api.post(
                      '/api/students/${s.id}/groups/${g['id']}/join',
                      {},
                    );
                    if (context.mounted) {
                      showMessage(context, 'Vous avez rejoint la communauté');
                      reload();
                    }
                  } catch (e) {
                    if (context.mounted) showError(context, e);
                  }
                },
                child: const Text('Rejoindre'),
              ),
          ],
          const SizedBox(height: 24),
          const Text(
            'Membres',
            style: TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
          ),
          AsyncPanel(
            future: members!,
            retry: reload,
            builder: (data) => Column(
              children: rows(data)
                  .map(
                    (m) => ListTile(
                      leading: Avatar(
                        name: displayName(m),
                        url: m['avatar_url'],
                      ),
                      title: Text(displayName(m)),
                      subtitle: Text(
                        m['is_admin'] == true ? 'Administrateur' : 'Membre',
                      ),
                      trailing: admin && m['is_admin'] != true
                          ? IconButton(
                              tooltip: 'Retirer du groupe',
                              icon: const Icon(Icons.person_remove_outlined),
                              onPressed: () async {
                                if (await confirm(
                                  context,
                                  'Retirer ce membre ?',
                                  'Il ne pourra plus accéder au groupe privé.',
                                )) {
                                  try {
                                    await s.api.delete(
                                      '/api/students/${s.id}/groups/${g['id']}/members/${m['id'] ?? m['uid']}',
                                    );
                                    if (mounted) reload();
                                  } catch (e) {
                                    if (context.mounted) showError(context, e);
                                  }
                                }
                              },
                            )
                          : null,
                    ),
                  )
                  .toList(),
            ),
          ),
          const Divider(),
          ListTile(
            title: const Text(
              'Quitter cet espace',
              style: TextStyle(color: Colors.redAccent),
            ),
            onTap: () async {
              if (await confirm(
                context,
                'Quitter cet espace ?',
                'Vous perdrez l’accès aux contenus privés.',
              )) {
                try {
                  await s.api.delete(
                    '/api/students/${s.id}/groups/${g['id']}/leave',
                  );
                  if (context.mounted) {
                    Navigator.popUntil(context, (r) => r.isFirst);
                  }
                } catch (e) {
                  if (context.mounted) showError(context, e);
                }
              }
            },
          ),
        ],
      ),
    );
  }
}
