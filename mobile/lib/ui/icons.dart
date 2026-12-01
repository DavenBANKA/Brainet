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
  /// lucide « external-link »
  static const lienExterne = BrainetIconData([
    'M15 3h6v6',
    'M10 14 21 3',
    'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6',
  ]);
  /// lucide « paperclip »
  static const trombone = BrainetIconData([
    'm16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551',
  ]);
  /// lucide « clock »
  static const horloge = BrainetIconData([
    'M2.0 12.0a10.0 10.0 0 1 0 20.0 0a10.0 10.0 0 1 0 -20.0 0',
    'M12 6v6l4 2',
  ]);
  /// lucide « receipt »
  static const recu = BrainetIconData([
    'M12 17V7',
    'M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8',
    'M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z',
  ]);
  /// lucide « ticket-percent »
  static const ticketPourcent = BrainetIconData([
    'M2 9a3 3 0 1 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 1 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z',
    'M9 9h.01',
    'm15 9-6 6',
    'M15 15h.01',
  ]);
  /// lucide « list »
  static const liste = BrainetIconData(['M3 12h.01', 'M3 18h.01', 'M3 6h.01', 'M8 12h13', 'M8 18h13', 'M8 6h13']);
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
  /// lucide « badge-check »
  static const badgeCoche = BrainetIconData([
    'M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z',
    'm16 9-5.5 5.5L8 12',
  ]);
  /// lucide « circle-plus »
  static const cerclePlus = BrainetIconData([
    'M2.0 12.0a10.0 10.0 0 1 0 20.0 0a10.0 10.0 0 1 0 -20.0 0',
    'M8 12h8',
    'M12 8v8',
  ]);
  /// lucide « clapperboard »
  static const clap = BrainetIconData([
    'm12.296 3.464 3.02 3.956',
    'M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z',
    'M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
    'm6.18 5.276 3.1 3.899',
  ]);
  /// lucide « copy »
  static const copier = BrainetIconData([
    'M10.0 8.0h10.0a2.0 2.0 0 0 1 2.0 2.0v10.0a2.0 2.0 0 0 1 -2.0 2.0h-10.0a2.0 2.0 0 0 1 -2.0 -2.0v-10.0a2.0 2.0 0 0 1 2.0 -2.0z',
    'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2',
  ]);
  /// lucide « download »
  static const telecharger = BrainetIconData([
    'M12 15V3',
    'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4',
    'm7 10 5 5 5-5',
  ]);
  /// lucide « file-x »
  static const fichierBarre = BrainetIconData([
    'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z',
    'M14 2v5a1 1 0 0 0 1 1h5',
    'm14.5 12.5-5 5',
    'm9.5 12.5 5 5',
  ]);
  /// lucide « flag »
  static const drapeau = BrainetIconData([
    'M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528',
  ]);
  /// lucide « globe »
  static const globe = BrainetIconData([
    'M2.0 12.0a10.0 10.0 0 1 0 20.0 0a10.0 10.0 0 1 0 -20.0 0',
    'M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20',
    'M2 12h20',
  ]);
  /// lucide « image »
  static const image = BrainetIconData([
    'M5.0 3.0h14.0a2.0 2.0 0 0 1 2.0 2.0v14.0a2.0 2.0 0 0 1 -2.0 2.0h-14.0a2.0 2.0 0 0 1 -2.0 -2.0v-14.0a2.0 2.0 0 0 1 2.0 -2.0z',
    'M7.0 9.0a2.0 2.0 0 1 0 4.0 0a2.0 2.0 0 1 0 -4.0 0',
    'm21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21',
  ]);
  /// lucide « layers »
  static const calques = BrainetIconData([
    'M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z',
    'M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12',
    'M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17',
  ]);
  /// lucide « link »
  static const lien = BrainetIconData([
    'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71',
    'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71',
  ]);
  /// lucide « message-circle »
  static const bulle = BrainetIconData([
    'M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719',
  ]);
  /// lucide « mic »
  static const micro = BrainetIconData([
    'M12 19v3',
    'M19 10v2a7 7 0 0 1-14 0v-2',
    'M12.0 2.0h0.0a3.0 3.0 0 0 1 3.0 3.0v7.0a3.0 3.0 0 0 1 -3.0 3.0h-0.0a3.0 3.0 0 0 1 -3.0 -3.0v-7.0a3.0 3.0 0 0 1 3.0 -3.0z',
  ]);
  /// lucide « search »
  static const recherche = BrainetIconData([
    'm21 21-4.34-4.34',
    'M3.0 11.0a8.0 8.0 0 1 0 16.0 0a8.0 8.0 0 1 0 -16.0 0',
  ]);
  /// lucide « send »
  static const envoyer = BrainetIconData([
    'M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z',
    'm21.854 2.147-10.94 10.939',
  ]);
  /// lucide « share »
  static const partagerSysteme = BrainetIconData([
    'M12 2v13',
    'm16 6-4-4-4 4',
    'M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8',
  ]);
  /// lucide « video-off »
  static const videoBarree = BrainetIconData([
    'M10.66 6H14a2 2 0 0 1 2 2v2.5l5.248-3.062A.5.5 0 0 1 22 7.87v8.196',
    'M16 16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2',
    'm2 2 20 20',
  ]);
  /// lucide « play »
  static const lecture = BrainetIconData(['M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z']);
  /// lucide « volume-2 »
  static const volume = BrainetIconData([
    'M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z',
    'M16 9a5 5 0 0 1 0 6',
    'M19.364 18.364a9 9 0 0 0 0-12.728',
  ]);
  /// lucide « volume-x »
  static const volumeCoupe = BrainetIconData([
    'M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298z',
    'm16.5 14.5 5-5',
    'm16.5 9.5 5 5',
  ]);
  /// lucide « wifi-off »
  static const wifiCoupe = BrainetIconData([
    'M12 20h.01',
    'M8.5 16.429a5 5 0 0 1 7 0',
    'M5 12.859a10 10 0 0 1 5.17-2.69',
    'M19 12.859a10 10 0 0 0-2.007-1.523',
    'M2 8.82a15 15 0 0 1 4.177-2.643',
    'M22 8.82a15 15 0 0 0-11.288-3.764',
    'm2 2 20 20',
  ]);
  /// lucide « circle-x »
  static const cercleCroix = BrainetIconData([
    'M2.0 12.0a10.0 10.0 0 1 0 20.0 0a10.0 10.0 0 1 0 -20.0 0',
    'm15 9-6 6',
    'm9 9 6 6',
  ]);
  /// lucide « history »
  static const historique = BrainetIconData([
    'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8',
    'M3 3v5h5',
    'M12 7v5l4 2',
  ]);
  /// lucide « grid-3x3 »
  static const grille = BrainetIconData([
    'M5.0 3.0h14.0a2.0 2.0 0 0 1 2.0 2.0v14.0a2.0 2.0 0 0 1 -2.0 2.0h-14.0a2.0 2.0 0 0 1 -2.0 -2.0v-14.0a2.0 2.0 0 0 1 2.0 -2.0z',
    'M3 9h18',
    'M3 15h18',
    'M9 3v18',
    'M15 3v18',
  ]);
  /// lucide « rectangle-vertical »
  static const rectangleVertical = BrainetIconData([
    'M7.0 2.0h10.0a2.0 2.0 0 0 1 2.0 2.0v16.0a2.0 2.0 0 0 1 -2.0 2.0h-10.0a2.0 2.0 0 0 1 -2.0 -2.0v-16.0a2.0 2.0 0 0 1 2.0 -2.0z',
  ]);
  /// lucide « at-sign »
  static const arobase = BrainetIconData([
    'M8.0 12.0a4.0 4.0 0 1 0 8.0 0a4.0 4.0 0 1 0 -8.0 0',
    'M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8',
  ]);
  /// lucide « hash »
  static const diese = BrainetIconData([
    'M4 9L20 9',
    'M4 15L20 15',
    'M10 3L8 21',
    'M16 3L14 21',
  ]);
  /// lucide « sparkles »
  static const etincelles = BrainetIconData([
    'M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z',
    'M20 2v4',
    'M22 4h-4',
    'M2.0 20.0a2.0 2.0 0 1 0 4.0 0a2.0 2.0 0 1 0 -4.0 0',
  ]);
  /// lucide « sliders-horizontal »
  static const reglagesHorizontaux = BrainetIconData([
    'M10 5H3',
    'M12 19H3',
    'M14 3v4',
    'M16 17v4',
    'M21 12h-9',
    'M21 19h-5',
    'M21 5h-7',
    'M8 10v4',
    'M8 12H3',
  ]);
  /// lucide « toggle-right »
  static const interrupteurActif = BrainetIconData([
    'M12.0 12.0a3.0 3.0 0 1 0 6.0 0a3.0 3.0 0 1 0 -6.0 0',
    'M9.0 5.0h6.0a7.0 7.0 0 0 1 7.0 7.0v0.0a7.0 7.0 0 0 1 -7.0 7.0h-6.0a7.0 7.0 0 0 1 -7.0 -7.0v-0.0a7.0 7.0 0 0 1 7.0 -7.0z',
  ]);
  /// lucide « toggle-left »
  static const interrupteur = BrainetIconData([
    'M6.0 12.0a3.0 3.0 0 1 0 6.0 0a3.0 3.0 0 1 0 -6.0 0',
    'M9.0 5.0h6.0a7.0 7.0 0 0 1 7.0 7.0v0.0a7.0 7.0 0 0 1 -7.0 7.0h-6.0a7.0 7.0 0 0 1 -7.0 -7.0v-0.0a7.0 7.0 0 0 1 7.0 -7.0z',
  ]);
  /// lucide « navigation »
  static const navigation = BrainetIconData([
  ]);
  /// lucide « type »
  static const texte = BrainetIconData([
    'M12 4v16',
    'M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2',
    'M9 20h6',
  ]);
  /// lucide « text »
  static const lignesTexte = BrainetIconData([
    'M21 5H3',
    'M15 12H3',
    'M17 19H3',
  ]);
  /// lucide « rotate-cw »
  static const rotation = BrainetIconData([
    'M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8',
    'M21 3v5h-5',
  ]);
  /// lucide « undo-2 »
  static const annuler = BrainetIconData([
    'M9 14 4 9l5-5',
    'M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11',
  ]);
  /// lucide « arrow-up »
  static const flecheHaut = BrainetIconData([
    'm5 12 7-7 7 7',
    'M12 19V5',
  ]);
  /// lucide « arrow-down »
  static const flecheBas = BrainetIconData([
    'M12 5v14',
    'm19 12-7 7-7-7',
  ]);
  /// lucide « circle-minus »
  static const cercleMoins = BrainetIconData([
    'M2.0 12.0a10.0 10.0 0 1 0 20.0 0a10.0 10.0 0 1 0 -20.0 0',
    'M8 12h8',
  ]);
  /// lucide « crop »
  static const recadrer = BrainetIconData([
    'M6 2v14a2 2 0 0 0 2 2h14',
    'M18 22V8a2 2 0 0 0-2-2H2',
  ]);
  /// lucide « triangle-alert »
  static const triangleAlerte = BrainetIconData([
    'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3',
    'M12 9v4',
    'M12 17h.01',
  ]);
  /// lucide « circle-question-mark »
  static const cercleQuestion = BrainetIconData([
    'M2.0 12.0a10.0 10.0 0 1 0 20.0 0a10.0 10.0 0 1 0 -20.0 0',
    'M9 9.5a3 2.5 0 016 0c0 2-2 2-3 3.5',
    'M12 17h.01',
  ]);
  /// lucide « chevron-left »
  static const chevronGauche = BrainetIconData([
    'm15 18-6-6 6-6',
  ]);
  /// lucide « languages »
  static const langues = BrainetIconData([
    'm5 8 6 6',
    'm4 14 6-6 2-3',
    'M2 5h12',
    'M7 2h1',
    'm22 22-5-10-5 10',
    'M14 18h6',
  ]);
  /// lucide « message-square »
  static const messageCarre = BrainetIconData([
    'M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z',
  ]);
  /// lucide « headphones »
  static const casque = BrainetIconData([
    'M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3',
  ]);
  /// lucide « user-round-x »
  static const utilisateurRetire = BrainetIconData([
    'm16.5 16.5 5 5',
    'M2 21a8 8 0 0 1 11.531-7.18',
    'm21.5 16.5-5 5',
    'M5.0 8.0a5.0 5.0 0 1 0 10.0 0a5.0 5.0 0 1 0 -10.0 0',
  ]);
  /// lucide « moon »
  static const lune = BrainetIconData([
    'M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401',
  ]);
  /// lucide « mail-check »
  static const courrierCoche = BrainetIconData([
    'M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h8',
    'm22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7',
    'm16 19 2 2 4-4',
  ]);
  /// lucide « key-round »
  static const cle2 = BrainetIconData([
    'M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z',
    'M16.0 7.5a0.5 0.5 0 1 0 1.0 0a0.5 0.5 0 1 0 -1.0 0',
  ]);
  /// lucide « smartphone »
  static const smartphone = BrainetIconData([
    'M8.0 2.0h8.0a2.0 2.0 0 0 1 2.0 2.0v16.0a2.0 2.0 0 0 1 -2.0 2.0h-8.0a2.0 2.0 0 0 1 -2.0 -2.0v-16.0a2.0 2.0 0 0 1 2.0 -2.0z',
    'M12 18h.01',
  ]);
  /// lucide « monitor »
  static const ecran = BrainetIconData([
    'M4.0 3.0h16.0a2.0 2.0 0 0 1 2.0 2.0v10.0a2.0 2.0 0 0 1 -2.0 2.0h-16.0a2.0 2.0 0 0 1 -2.0 -2.0v-10.0a2.0 2.0 0 0 1 2.0 -2.0z',
    'M8 21L16 21',
    'M12 17L12 21',
  ]);
  /// lucide « bookmark-check »
  static const favoriCoche = BrainetIconData([
    'M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z',
    'm9 10 2 2 4-4',
  ]);
  /// lucide « x »
  static const fermer = BrainetIconData([
    'M18 6 6 18',
    'm6 6 12 12',
  ]);
  /// lucide « user-round »
  static const utilisateur = BrainetIconData(['M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0z', 'M20 21a8 8 0 0 0-16 0']);
  /// lucide « shield-check »
  static const bouclier = BrainetIconData([
    'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z',
    'm9 12 2 2 4-4',
  ]);
  /// lucide « contrast »
  static const contraste = BrainetIconData(['M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z', 'M12 18a6 6 0 0 0 0-12v12z']);
  /// lucide « star »
  static const etoile = BrainetIconData([
    'M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z',
  ]);
  /// lucide « gift »
  static const cadeau = BrainetIconData([
    'M4 8h16a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z',
    'M12 8v13',
    'M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7',
    'M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5',
  ]);
  /// lucide « log-out »
  static const deconnexion = BrainetIconData(['m16 17 5-5-5-5', 'M21 12H9', 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4']);
  /// lucide « pin »
  static const epingle = BrainetIconData(['M12 17v5', 'M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z']);
  /// lucide « circle-check »
  static const cercleCoche = BrainetIconData(['M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z', 'm9 12 2 2 4-4']);
  /// lucide « key-round »
  static const cle = BrainetIconData([
    'M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z',
    'M17 7.5a.5.5 0 1 1-1 0 .5.5 0 0 1 1 0z',
  ]);
  /// lucide « phone »
  static const telephone = BrainetIconData(['M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384']);
  /// lucide « video »
  static const video = BrainetIconData(['m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5', 'M4 6h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z']);
  /// lucide « smile »
  static const sourire = BrainetIconData(['M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z', 'M8 14s1.5 2 4 2 4-2 4-2', 'M9 9h.01', 'M15 9h.01']);
  /// lucide « reply »
  static const repondre = BrainetIconData(['M20 18v-2a4 4 0 0 0-4-4H4', 'm9 17-5-5 5-5']);
  /// lucide « forward »
  static const transferer = BrainetIconData(['m15 17 5-5-5-5', 'M4 18v-2a4 4 0 0 1 4-4h12']);
  /// lucide « file-text »
  static const fichier = BrainetIconData(['M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z', 'M14 2v5a1 1 0 0 0 1 1h5', 'M10 9H8', 'M16 13H8', 'M16 17H8']);
  /// lucide « plus »
  static const plus = BrainetIconData(['M5 12h14', 'M12 5v14']);
  /// lucide « camera »
  static const appareilPhoto = BrainetIconData(['M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z', 'M15 13a3 3 0 1 1-6 0 3 3 0 0 1 6 0z']);
  /// lucide « images »
  static const images = BrainetIconData(['m22 11-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16', 'M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2', 'M14 7a1 1 0 1 1-2 0 1 1 0 0 1 2 0z', 'M8 4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2z']);
  /// lucide « map-pin »
  static const repere = BrainetIconData(['M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0', 'M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0z']);
  /// lucide « pause »
  static const pause = BrainetIconData(['M15 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z', 'M6 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z']);
  /// lucide « square »
  static const carre = BrainetIconData(['M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z']);
  /// lucide « share-2 »
  static const partage = BrainetIconData(['M21 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', 'M9 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', 'M21 19a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', 'm8.59 13.51 6.83 3.98', 'm15.41 6.51-6.82 3.98']);
  /// lucide « maximize »
  static const agrandir = BrainetIconData(['M8 3H5a2 2 0 0 0-2 2v3', 'M21 8V5a2 2 0 0 0-2-2h-3', 'M3 16v3a2 2 0 0 0 2 2h3', 'M16 21h3a2 2 0 0 0 2-2v-3']);
  /// lucide « user »
  static const profil = BrainetIconData(['M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2', 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z']);
  /// lucide « shield-ban »
  static const bouclierBarre = BrainetIconData(['M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z', 'm4.243 5.21 14.39 12.472']);
  /// lucide « pencil »
  static const crayonSimple = BrainetIconData(['M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z', 'm15 5 4 4']);
  /// lucide « user-plus »
  static const ajouterPersonne = BrainetIconData(['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z', 'M19 8v6', 'M22 11h-6']);
  /// lucide « shield »
  static const bouclierSimple = BrainetIconData(['M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z']);
  /// lucide « user-minus »
  static const retirerPersonne = BrainetIconData(['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z', 'M22 11h-6']);
  /// lucide « arrow-right-left »
  static const echanger = BrainetIconData(['m16 3 4 4-4 4', 'M20 7H4', 'm8 21-4-4 4-4', 'M4 17h16']);
  /// lucide « newspaper »
  static const journal = BrainetIconData(['M15 18h-5', 'M18 14h-8', 'M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2', 'M10 6h8v4h-8V6z']);
  /// lucide « grip-vertical »
  static const poignee = BrainetIconData(['M10 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0z', 'M10 5a1 1 0 1 1-2 0 1 1 0 0 1 2 0z', 'M10 19a1 1 0 1 1-2 0 1 1 0 0 1 2 0z', 'M16 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0z', 'M16 5a1 1 0 1 1-2 0 1 1 0 0 1 2 0z', 'M16 19a1 1 0 1 1-2 0 1 1 0 0 1 2 0z']);
  /// lucide « user-check »
  static const personneValidee = BrainetIconData(['m16 11 2 2 4-4', 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z']);
  /// lucide « archive »
  static const archive = BrainetIconData(['M3 3h18a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z', 'M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8', 'M10 12h4']);
  /// lucide « lock »
  static const cadenasSimple = BrainetIconData(['M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z', 'M7 11V7a5 5 0 0 1 10 0v4']);
  /// lucide « music-2 »
  static const musique = BrainetIconData(['M14 18a4 4 0 1 1-8 0 4 4 0 0 1 8 0z', 'M12 18V2l7 4']);
  /// lucide « chart-no-axes-column »
  static const statistiques = BrainetIconData(['M5 21v-6', 'M12 21V3', 'M19 21V9']);
  /// lucide « compass »
  static const boussole = BrainetIconData(['M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z', 'm16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z']);
  /// lucide « square-pen »
  static const crayon = BrainetIconData(['M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7', 'M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z']);
  /// lucide « bell-off »
  static const clocheBarree = BrainetIconData(['M10.268 21a2 2 0 0 0 3.464 0', 'M17 17H4a1 1 0 0 1-.74-1.673C4.59 13.956 6 12.499 6 8a6 6 0 0 1 .258-1.742', 'm2 2 20 20', 'M8.668 3.01A6 6 0 0 1 18 8c0 2.687.77 4.653 1.707 6.05']);
  /// lucide « trash-2 »
  static const poubelle = BrainetIconData(['M10 11v6', 'M14 11v6', 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6', 'M3 6h18', 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2']);
  /// lucide « check-check »
  static const doubleCoche = BrainetIconData(['M18 6 7 17l-5-5', 'm22 10-7.5 7.5L13 16']);
  /// lucide « bookmark »
  static const favori = BrainetIconData(['m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z']);
  /// lucide « repeat-2 »
  static const republier = BrainetIconData(['m2 9 3-3 3 3', 'M13 18H7a2 2 0 0 1-2-2V6', 'm22 15-3 3-3-3', 'M11 6h6a2 2 0 0 1 2 2v10']);
  /// lucide « lock-keyhole »
  static const cadenas = BrainetIconData([
    'M13 16a1 1 0 1 1-2 0 1 1 0 0 1 2 0z',
    'M5 10h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z',
    'M7 10V7a5 5 0 0 1 10 0v3',
  ]);
  /// lucide « user-x »
  static const utilisateurBloque = BrainetIconData([
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2',
    'M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
    'm17 8 5 5',
    'm22 8-5 5',
  ]);
  /// lucide « ellipsis »
  static const options = BrainetIconData([
    'M11.0 12.0a1.0 1.0 0 1 0 2.0 0a1.0 1.0 0 1 0 -2.0 0',
    'M18.0 12.0a1.0 1.0 0 1 0 2.0 0a1.0 1.0 0 1 0 -2.0 0',
    'M4.0 12.0a1.0 1.0 0 1 0 2.0 0a1.0 1.0 0 1 0 -2.0 0',
  ]);
  /// lucide « heart »
  static const coeur = BrainetIconData([
    'M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5',
  ]);
  /// lucide « settings »
  static const reglages = BrainetIconData([
    'M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915',
    'M9.0 12.0a3.0 3.0 0 1 0 6.0 0a3.0 3.0 0 1 0 -6.0 0',
  ]);
  /// lucide « bell »
  static const cloche = BrainetIconData([
    'M10.268 21a2 2 0 0 0 3.464 0',
    'M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326',
  ]);

}
