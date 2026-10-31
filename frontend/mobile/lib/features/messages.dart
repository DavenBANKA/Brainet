import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:path_provider/path_provider.dart';
import 'package:record/record.dart';
import '../core/api.dart';
import '../core/session.dart';
import '../ui/widgets.dart';
import 'compose.dart';
import 'feed.dart';
import 'groups.dart';
import 'media.dart';

Future<void> startConversation(
  BuildContext context,
  Map<String, dynamic> person,
) async {
  final s = SessionScope.of(context);
  try {
    final r = await s.api.post('/api/messages/conversations/init', {
      'userId1': s.id,
      'type1': s.role,
      'userId2': person['id'] ?? person['uid'],
      'type2':
          person['user_type'] ??
          person['author_type'] ??
          person['type'] ??
          'student',
    });
    if (context.mounted) {
      await openScreen(
        context,
        ChatScreen(conversationId: r['conversationId'], person: person),
      );
    }
  } catch (e) {
    if (context.mounted) showError(context, e);
  }
}

class MessagesScreen extends StatefulWidget {
  const MessagesScreen({super.key});
  @override
  State<MessagesScreen> createState() => _MessagesScreenState();
}

class _MessagesScreenState extends State<MessagesScreen> {
  Future<dynamic>? future;
  String query = '';
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    future ??= fetch();
  }

  Future<dynamic> fetch() => SessionScope.of(
    context,
  ).api.get('/api/messages/conversations/${SessionScope.of(context).id}');
  void reload() => setState(() => future = fetch());
  Future<void> compose() async {
    final person = await openScreen<Map<String, dynamic>>(
      context,
      const PersonPicker(),
    );
    if (person != null && mounted) {
      await startConversation(context, person);
      if (mounted) reload();
    }
  }

  @override
  Widget build(BuildContext context) => SafeArea(
    child: Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 8, 8),
          child: Row(
            children: [
              const Expanded(
                child: Text(
                  'Messages',
                  style: TextStyle(fontSize: 24, fontWeight: FontWeight.w600),
                ),
              ),
              IconButton(
                tooltip: 'Nouvelle conversation',
                onPressed: compose,
                icon: const FigmaIcon('imgSquarePen'),
              ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.all(16),
          child: TextField(
            onChanged: (v) => setState(() => query = v.toLowerCase()),
            decoration: const InputDecoration(
              hintText: 'Rechercher une conversation',
              prefixIcon: Icon(Icons.search),
            ),
          ),
        ),
        Expanded(
          child: RefreshIndicator(
            onRefresh: () async {
              reload();
              await future;
            },
            child: ListView(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              children: [
                _category(
                  'Conversations',
                  'Échangez avec vos contacts',
                  'imgMessageCircle',
                  compose,
                ),
                _category(
                  'Groupes privés',
                  'Un espace pour vos proches',
                  'imgUsers',
                  () => openScreen(context, const GroupsScreen(private: true)),
                ),
                _category(
                  'Communautés',
                  'Rencontrez des personnes qui vous ressemblent',
                  'imgCompass',
                  () => openScreen(context, const GroupsScreen()),
                ),
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 20),
                  child: Text(
                    'Récents',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
                  ),
                ),
                AsyncPanel(
                  future: future!,
                  retry: reload,
                  builder: (data) {
                    final conversations = rows(data)
                        .where(
                          (p) => displayName(
                            Map<String, dynamic>.from(
                              p['otherParticipant'] ?? {},
                            ),
                          ).toLowerCase().contains(query),
                        )
                        .toList();
                    if (conversations.isEmpty) {
                      return const EmptyState(
                        title: 'Vos échanges commencent ici',
                        message:
                            'Écrivez à une personne pour ouvrir une conversation.',
                      );
                    }
                    return Column(
                      children: conversations.map((p) {
                        final person = Map<String, dynamic>.from(
                          p['otherParticipant'] ?? {},
                        );
                        return ListTile(
                          contentPadding: EdgeInsets.zero,
                          leading: Avatar(
                            name: displayName(person),
                            url: person['avatar_url'],
                            radius: 24,
                          ),
                          title: Text(
                            displayName(person),
                            style: const TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          subtitle: Text(
                            p['lastMessage']?['media_type'] == 'text'
                                ? '${p['lastMessage']?['content'] ?? ''}'
                                : p['lastMessage'] == null
                                ? 'Nouvelle conversation'
                                : 'Pièce jointe',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          trailing: Text(
                            relativeTime(p['lastMessage']?['created_at']),
                            style: const TextStyle(fontSize: 11),
                          ),
                          onTap: () async {
                            await openScreen(
                              context,
                              ChatScreen(
                                conversationId: '${p['id']}',
                                person: person,
                                blocked: p['blockedByMe'] == true,
                              ),
                            );
                            if (mounted) reload();
                          },
                        );
                      }).toList(),
                    );
                  },
                ),
              ],
            ),
          ),
        ),
      ],
    ),
  );
  Widget _category(
    String title,
    String subtitle,
    String icon,
    VoidCallback tap,
  ) => Card(
    margin: const EdgeInsets.only(bottom: 10),
    child: ListTile(
      leading: FigmaIcon(icon),
      title: Text(
        title,
        style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
      ),
      subtitle: Text(
        subtitle,
        style: const TextStyle(fontSize: 12, color: Color(0xffa3a3a3)),
      ),
      trailing: const Icon(Icons.chevron_right, size: 18),
      onTap: tap,
    ),
  );
}

class ChatScreen extends StatefulWidget {
  final String conversationId;
  final Map<String, dynamic> person;
  final bool blocked;
  const ChatScreen({
    super.key,
    required this.conversationId,
    required this.person,
    this.blocked = false,
  });
  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> with WidgetsBindingObserver {
  final input = TextEditingController(),
      scroll = ScrollController(),
      recorder = AudioRecorder();
  List<Map<String, dynamic>> messages = [];
  bool loading = true,
      sending = false,
      fetching = false,
      recording = false,
      blocked = false,
      active = true;
  Object? error;
  Timer? timer;
  Session? session;
  @override
  void initState() {
    super.initState();
    blocked = widget.blocked;
    WidgetsBinding.instance.addObserver(this);
    timer = Timer.periodic(const Duration(seconds: 5), (_) {
      if (active && ModalRoute.of(context)?.isCurrent == true) load();
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    session = SessionScope.of(context);
    if (loading && !fetching) load();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    active = state == AppLifecycleState.resumed;
    if (!active && recording) {
      recorder.cancel();
      setState(() => recording = false);
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    timer?.cancel();
    input.dispose();
    scroll.dispose();
    recorder.dispose();
    super.dispose();
  }

  Future<void> load() async {
    if (fetching || session == null) return;
    fetching = true;
    try {
      final data = rows(
        await session!.api.get(
          '/api/messages/messages/${widget.conversationId}',
        ),
      );
      if (mounted) {
        final changed = data.length != messages.length;
        setState(() {
          messages = data;
          loading = false;
          error = null;
        });
        if (changed) {
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (scroll.hasClients) {
              scroll.animateTo(
                scroll.position.maxScrollExtent,
                duration: const Duration(milliseconds: 200),
                curve: Curves.easeOut,
              );
            }
          });
        }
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

  Future<void> send({String? content, String type = 'text'}) async {
    if (sending || blocked) return;
    final text = (content ?? input.text).trim();
    if (text.isEmpty) return;
    setState(() => sending = true);
    try {
      await session!.api.post('/api/messages/messages', {
        'conversationId': widget.conversationId,
        'senderId': session!.id,
        'senderType': session!.role,
        'content': text,
        'mediaType': type,
      });
      if (content == null) input.clear();
      await load();
    } catch (e) {
      if (mounted) showError(context, e);
    } finally {
      if (mounted) setState(() => sending = false);
    }
  }

  Future<void> attachment() async {
    final choice = await showModalBottomSheet<String>(
      context: context,
      builder: (c) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(Icons.image_outlined),
              title: const Text('Photo'),
              onTap: () => Navigator.pop(c, 'image'),
            ),
            ListTile(
              leading: const Icon(Icons.videocam_outlined),
              title: const Text('Vidéo'),
              onTap: () => Navigator.pop(c, 'video'),
            ),
            ListTile(
              leading: const Icon(Icons.camera_alt_outlined),
              title: const Text('Prendre une photo'),
              onTap: () => Navigator.pop(c, 'camera'),
            ),
          ],
        ),
      ),
    );
    if (choice == null) return;
    try {
      final picker = ImagePicker();
      final file = choice == 'video'
          ? await picker.pickVideo(source: ImageSource.gallery)
          : await picker.pickImage(
              source: choice == 'camera'
                  ? ImageSource.camera
                  : ImageSource.gallery,
            );
      if (file == null) return;
      setState(() => sending = true);
      final result = await session!.api.upload(
        await file.readAsBytes(),
        file.name,
        mime: file.mimeType,
      );
      if (!mounted) return;
      setState(() => sending = false);
      await send(content: result['url'], type: result['type']);
    } catch (e) {
      if (mounted) showError(context, e);
    } finally {
      if (mounted) setState(() => sending = false);
    }
  }

  Future<void> voice() async {
    try {
      if (recording) {
        final path = await recorder.stop();
        if (!mounted) return;
        setState(() => recording = false);
        if (path != null) {
          setState(() => sending = true);
          final result = await session!.api.upload(
            await XFile(path).readAsBytes(),
            kIsWeb ? 'message.webm' : 'message.m4a',
            type: 'audio',
          );
          if (!mounted) return;
          setState(() => sending = false);
          await send(content: result['url'], type: 'audio');
        }
      } else {
        if (!await recorder.hasPermission()) {
          if (mounted) {
            showMessage(
              context,
              'Autorisez le microphone pour enregistrer un message vocal.',
            );
          }
          return;
        }
        final path = kIsWeb
            ? 'message.webm'
            : '${(await getTemporaryDirectory()).path}/brainet-voice-${DateTime.now().millisecondsSinceEpoch}.m4a';
        await recorder.start(
          RecordConfig(
            encoder: kIsWeb ? AudioEncoder.opus : AudioEncoder.aacLc,
          ),
          path: path,
        );
        if (mounted) setState(() => recording = true);
      }
    } catch (e) {
      if (mounted) showError(context, e);
    } finally {
      if (mounted) setState(() => sending = false);
    }
  }

  Future<void> menu() async {
    final action = await showModalBottomSheet<String>(
      context: context,
      builder: (c) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              title: Text(
                blocked ? 'Débloquer ce contact' : 'Bloquer ce contact',
              ),
              onTap: () => Navigator.pop(c, 'block'),
            ),
            ListTile(
              title: const Text('Signaler'),
              onTap: () => Navigator.pop(c, 'report'),
            ),
            ListTile(
              title: const Text('Supprimer la conversation'),
              onTap: () => Navigator.pop(c, 'delete'),
            ),
          ],
        ),
      ),
    );
    if (!mounted) return;
    try {
      if (action == 'block') {
        await session!.api.post(
          '/api/messages/conversations/${widget.conversationId}/${blocked ? 'unblock' : 'block'}',
          session!.identity,
        );
        if (mounted) setState(() => blocked = !blocked);
      } else if (action == 'report') {
        await openScreen(
          context,
          ReportScreen(
            targetId: '${widget.person['id']}',
            targetType: 'student',
          ),
        );
      } else if (action == 'delete' &&
          await confirm(
            context,
            'Supprimer cette conversation ?',
            'Elle sera masquée de votre liste.',
          )) {
        await session!.api.delete(
          '/api/messages/conversations/${widget.conversationId}',
          session!.identity,
        );
        if (mounted) Navigator.pop(context);
      }
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: Row(
        children: [
          Avatar(
            name: displayName(widget.person),
            url: widget.person['avatar_url'],
            radius: 17,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              displayName(widget.person),
              overflow: TextOverflow.ellipsis,
            ),
          ),
        ],
      ),
      actions: [
        IconButton(
          tooltip: 'Options',
          onPressed: menu,
          icon: const FigmaIcon('imgEllipsis'),
        ),
      ],
    ),
    body: Column(
      children: [
        if (error != null)
          MaterialBanner(
            content: Text('$error'),
            actions: [
              TextButton(onPressed: load, child: const Text('Réessayer')),
            ],
          ),
        Expanded(
          child: loading
              ? const Center(child: CircularProgressIndicator())
              : ListView(
                  controller: scroll,
                  padding: const EdgeInsets.all(16),
                  children: messages.map((m) {
                    final mine =
                        m['sender_id'] == session!.id ||
                        m['sender_id'] == session!.user?['uid'];
                    return Align(
                      alignment: mine
                          ? Alignment.centerRight
                          : Alignment.centerLeft,
                      child: GestureDetector(
                        onLongPress: !mine
                            ? null
                            : () async {
                                if (await confirm(
                                  context,
                                  'Supprimer le message ?',
                                  'Ce message sera retiré de la conversation.',
                                )) {
                                  try {
                                    await session!.api.delete(
                                      '/api/messages/message/${m['id']}',
                                      session!.identity,
                                    );
                                    await load();
                                  } catch (e) {
                                    if (context.mounted) showError(context, e);
                                  }
                                }
                              },
                        child: Container(
                          constraints: const BoxConstraints(maxWidth: 280),
                          margin: const EdgeInsets.only(bottom: 12),
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: mine
                                ? const Color(0xff262626)
                                : Theme.of(context).colorScheme.surface,
                            borderRadius: BorderRadius.circular(14),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              if (m['media_type'] == null ||
                                  m['media_type'] == 'text')
                                Text(
                                  '${m['content']}',
                                  style: TextStyle(
                                    color: mine ? Colors.white : null,
                                  ),
                                )
                              else
                                MediaView(
                                  source: m['content'],
                                  type: m['media_type'],
                                ),
                              const SizedBox(height: 5),
                              Text(
                                relativeTime(m['created_at']),
                                style: const TextStyle(
                                  fontSize: 10,
                                  color: Color(0xffa3a3a3),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  }).toList(),
                ),
        ),
        if (sending) const LinearProgressIndicator(),
        if (blocked)
          const Padding(
            padding: EdgeInsets.all(16),
            child: Text('Vous avez bloqué ce contact.'),
          )
        else
          SafeArea(
            top: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(4, 8, 8, 12),
              child: Row(
                children: [
                  IconButton(
                    tooltip: 'Joindre un média',
                    onPressed: sending || recording ? null : attachment,
                    icon: const FigmaIcon('imgPlus'),
                  ),
                  Expanded(
                    child: recording
                        ? const Text('Enregistrement… Appuyez sur Arrêter.')
                        : TextField(
                            controller: input,
                            maxLines: 4,
                            minLines: 1,
                            maxLength: 20000,
                            decoration: const InputDecoration(
                              hintText: 'Votre message…',
                              counterText: '',
                            ),
                          ),
                  ),
                  IconButton(
                    tooltip: recording ? 'Arrêter et envoyer' : 'Message vocal',
                    onPressed: sending ? null : voice,
                    icon: Icon(
                      recording ? Icons.stop_circle : Icons.mic_none,
                      color: recording ? Colors.redAccent : null,
                    ),
                  ),
                  if (!recording)
                    IconButton(
                      tooltip: 'Envoyer',
                      onPressed: sending ? null : () => send(),
                      icon: const FigmaIcon('imgSend'),
                    ),
                ],
              ),
            ),
          ),
      ],
    ),
  );
}
