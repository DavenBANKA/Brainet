import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import '../ui/widgets.dart';

Rect cropWindow(double side, double ratio) => ratio >= 1
    ? Rect.fromLTWH(0, (side - side / ratio) / 2, side, side / ratio)
    : Rect.fromLTWH((side - side * ratio) / 2, 0, side * ratio, side);

class CropResult {
  final Uint8List bytes;
  final bool edited;
  const CropResult(this.bytes, this.edited);
}

/// Creates a new PNG when edited; never overwrites the original gallery file.
class CropScreen extends StatefulWidget {
  final Uint8List bytes;
  const CropScreen({super.key, required this.bytes});
  @override
  State<CropScreen> createState() => _CropScreenState();
}

class _CropScreenState extends State<CropScreen> {
  ui.Image? photo;
  int turns = 0;
  double? ratio;
  double zoom = 1, startZoom = 1, side = 358;
  Offset pan = Offset.zero, lastFocal = Offset.zero;
  bool busy = false;
  String? error;
  @override
  void initState() {
    super.initState();
    decode();
  }

  Future<void> decode() async {
    try {
      final codec = await ui.instantiateImageCodec(
        widget.bytes,
        targetWidth: 4096,
        allowUpscaling: false,
      );
      final frame = await codec.getNextFrame();
      codec.dispose();
      if (!mounted) {
        frame.image.dispose();
        return;
      }
      setState(() => photo = frame.image);
    } catch (_) {
      if (mounted) {
        setState(() => error = 'Cette photo ne peut pas être ouverte.');
      }
    }
  }

  @override
  void dispose() {
    photo?.dispose();
    super.dispose();
  }

  Size get rotated => turns.isEven
      ? Size(photo!.width.toDouble(), photo!.height.toDouble())
      : Size(photo!.height.toDouble(), photo!.width.toDouble());
  Rect get frame => cropWindow(side, ratio ?? rotated.aspectRatio);
  double get scale =>
      math.max(frame.width / rotated.width, frame.height / rotated.height) *
      zoom;
  Offset get maximumPan => Offset(
    math.max(0, (rotated.width * scale - frame.width) / 2),
    math.max(0, (rotated.height * scale - frame.height) / 2),
  );
  void reset() => setState(() {
    turns = 0;
    ratio = null;
    zoom = 1;
    pan = Offset.zero;
  });
  Future<void> finish() async {
    if (photo == null || busy) return;
    if (turns == 0 && ratio == null && zoom == 1 && pan == Offset.zero) {
      Navigator.pop(context, CropResult(widget.bytes, false));
      return;
    }
    setState(() => busy = true);
    try {
      final outputScale = math.min(
        2048 / math.max(frame.width, frame.height),
        1 / scale,
      );
      final width = math.max(1, (frame.width * outputScale).round()),
          height = math.max(1, (frame.height * outputScale).round());
      final recorder = ui.PictureRecorder();
      final canvas = Canvas(recorder)
        ..scale(width / frame.width, height / frame.height)
        ..translate(-frame.left, -frame.top);
      painter(mask: false).paint(canvas, Size.square(side));
      final picture = recorder.endRecording();
      final output = await picture.toImage(width, height);
      picture.dispose();
      final bytes = await output.toByteData(format: ui.ImageByteFormat.png);
      output.dispose();
      if (bytes == null) throw StateError('Image indisponible');
      if (mounted) {
        Navigator.pop(context, CropResult(bytes.buffer.asUint8List(), true));
      }
    } catch (e) {
      if (mounted) showError(context, 'Le recadrage a échoué. Réessayez.');
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  _CropPainter painter({bool mask = true}) => _CropPainter(
    photo!,
    frame,
    turns,
    scale,
    Offset(pan.dx * maximumPan.dx, pan.dy * maximumPan.dy),
    mask,
  );
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      leading: IconButton(
        tooltip: 'Retour',
        onPressed: busy ? null : () => Navigator.pop(context),
        icon: const FigmaIcon('imgArrowLeft'),
      ),
      title: const Text('Cadrer les médias'),
      centerTitle: true,
      actions: [
        TextButton(
          onPressed: busy || photo == null ? null : finish,
          child: Text(busy ? 'Traitement…' : 'Suivant'),
        ),
      ],
    ),
    body: error != null
        ? EmptyState(title: 'Photo indisponible', message: error!)
        : photo == null
        ? const Center(child: CircularProgressIndicator())
        : ListView(
            padding: const EdgeInsets.all(16),
            children: [
              const Text(
                '2 · Ajuster sans modifier l’original',
                style: TextStyle(fontSize: 11, color: Color(0xffa3a3a3)),
              ),
              const SizedBox(height: 20),
              const Text(
                'Pincez pour zoomer · Glissez pour repositionner',
                style: TextStyle(fontSize: 13, color: Color(0xffa3a3a3)),
              ),
              const SizedBox(height: 12),
              LayoutBuilder(
                builder: (context, constraints) {
                  side = constraints.maxWidth;
                  return Semantics(
                    label: 'Zone de recadrage de la photo',
                    child: GestureDetector(
                      onScaleStart: (details) {
                        startZoom = zoom;
                        lastFocal = details.localFocalPoint;
                      },
                      onScaleUpdate: busy
                          ? null
                          : (details) => setState(() {
                              zoom = (startZoom * details.scale).clamp(1, 4);
                              final delta = details.localFocalPoint - lastFocal;
                              lastFocal = details.localFocalPoint;
                              final limit = maximumPan;
                              pan = Offset(
                                limit.dx == 0
                                    ? 0
                                    : (pan.dx + delta.dx / limit.dx).clamp(
                                        -1,
                                        1,
                                      ),
                                limit.dy == 0
                                    ? 0
                                    : (pan.dy + delta.dy / limit.dy).clamp(
                                        -1,
                                        1,
                                      ),
                              );
                            }),
                      child: ClipRect(
                        child: CustomPaint(
                          size: Size.square(side),
                          painter: painter(),
                        ),
                      ),
                    ),
                  );
                },
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                children: [
                  for (final choice in <String, double?>{
                    'Original': null,
                    'Carré 1:1': 1,
                    'Portrait 4:5': .8,
                    'Paysage 16:9': 16 / 9,
                  }.entries)
                    ChoiceChip(
                      label: Text(choice.key),
                      selectedColor: Theme.of(context).colorScheme.onSurface,
                      labelStyle: TextStyle(
                        color: ratio == choice.value
                            ? Theme.of(context).scaffoldBackgroundColor
                            : Theme.of(context).colorScheme.onSurface,
                      ),
                      selected: ratio == choice.value,
                      showCheckmark: false,
                      onSelected: busy
                          ? null
                          : (_) => setState(() {
                              ratio = choice.value;
                              pan = Offset.zero;
                              zoom = 1;
                            }),
                    ),
                ],
              ),
              Slider(
                value: zoom,
                min: 1,
                max: 4,
                label: 'Zoom ${zoom.toStringAsFixed(1)}',
                onChanged: busy
                    ? null
                    : (value) => setState(() => zoom = value),
              ),
              Wrap(
                spacing: 8,
                children: [
                  ActionChip(
                    label: const Text('Rotation 90°'),
                    onPressed: busy
                        ? null
                        : () => setState(() {
                            turns = (turns + 1) % 4;
                            pan = Offset.zero;
                          }),
                  ),
                  ActionChip(
                    label: const Text('Réinitialiser'),
                    onPressed: busy ? null : reset,
                  ),
                ],
              ),
            ],
          ),
  );
}

class _CropPainter extends CustomPainter {
  final ui.Image image;
  final Rect frame;
  final int turns;
  final double scale;
  final Offset pan;
  final bool mask;
  _CropPainter(
    this.image,
    this.frame,
    this.turns,
    this.scale,
    this.pan,
    this.mask,
  );
  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.translate(size.width / 2 + pan.dx, size.height / 2 + pan.dy);
    canvas.scale(scale);
    canvas.rotate(turns * math.pi / 2);
    canvas.drawImage(
      image,
      Offset(-image.width / 2, -image.height / 2),
      Paint()..filterQuality = FilterQuality.high,
    );
    canvas.restore();
    if (mask) {
      final cut = Path()
        ..fillType = PathFillType.evenOdd
        ..addRect(Offset.zero & size)
        ..addRect(frame);
      canvas.drawPath(cut, Paint()..color = Colors.black.withValues(alpha: .6));
      canvas.drawRect(
        frame,
        Paint()
          ..color = Colors.white
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _CropPainter old) =>
      old.image != image ||
      old.frame != frame ||
      old.scale != scale ||
      old.pan != pan ||
      old.turns != turns;
}
