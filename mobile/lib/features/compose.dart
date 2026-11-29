import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../core/api.dart';
import '../core/session.dart';
import '../ui/widgets.dart';

import 'media.dart';
import 'crop.dart';
import 'hashtags.dart';

class CreateScreen extends StatelessWidget {
  const CreateScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Créer'), centerTitle: true),
    body: ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Text(
          'Quel contenu souhaitez-vous partager ?',
          style: TextStyle(color: Color(0xffa3a3a3), fontSize: 13),
        ),
        const SizedBox(height: 16),
        ...[
          (
            Icons.image_outlined,
            'Publication',
            'Partagez du texte, des photos ou des vidéos.',
            'post',
          ),
          (
            Icons.crop_portrait,
            'Reel',
            'Créez une vidéo courte et immersive.',
            'reel',
          ),
          (
            Icons.circle_outlined,
            'Moment',
            'Partagez un contenu temporaire avec vos abonnés.',
            'moment',
          ),
          (
            Icons.view_agenda_outlined,
            'Combiné',
            'Assemblez plusieurs Posts et Mémos dans un seul contenu.',
            'album',
          ),
          (
            Icons.drafts_outlined,
            'Brouillons',
            'Reprendre une création',
            'draft',
          ),
        ].map(
          (v) => Column(
            children: [
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: Icon(v.$1),
                title: Text(v.$2, style: const TextStyle(fontSize: 15)),
                subtitle: Text(
                  v.$3,
                  style: const TextStyle(
                    fontSize: 12,
                    color: Color(0xffa3a3a3),
                  ),
                ),
                trailing: const Icon(Icons.chevron_right, size: 18),
                onTap: () => openScreen(
                  context,
                  v.$4 == 'draft'
                      ? const DraftsScreen()
                      : ComposerScreen(format: v.$4),
                ),
              ),
              const Divider(height: 1),
            ],
          ),
        ),
      ],
    ),
  );
}

class ComposerScreen extends StatefulWidget {
  final String format;
  final String? groupId;
  final Map<String, dynamic>? draft;
  const ComposerScreen({
    super.key,
    this.format = 'post',
    this.groupId,
    this.draft,
  });
  @override
  State<ComposerScreen> createState() => _ComposerScreenState();
}

class _ComposerScreenState extends State<ComposerScreen> {
  final caption = TextEditingController(), location = TextEditingController();
  List<Map<String, dynamic>> parts = [];
  List<Map<String, dynamic>> collaborators = [];
  bool busy = false, submitted = false, restored = false;
  String? uploadError;
  int cover = 0;
  late String draftId;
  @override
  void initState() {
    super.initState();
    draftId =
        widget.draft?['draftId'] ??
        DateTime.now().microsecondsSinceEpoch.toString();
    caption.text = widget.draft?['content'] ?? '';
    location.text = widget.draft?['location'] ?? '';
    parts = rows(widget.draft?['parts']);
    collaborators = rows(widget.draft?['collaborators']);
    cover = widget.draft?['cover'] ?? 0;
    caption.addListener(save);
    location.addListener(save);
  }

  @override
  void dispose() {
    caption.dispose();
    location.dispose();
    super.dispose();
  }

  Map<String, dynamic> get data => {
    'draftId': draftId,
    'format': widget.format,
    'content': caption.text,
    'location': location.text,
    'parts': parts,
    'collaborators': collaborators,
    'cover': cover,
    'updatedAt': DateTime.now().toIso8601String(),
    if (widget.groupId != null) 'groupId': widget.groupId,
  };
  Session? session;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    session = SessionScope.of(context);
  }

  Future<void> save() async {
    if (submitted || session == null) return;
    await session!.updateCreation(draftId, data);
  }

  Future<void> pick({bool video = false, bool camera = false}) async {
    if (busy) return;
    final picker = ImagePicker();
    try {
      final files = video
          ? [
              await picker.pickVideo(
                source: camera ? ImageSource.camera : ImageSource.gallery,
                maxDuration: widget.format == 'reel'
                    ? const Duration(seconds: 90)
                    : null,
              ),
            ]
          : camera
          ? [await picker.pickImage(source: ImageSource.camera)]
          : await picker.pickMultiImage(limit: 10);
      if (!mounted) return;
      setState(() => busy = true);
      for (final file in files) {
        if (file == null) continue;
        if (parts.length >= 10) throw const ApiException('10 médias maximum.');
        var bytes = await file.readAsBytes();
        final maxMegabytes = video ? 100 : 20;
        if (bytes.length > maxMegabytes * 1024 * 1024) {
          throw ApiException('Ce fichier dépasse $maxMegabytes Mo.');
        }
        var filename = file.name;
        var mime = file.mimeType;
        if (!video && mounted) {
          final cropped = await openScreen<CropResult>(
            context,
            CropScreen(bytes: bytes),
          );
          if (cropped == null) continue;
          bytes = cropped.bytes;
          if (cropped.edited) {
            filename = '${file.name.split('.').first}-brainet.png';
            mime = 'image/png';
          }
        }
        if (!mounted) return;
        if (!video && bytes.length > 20 * 1024 * 1024) {
          throw const ApiException(
            'La photo recadrée dépasse 20 Mo. Choisissez un cadrage plus petit.',
          );
        }
        final result = await session!.api.upload(bytes, filename, mime: mime);
        if (mounted) {
          setState(
            () => parts.add({
              'type': result['type'],
              'mediaType': result['type'],
              'mediaUrl': result['url'],
              'filename': file.name,
              'content': '',
            }),
          );
        }
        await save();
      }
    } catch (e) {
      if (mounted) showError(context, e);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> memo({int? edit}) async {
    final title = TextEditingController(
      text: edit == null ? '' : parts[edit]['title'] ?? '',
    );
    final text = TextEditingController(
      text: edit == null ? '' : parts[edit]['content'] ?? '',
    );
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('Ajouter un mémo'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              FormFieldBox(label: 'Titre', controller: title),
              FormFieldBox(label: 'Texte', controller: text, lines: 5),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(c, false),
            child: const Text('Annuler'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(c, true),
            child: const Text('Ajouter'),
          ),
        ],
      ),
    );
    if (ok == true && text.text.trim().isNotEmpty && mounted) {
      setState(() {
        final p = {'type': 'text', 'title': title.text, 'content': text.text};
        if (edit == null) {
          parts.add(p);
        } else {
          parts[edit] = p;
        }
      });
      await save();
    }
    title.dispose();
    text.dispose();
  }

  Future<void> suggestion() async {
    if (caption.text.trim().isEmpty) {
      showMessage(context, 'Écrivez quelques mots pour guider l’assistance.');
      return;
    }
    setState(() => busy = true);
    try {
      final r = await session!.api.post('/api/ai/ollama/suggest-post', {
        'partialContent': caption.text,
        'postType': widget.format,
      });
      final text =
          (r['suggestions'] is List && (r['suggestions'] as List).isNotEmpty
              ? r['suggestions'][0]
              : null) ??
          r['content'] ??
          r['suggestion'] ??
          r['text'];
      if (text == null) {
        throw const ApiException('Aucune suggestion disponible.');
      }
      if (mounted) {
        final use = await confirm(
          context,
          'Utiliser cette suggestion ?',
          '$text',
        );
        if (use) caption.text = '$text';
      }
    } catch (e) {
      if (mounted) showError(context, e);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> mention({bool collab = false}) async {
    final selected = await openScreen<Map<String, dynamic>>(
      context,
      PersonPicker(
        title: collab ? 'Inviter un collaborateur' : 'Mentionner une personne',
      ),
    );
    if (selected != null && mounted) {
      if (collab) {
        if (collaborators.any((p) => p['id'] == selected['id'])) return;
        if (collaborators.length >= 5) {
          showMessage(context, 'Vous pouvez inviter 5 collaborateurs maximum.');
          return;
        }
        setState(() => collaborators.add(selected));
        await save();
      } else {
        caption.text +=
            ' @${selected['username'] ?? displayName(selected).replaceAll(' ', '')}';
      }
    }
  }

  Future<void> publish() async {
    if (busy) return;
    if (caption.text.trim().isEmpty && parts.isEmpty) {
      showMessage(context, 'Ajoutez du texte ou un média.');
      return;
    }
    if (widget.format == 'reel' &&
        (parts.length != 1 || parts.first['mediaType'] != 'video')) {
      showMessage(context, 'Un Reel doit contenir une vidéo.');
      return;
    }
    if (widget.format == 'album' && parts.length < 2) {
      showMessage(context, 'Ajoutez au moins deux parties à votre Combiné.');
      return;
    }
    if (caption.text.length > 5000) {
      showMessage(context, 'La légende ne doit pas dépasser 5 000 caractères.');
      return;
    }
    setState(() => busy = true);
    try {
      final album = widget.format == 'album' || parts.length > 1;
      final type = widget.format == 'reel'
          ? 'reel'
          : widget.format == 'moment'
          ? 'moment'
          : album
          ? 'album'
          : parts.isEmpty
          ? 'text'
          : parts.first['mediaType'] ?? 'text';
      final media = album
          ? jsonEncode({'slides': parts, 'coverIndex': cover})
          : parts.isEmpty
          ? null
          : parts.first['mediaUrl'];
      await session!.api.post(
        collaborators.isEmpty ? '/api/social/posts' : '/api/social/collab',
        {
          'authorId': session!.id,
          'authorType': session!.role,
          'content': caption.text.trim(),
          'mediaType': type,
          'mediaUrl': media,
          if (widget.groupId != null) 'groupId': widget.groupId,
          if (location.text.isNotEmpty) 'location': location.text,
          if (collaborators.isNotEmpty)
            'collaborators': collaborators
                .map(
                  (p) => {
                    'id': p['id'] ?? p['uid'],
                    'type': p['type'] ?? 'student',
                    'role': 'coauteur',
                  },
                )
                .toList(),
        },
      );
      submitted = true;
      await session!.updateCreation(draftId, null);
      if (mounted) {
        showMessage(
          context,
          collaborators.isEmpty
              ? 'Publication partagée'
              : 'Invitation envoyée aux collaborateurs',
        );
        Navigator.pop(context, true);
      }
    } catch (e) {
      await save();
      if (mounted) showError(context, e);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => PopScope(
    canPop: !busy,
    child: Scaffold(
      appBar: AppBar(
        title: Text(
          widget.format == 'album'
              ? 'Votre Combiné'
              : widget.format == 'reel'
              ? 'Nouveau Reel'
              : widget.format == 'moment'
              ? 'Nouveau moment'
              : 'Nouvelle publication',
        ),
        actions: [
          TextButton(
            onPressed: busy ? null : publish,
            child: const Text('Publier'),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          const Text(
            'Brouillon · Sauvegarde automatique',
            style: TextStyle(fontSize: 12, color: Color(0xffa3a3a3)),
          ),
          const SizedBox(height: 24),
          Row(
            children: [
              Avatar(name: session!.name, url: session!.user?['avatar_url']),
              const SizedBox(width: 12),
              Text(session!.name),
            ],
          ),
          const SizedBox(height: 20),
          FormFieldBox(
            label: 'Légende',
            hint: 'Écrivez une légende…',
            controller: caption,
            lines: 4,
          ),
          if (parts.isNotEmpty) ...[
            Text(
              '${parts.length} partie${parts.length > 1 ? 's' : ''} ajoutée${parts.length > 1 ? 's' : ''}',
              style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 12),
            ReorderableListView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: parts.length,
              onReorderItem: (old, newIndex) {
                setState(() {
                  parts.insert(newIndex, parts.removeAt(old));
                  cover = 0;
                });
                save();
              },
              itemBuilder: (c, i) {
                final p = parts[i];
                return Card(
                  key: ValueKey(p),
                  child: ListTile(
                    leading: Text('${i + 1}'),
                    title: Text(
                      '${p['title'] ?? p['filename'] ?? 'Mémo'}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    subtitle: Text(
                      p['type'] == 'text' ? '${p['content']}' : '${p['type']}',
                      maxLines: 2,
                    ),
                    onTap: () => p['type'] == 'text'
                        ? memo(edit: i)
                        : openScreen(
                            context,
                            Scaffold(
                              appBar: AppBar(title: const Text('Aperçu')),
                              body: MediaView(
                                source: p['mediaUrl'],
                                type: p['mediaType'] ?? 'image',
                              ),
                            ),
                          ),
                    trailing: IconButton(
                      tooltip: 'Retirer la partie',
                      onPressed: () {
                        setState(() {
                          parts.removeAt(i);
                          cover = 0;
                        });
                        save();
                      },
                      icon: const Icon(Icons.close),
                    ),
                  ),
                );
              },
            ),
            if (widget.format == 'album')
              DropdownButtonFormField<int>(
                initialValue: cover,
                decoration: const InputDecoration(labelText: 'Couverture'),
                items: List.generate(
                  parts.length,
                  (i) => DropdownMenuItem(
                    value: i,
                    child: Text('Partie ${i + 1}'),
                  ),
                ),
                onChanged: (v) {
                  setState(() => cover = v!);
                  save();
                },
              ),
          ],
          if (busy)
            const Padding(
              padding: EdgeInsets.all(16),
              child: LinearProgressIndicator(),
            ),
          Wrap(
            spacing: 8,
            children: [
              if (widget.format != 'reel')
                OutlinedButton.icon(
                  onPressed: busy ? null : () => pick(),
                  icon: const Icon(Icons.photo_outlined),
                  label: const Text('Photos'),
                ),
              OutlinedButton.icon(
                onPressed: busy ? null : () => pick(video: true),
                icon: const Icon(Icons.videocam_outlined),
                label: const Text('Vidéo'),
              ),
              OutlinedButton.icon(
                onPressed: busy
                    ? null
                    : () => pick(video: widget.format == 'reel', camera: true),
                icon: const Icon(Icons.camera_alt_outlined),
                label: const Text('Caméra'),
              ),
              if (widget.format == 'album')
                OutlinedButton.icon(
                  onPressed: busy ? null : () => memo(),
                  icon: const Icon(Icons.notes),
                  label: const Text('Mémo'),
                ),
            ],
          ),
          const SizedBox(height: 16),
          _option(
            Icons.alternate_email,
            'Mentionner une personne',
            () => mention(),
          ),
          _option(Icons.tag, 'Ajouter des hashtags', () async {
            final previous = hashtagPattern
                .allMatches(caption.text)
                .map((m) => m[1]!.toLowerCase())
                .toSet();
            final chosen = await Navigator.push<Set<String>>(
              context,
              MaterialPageRoute(
                builder: (_) => HashtagScreen(selected: previous),
              ),
            );
            if (!mounted || chosen == null) return;
            var value = caption.text.replaceAllMapped(
              hashtagPattern,
              (m) => chosen.contains(m[1]!.toLowerCase()) ? m[0]! : '',
            );
            final added = chosen.difference(previous);
            if (added.isNotEmpty) {
              value =
                  '${value.trimRight()} ${added.map((tag) => '#$tag').join(' ')}';
            }
            caption.text = value.trim();
          }),
          FormFieldBox(
            label: 'Localisation (facultatif)',
            controller: location,
            hint: 'Ville ou lieu',
          ),
          if (widget.format == 'post')
            _option(
              Icons.people_outline,
              'Inviter des collaborateurs',
              () => mention(collab: true),
            ),
          ...collaborators.map(
            (p) => Chip(
              label: Text(displayName(p)),
              onDeleted: () {
                setState(() => collaborators.remove(p));
                save();
              },
            ),
          ),
          _option(Icons.auto_awesome_outlined, 'Assistance IA', suggestion),
          const SizedBox(height: 24),
          OutlinedButton(
            onPressed: busy
                ? null
                : () async {
                    await save();
                    if (context.mounted) Navigator.pop(context);
                  },
            child: const Text('Enregistrer et fermer'),
          ),
        ],
      ),
    ),
  );
  Widget _option(IconData icon, String title, VoidCallback tap) => Column(
    children: [
      ListTile(
        contentPadding: EdgeInsets.zero,
        leading: Icon(icon),
        title: Text(title, style: const TextStyle(fontSize: 14)),
        trailing: const Icon(Icons.chevron_right, size: 18),
        onTap: busy ? null : tap,
      ),
      const Divider(height: 1),
    ],
  );
}

class DraftsScreen extends StatelessWidget {
  const DraftsScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Brouillons')),
    body: FutureBuilder(
      future: SessionScope.of(context).readDraft('creations'),
      builder: (c, s) {
        if (!s.hasData || s.data!.isEmpty) {
          return const EmptyState(
            title: 'Aucun brouillon',
            message: 'Vos créations sauvegardées apparaîtront ici.',
          );
        }
        return ListView(
          children: s.data!.values.whereType<Map>().map((raw) {
            final d = Map<String, dynamic>.from(raw);
            return ListTile(
              leading: const Icon(Icons.drafts_outlined),
              title: Text(
                '${d['content']}'.isEmpty ? 'Sans titre' : '${d['content']}',
                maxLines: 2,
              ),
              subtitle: Text('${d['format']}'),
              onTap: () => Navigator.pushReplacement(
                context,
                MaterialPageRoute(
                  builder: (_) => ComposerScreen(
                    format: d['format'],
                    groupId: d['groupId'],
                    draft: d,
                  ),
                ),
              ),
            );
          }).toList(),
        );
      },
    ),
  );
}

class PersonPicker extends StatefulWidget {
  final String title;
  const PersonPicker({super.key, this.title = 'Nouvelle conversation'});
  @override
  State<PersonPicker> createState() => _PersonPickerState();
}

class _PersonPickerState extends State<PersonPicker> {
  final query = TextEditingController();
  Future<dynamic>? future;
  @override
  void dispose() {
    query.dispose();
    super.dispose();
  }

  void search() => setState(
    () => future = SessionScope.of(
      context,
    ).api.get('/api/social/search/users', {'q': query.text.trim()}),
  );
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text(widget.title)),
    body: Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: TextField(
            controller: query,
            onSubmitted: (_) => search(),
            decoration: InputDecoration(
              hintText: 'Rechercher une personne',
              prefixIcon: const Icon(Icons.search),
              suffixIcon: IconButton(
                tooltip: 'Rechercher',
                onPressed: search,
                icon: const Icon(Icons.arrow_forward),
              ),
            ),
          ),
        ),
        if (future != null)
          Expanded(
            child: AsyncPanel(
              future: future!,
              retry: search,
              builder: (data) {
                final self = SessionScope.of(context).id;
                final list = rows(data)
                    .where(
                      (p) =>
                          p['type'] != 'community' &&
                          p['type'] != 'group' &&
                          '${p['id']}' != self,
                    )
                    .toList();
                return list.isEmpty
                    ? const EmptyState(
                        title: 'Aucun résultat',
                        message: 'Essayez un autre nom.',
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
                                subtitle: Text('@${p['username'] ?? ''}'),
                                onTap: () => Navigator.pop(context, p),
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
