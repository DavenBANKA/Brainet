import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:video_player/video_player.dart';
import 'package:just_audio/just_audio.dart';
import '../core/session.dart';
import '../core/api.dart';
import '../ui/widgets.dart';

class MediaView extends StatelessWidget {
  final dynamic source;
  final String type;
  final bool active;
  /// Vidéo plein cadre sans commandes (Reels : l'écran gère pause et son).
  final bool nu;
  const MediaView({
    super.key,
    required this.source,
    this.type = 'image',
    this.active = false,
    this.nu = false,
  });
  @override
  Widget build(BuildContext context) {
    if (source == null || '$source'.isEmpty) return const SizedBox.shrink();
    dynamic data = source;
    if (source is String &&
        ('$source'.startsWith('{') || '$source'.startsWith('['))) {
      try {
        data = jsonDecode(source);
      } catch (_) {
        return const Text('Média indisponible');
      }
    }
    if (data is List ||
        (data is Map &&
            (data['slides'] != null ||
                data['parts'] != null ||
                data['items'] != null))) {
      final parts = data is List
          ? data
          : data['slides'] ?? data['parts'] ?? data['items'];
      return AlbumView(
        parts: rows(parts),
        cover: data is Map ? (int.tryParse('${data['coverIndex']}') ?? 0) : 0,
      );
    }
    if (data is Map) {
      return MediaView(
        source: data['mediaUrl'] ?? data['url'],
        type: data['mediaType'] ?? data['type'] ?? 'image',
        active: active,
        nu: nu,
      );
    }
    final url = SessionScope.of(context).api.mediaUrl('$data');
    if (type == 'audio') return AudioView(url: url);
    if (['video', 'reel'].contains(type) ||
        RegExp(r'\.(mp4|webm|mov)(\?|$)').hasMatch(url)) {
      return VideoView(key: ValueKey(url), url: url, active: active, nu: nu);
    }
    return GestureDetector(
      onTap: () => openScreen(
        context,
        Scaffold(
          appBar: AppBar(),
          body: Center(
            child: InteractiveViewer(
              child: Image.network(
                url,
                errorBuilder: (_, e, s) =>
                    const Icon(Icons.broken_image_outlined),
              ),
            ),
          ),
        ),
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(12),
        child: Image.network(
          url,
          width: double.infinity,
          fit: BoxFit.cover,
          loadingBuilder: (c, w, p) => p == null
              ? w
              : const AspectRatio(
                  aspectRatio: 1,
                  child: Center(child: CircularProgressIndicator()),
                ),
          errorBuilder: (_, e, s) => const AspectRatio(
            aspectRatio: 1.4,
            child: Center(child: Text('Média indisponible')),
          ),
        ),
      ),
    );
  }
}

class AlbumView extends StatefulWidget {
  final List<Map<String, dynamic>> parts;
  final int cover;
  const AlbumView({super.key, required this.parts, this.cover = 0});
  @override
  State<AlbumView> createState() => _AlbumViewState();
}

class _AlbumViewState extends State<AlbumView> {
  int index = 0;
  late PageController pages;
  @override
  void initState() {
    super.initState();
    index = widget.parts.isEmpty
        ? 0
        : widget.cover.clamp(0, widget.parts.length - 1);
    pages = PageController(initialPage: index);
  }

  @override
  void dispose() {
    pages.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Column(
    children: [
      SizedBox(
        height: 360,
        child: PageView.builder(
          controller: pages,
          itemCount: widget.parts.length,
          onPageChanged: (i) => setState(() => index = i),
          itemBuilder: (c, i) {
            final p = widget.parts[i];
            return SingleChildScrollView(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (p['title'] != null)
                    Padding(
                      padding: const EdgeInsets.all(16),
                      child: Text(
                        '${p['title']}',
                        style: const TextStyle(
                          fontSize: 22,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  if (p['content'] != null)
                    Padding(
                      padding: const EdgeInsets.all(16),
                      child: Text('${p['content']}'),
                    ),
                  MediaView(
                    source: p['mediaUrl'] ?? p['url'],
                    type: p['mediaType'] ?? p['type'] ?? 'image',
                  ),
                ],
              ),
            );
          },
        ),
      ),
      Text(
        '${index + 1} / ${widget.parts.length}',
        style: Theme.of(context).textTheme.labelSmall,
      ),
    ],
  );
}

class VideoView extends StatefulWidget {
  final String url;
  final bool active, nu;
  const VideoView({super.key, required this.url, this.active = false, this.nu = false});
  @override
  State<VideoView> createState() => _VideoViewState();
}

class _VideoViewState extends State<VideoView> with WidgetsBindingObserver {
  late VideoPlayerController controller;
  bool ready = false, failed = false;
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    controller = VideoPlayerController.networkUrl(Uri.parse(widget.url));
    initialize();
  }

  Future<void> initialize() async {
    try {
      await controller.initialize().timeout(const Duration(seconds: 25));
      await controller.setLooping(true);
      if (!mounted) return;
      setState(() => ready = true);
      if (widget.active) await controller.play();
    } catch (_) {
      if (mounted) setState(() => failed = true);
    }
  }

  @override
  void didUpdateWidget(VideoView old) {
    super.didUpdateWidget(old);
    if (old.active != widget.active && ready) {
      widget.active ? controller.play() : controller.pause();
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed) controller.pause();
  }

  @override
  void deactivate() {
    controller.pause();
    super.deactivate();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (failed) {
      return const SizedBox(
        height: 200,
        child: Center(child: Text('Vidéo indisponible')),
      );
    }
    if (!ready) {
      if (widget.nu) return const SizedBox.expand();
      return const SizedBox(
        height: 240,
        child: Center(child: CircularProgressIndicator()),
      );
    }
    if (widget.nu) {
      final t = controller.value.size;
      return ClipRect(
        child: FittedBox(
          fit: BoxFit.cover,
          child: SizedBox(width: t.width <= 0 ? 1 : t.width, height: t.height <= 0 ? 1 : t.height, child: VideoPlayer(controller)),
        ),
      );
    }
    return AspectRatio(
      aspectRatio: controller.value.aspectRatio,
      child: Stack(
        alignment: Alignment.center,
        children: [
          VideoPlayer(controller),
          Positioned.fill(
            child: ValueListenableBuilder(
              valueListenable: controller,
              builder: (c, v, _) => GestureDetector(
                onTap: () {
                  v.isPlaying ? controller.pause() : controller.play();
                },
                child: ColoredBox(
                  color: Colors.transparent,
                  child: v.isPlaying
                      ? const SizedBox.expand()
                      : const Icon(
                          Icons.play_circle_outline,
                          size: 54,
                          color: Colors.white,
                        ),
                ),
              ),
            ),
          ),
          Positioned(
            bottom: 0,
            left: 0,
            right: 0,
            child: VideoProgressIndicator(controller, allowScrubbing: true),
          ),
          Positioned(
            right: 0,
            top: 0,
            child: IconButton(
              tooltip: 'Son',
              onPressed: () => setState(
                () =>
                    controller.setVolume(controller.value.volume == 0 ? 1 : 0),
              ),
              icon: Icon(
                controller.value.volume == 0
                    ? Icons.volume_off_outlined
                    : Icons.volume_up_outlined,
                color: Colors.white,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class AudioView extends StatefulWidget {
  final String url;
  const AudioView({super.key, required this.url});
  @override
  State<AudioView> createState() => _AudioViewState();
}

class _AudioViewState extends State<AudioView> {
  final player = AudioPlayer();
  bool ready = false, failed = false;
  @override
  void initState() {
    super.initState();
    player
        .setUrl(widget.url)
        .then((_) {
          if (mounted) setState(() => ready = true);
        })
        .catchError((Object e) {
          if (mounted) setState(() => failed = true);
        });
  }

  @override
  void dispose() {
    player.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      StreamBuilder<PlayerState>(
        stream: player.playerStateStream,
        builder: (c, s) => IconButton(
          tooltip: 'Lire le message vocal',
          onPressed: !ready
              ? null
              : () async {
                  if (player.processingState == ProcessingState.completed) {
                    await player.seek(Duration.zero);
                  }
                  player.playing ? player.pause() : player.play();
                },
          icon: Icon(player.playing ? Icons.pause : Icons.play_arrow),
        ),
      ),
      Text(failed ? 'Audio indisponible' : 'Message vocal'),
    ],
  );
}
