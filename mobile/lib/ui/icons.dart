// Icônes et pictogrammes vectoriels du Figma « Brainet Mobile ».
// Les icônes sont celles de Lucide (même dessin que les cadres « arrow-left »,
// « eye »… du Figma), tracées ici directement (rendu synchrone, épaisseur de
// trait exacte en pixels comme dans Figma). Généré depuis lucide-static.
import 'package:flutter/widgets.dart';
import 'package:path_parsing/path_parsing.dart';

/// Une icône Lucide : tracés dans un repère 24 × 24.
@immutable
class BrainetIconData {
  const BrainetIconData(this.paths);
  final List<String> paths;
}

/// Icône au trait. [epaisseur] est en pixels écran, comme dans Figma
/// (1,6 px pour une icône de 20 px, 1,7 px pour la flèche de retour…).
class BrainetIcon extends StatelessWidget {
  const BrainetIcon(this.icon, {super.key, this.taille = 20, this.epaisseur = 1.6, required this.couleur});
  final BrainetIconData icon;
  final double taille;
  final double epaisseur;
  final Color couleur;

  @override
  Widget build(BuildContext context) => SizedBox.square(
        dimension: taille,
        child: CustomPaint(painter: _IconPainter(icon, epaisseur, couleur)),
      );
}

final _cache = <String, Path>{};
Path _path(String d) => _cache.putIfAbsent(d, () {
      final p = Path();
      writeSvgPathDataToPath(d, _PathProxy(p));
      return p;
    });

class _PathProxy extends PathProxy {
  _PathProxy(this.p);
  final Path p;
  @override
  void moveTo(double x, double y) => p.moveTo(x, y);
  @override
  void lineTo(double x, double y) => p.lineTo(x, y);
  @override
  void cubicTo(double x1, double y1, double x2, double y2, double x3, double y3) => p.cubicTo(x1, y1, x2, y2, x3, y3);
  @override
  void close() => p.close();
}

class _IconPainter extends CustomPainter {
  _IconPainter(this.icon, this.epaisseur, this.couleur);
  final BrainetIconData icon;
  final double epaisseur;
  final Color couleur;

  @override
  void paint(Canvas canvas, Size size) {
    final k = size.width / 24;
    canvas.scale(k);
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = epaisseur / k
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round
      ..color = couleur
      ..isAntiAlias = true;
    for (final d in icon.paths) {
      canvas.drawPath(_path(d), paint);
    }
  }

  @override
  bool shouldRepaint(_IconPainter old) => old.icon != icon || old.epaisseur != epaisseur || old.couleur != couleur;
}

/// Forme pleine d'un pictogramme (logo, barre système…).
@immutable
class BrainetShape {
  const BrainetShape(this.d, {required this.fill, this.evenOdd = false});
  final String d;
  final Color fill;
  final bool evenOdd;
}

/// Pictogramme à formes pleines, dans son repère d'origine.
@immutable
class BrainetVector {
  const BrainetVector(this.size, this.offset, this.shapes);
  final Size size;
  final Offset offset;
  final List<BrainetShape> shapes;
}

class BrainetPicto extends StatelessWidget {
  const BrainetPicto(this.vector, {super.key, this.couleur});
  final BrainetVector vector;
  /// Remplace toutes les couleurs (barre système du thème clair).
  final Color? couleur;
  @override
  Widget build(BuildContext context) => SizedBox.fromSize(
        size: vector.size,
        child: CustomPaint(painter: _PictoPainter(vector, couleur)),
      );
}

class _PictoPainter extends CustomPainter {
  _PictoPainter(this.v, this.couleur);
  final BrainetVector v;
  final Color? couleur;
  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / v.size.width, size.height / v.size.height);
    canvas.translate(v.offset.dx, v.offset.dy);
    for (final s in v.shapes) {
      final p = Path.from(_path(s.d))..fillType = s.evenOdd ? PathFillType.evenOdd : PathFillType.nonZero;
      canvas.drawPath(p, Paint()..color = couleur ?? s.fill..isAntiAlias = true);
    }
  }

  @override
  bool shouldRepaint(_PictoPainter old) => old.v != v || old.couleur != couleur;
}

abstract final class BrainetIcons {
  /// lucide « arrow-left »
  static const retour = BrainetIconData([
    'm12 19-7-7 7-7',
    'M19 12H5',
  ]);
  /// lucide « eye »
  static const oeil = BrainetIconData([
    'M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0',
    'M9.0 12.0a3.0 3.0 0 1 0 6.0 0a3.0 3.0 0 1 0 -6.0 0',
  ]);
  /// lucide « eye-off »
  static const oeilBarre = BrainetIconData([
    'M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49',
    'M14.084 14.158a3 3 0 0 1-4.242-4.242',
    'M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143',
    'm2 2 20 20',
  ]);
  /// lucide « calendar-days »
  static const calendrier = BrainetIconData([
    'M8 2v3',
    'M16 2v3',
    'M5.0 3.0h14.0a2.0 2.0 0 0 1 2.0 2.0v14.0a2.0 2.0 0 0 1 -2.0 2.0h-14.0a2.0 2.0 0 0 1 -2.0 -2.0v-14.0a2.0 2.0 0 0 1 2.0 -2.0z',
    'M3 9h18',
    'M8 13h.01',
    'M12 13h.01',
    'M16 13h.01',
    'M8 17h.01',
    'M12 17h.01',
    'M16 17h.01',
  ]);
  /// lucide « chevron-down »
  static const chevronBas = BrainetIconData([
    'm6 9 6 6 6-6',
  ]);
  /// lucide « chevron-right »
  static const chevronDroite = BrainetIconData([
    'm9 18 6-6-6-6',
  ]);
  /// lucide « users »
  static const personnes = BrainetIconData([
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2',
    'M16 3.128a4 4 0 0 1 0 7.744',
    'M22 21v-2a4 4 0 0 0-3-3.87',
    'M5.0 7.0a4.0 4.0 0 1 0 8.0 0a4.0 4.0 0 1 0 -8.0 0',
  ]);
  /// lucide « shield-check »
  static const bouclierCoche = BrainetIconData([
    'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z',
    'm9 12 2 2 4-4',
  ]);
  /// lucide « file-check »
  static const documentCoche = BrainetIconData([
    'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z',
    'M14 2v5a1 1 0 0 0 1 1h5',
    'm9 15 2 2 4-4',
  ]);
  /// lucide « check »
  static const coche = BrainetIconData([
    'M20 6 9 17l-5-5',
  ]);
  /// lucide « loader-circle »
  static const chargement = BrainetIconData([
    'M21 12a9 9 0 1 1-6.219-8.56',
  ]);
  /// lucide « info »
  static const info = BrainetIconData([
    'M2.0 12.0a10.0 10.0 0 1 0 20.0 0a10.0 10.0 0 1 0 -20.0 0',
    'M12 16v-4',
    'M12 8h.01',
  ]);
  /// lucide « mail »
  static const courrier = BrainetIconData([
    'm22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7',
    'M4.0 4.0h16.0a2.0 2.0 0 0 1 2.0 2.0v12.0a2.0 2.0 0 0 1 -2.0 2.0h-16.0a2.0 2.0 0 0 1 -2.0 -2.0v-12.0a2.0 2.0 0 0 1 2.0 -2.0z',
  ]);
  /// lucide « link-2-off »
  static const lienRompu = BrainetIconData([
    'M9 17H7A5 5 0 0 1 7 7',
    'M15 7h2a5 5 0 0 1 4 8',
    'M8 12L12 12',
    'M2 2L22 22',
  ]);
  /// lucide « circle-help »
  static const aide = BrainetIconData([
    'M2.0 12.0a10.0 10.0 0 1 0 20.0 0a10.0 10.0 0 1 0 -20.0 0',
    'M9 9.5a3 2.5 0 016 0c0 2-2 2-3 3.5',
    'M12 17h.01',
  ]);
  /// lucide « circle-alert »
  static const alerte = BrainetIconData([
    'M2.0 12.0a10.0 10.0 0 1 0 20.0 0a10.0 10.0 0 1 0 -20.0 0',
    'M12 8L12 12',
    'M12 16L12.01 16',
  ]);
  /// lucide « circle »
  static const cercle = BrainetIconData([
    'M2.0 12.0a10.0 10.0 0 1 0 20.0 0a10.0 10.0 0 1 0 -20.0 0',
  ]);
  /// « G » Google officiel (Bouton Google du Figma), repère 20 × 20.
  static const google = BrainetVector(Size(20, 20), Offset(-72, -16), [
    BrainetShape('M91.6 26.23C91.6 25.52 91.54 24.84 91.42 24.18H82V28.06H87.38C87.2684 28.6725 87.0335 29.256 86.6898 29.7751C86.346 30.2942 85.9004 30.7382 85.38 31.08V33.59H88.62C90.52 31.84 91.6 29.26 91.6 26.23V26.23Z', fill: Color(0xFF4285F4)),
    BrainetShape('M81.9999 36C84.6999 36 86.9599 35.1 88.6199 33.59L85.3799 31.08C84.4799 31.68 83.3299 32.04 81.9999 32.04C79.3999 32.04 77.1999 30.28 76.4099 27.92H73.0699V30.51C73.9046 32.1618 75.1813 33.5496 76.7579 34.5189C78.3346 35.4881 80.1492 36.0009 81.9999 36Z', fill: Color(0xFF34A853)),
    BrainetShape('M76.41 27.92C75.9898 26.6746 75.9898 25.3254 76.41 24.08V21.49H73.0736C72.3678 22.8884 72 24.4332 72 26C72 27.5668 72.3678 29.1116 73.0736 30.51L76.41 27.92Z', fill: Color(0xFFFBBC05)),
    BrainetShape('M81.9999 19.9609C83.4699 19.9609 84.7899 20.4709 85.8299 21.4709L88.6999 18.6009C86.8875 16.8994 84.4857 15.9674 81.9999 16.0009C80.1492 16 78.3346 16.5127 76.7579 17.482C75.1813 18.4513 73.9046 19.8391 73.0699 21.4909L76.4099 24.0809C77.1999 21.7209 79.3999 19.9609 81.9999 19.9609Z', fill: Color(0xFFEA4335)),
  ]);
}
