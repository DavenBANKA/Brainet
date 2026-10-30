import 'package:flutter_launcher_icons/main.dart' as launcher;
import 'dart:io';
import 'package:image/image.dart' as img;

Future<void> main() async {
  // Keep the supplied artwork unchanged, centered on a square canvas.
  final source = img.decodePng(
    await File(
      'assets/Emblème abstrait noir sur fond transparent.png',
    ).readAsBytes(),
  )!;
  final side = source.width > source.height ? source.width : source.height;
  final foreground = img.Image(width: side, height: side, numChannels: 4);
  img.compositeImage(
    foreground,
    source,
    dstX: (side - source.width) ~/ 2,
    dstY: (side - source.height) ~/ 2,
  );
  await Directory('assets/branding').create(recursive: true);
  await File(
    'assets/branding/brainet-foreground.png',
  ).writeAsBytes(img.encodePng(foreground));
  final background = img.Image(
    width: foreground.width,
    height: foreground.height,
    numChannels: 3,
  );
  img.fill(background, color: img.ColorRgb8(255, 255, 255));
  img.compositeImage(background, foreground);
  await File(
    'assets/branding/brainet-icon.png',
  ).writeAsBytes(img.encodePng(background));
  await launcher.createIconsFromArguments([]);
}
