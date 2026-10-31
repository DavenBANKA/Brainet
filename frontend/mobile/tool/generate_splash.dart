import 'dart:io';
import 'package:image/image.dart' as img;

Future<void> main() async {
  final source = img.decodePng(
    await File(
      'assets/Logo abstrait blanc sur fond transparent.png',
    ).readAsBytes(),
  )!;
  const density = 4;
  const logoSize = 116 * density;
  // Android 12 renders this canvas at 288 dp and masks its outer third.
  // Keep the original logo inside that safe area, at the same 116 dp as Flutter.
  const canvasSize = 288 * density;
  final logo = img.copyResize(
    source,
    width: logoSize,
    height: logoSize,
    interpolation: img.Interpolation.average,
  );
  final canvas = img.Image(
    width: canvasSize,
    height: canvasSize,
    numChannels: 4,
  );
  img.compositeImage(
    canvas,
    logo,
    dstX: (canvasSize - logoSize) ~/ 2,
    dstY: (canvasSize - logoSize) ~/ 2,
  );
  final directory = Directory('android/app/src/main/res/drawable-nodpi');
  await directory.create(recursive: true);
  await File(
    '${directory.path}/splash_logo.png',
  ).writeAsBytes(img.encodePng(logo));
  await File(
    '${directory.path}/splash_android12.png',
  ).writeAsBytes(img.encodePng(canvas));
}
