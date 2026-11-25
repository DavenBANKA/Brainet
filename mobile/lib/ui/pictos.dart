// Pictogrammes extraits tels quels des SVG des composants Figma
// (tool/figma/extraire_picto.py) : géométrie et épaisseurs exactes.
// Les couleurs sont des rôles résolus selon le thème (BrainetColors).
import 'package:flutter/widgets.dart';
import 'package:path_parsing/path_parsing.dart';

import 'tokens.dart';

/// Couleur d'une forme : rôle du thème ou couleur fixe (ex. J'aime rouge).
@immutable
class BrainetRole {
  const BrainetRole._(this.nom) : couleur = null;
  const BrainetRole.fixe(Color this.couleur) : nom = 'fixe';
  final String nom;
  final Color? couleur;
  static const texte = BrainetRole._('texte');
  static const secondaire = BrainetRole._('secondaire');
  static const fond = BrainetRole._('fond');
  static const surface = BrainetRole._('surface');
  static const jaime = BrainetRole._('jaime');

  Color resoudre(BrainetColors c) => switch (nom) {
        'texte' => c.texte,
        'secondaire' => c.texteSecondaire,
        'fond' => c.fond,
        'surface' => c.surface,
        'jaime' => c.jaime,
        _ => couleur!,
      };
}

/// Une forme : tracé SVG rempli et/ou tracé au trait.
@immutable
class BrainetForme {
  const BrainetForme(this.d, {this.remplissage, this.trait, this.epaisseur = 1, this.interieur = false, this.evenOdd = false});
  final String d;
  final BrainetRole? remplissage;
  final BrainetRole? trait;
  final double epaisseur;
  /// Trait masqué par la forme (trait « intérieur » de Figma).
  final bool interieur;
  final bool evenOdd;
}

@immutable
class BrainetPictogramme {
  const BrainetPictogramme(this.taille, this.formes);
  final Size taille;
  final List<BrainetForme> formes;
}

/// Affiche un pictogramme à sa taille Figma (ou [taille]).
/// [couleur] remplace les rôles « texte » (ex. icône grise, ou blanche sur média).
class Pictogramme extends StatelessWidget {
  const Pictogramme(this.pic, {super.key, this.couleur, this.taille});
  final BrainetPictogramme pic;
  final Color? couleur;
  final Size? taille;
  @override
  Widget build(BuildContext context) => SizedBox.fromSize(
        size: taille ?? pic.taille,
        child: CustomPaint(painter: _Peintre(pic, BrainetColors.of(context), couleur)),
      );
}

final _chemins = <String, Path>{};
Path _chemin(String d) => _chemins.putIfAbsent(d, () {
      final p = Path();
      writeSvgPathDataToPath(d, _Proxy(p));
      return p;
    });

class _Proxy extends PathProxy {
  _Proxy(this.p);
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

class _Peintre extends CustomPainter {
  _Peintre(this.pic, this.c, this.couleur);
  final BrainetPictogramme pic;
  final BrainetColors c;
  final Color? couleur;

  Color _col(BrainetRole r) => (couleur != null && r.nom == 'texte') ? couleur! : r.resoudre(c);

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / pic.taille.width, size.height / pic.taille.height);
    for (final f in pic.formes) {
      final p = Path.from(_chemin(f.d))..fillType = f.evenOdd ? PathFillType.evenOdd : PathFillType.nonZero;
      if (f.remplissage != null) canvas.drawPath(p, Paint()..color = _col(f.remplissage!));
      if (f.trait != null) {
        final paint = Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = f.epaisseur
          ..strokeCap = StrokeCap.round
          ..strokeJoin = StrokeJoin.round
          ..color = _col(f.trait!);
        if (f.interieur) {
          canvas.save();
          canvas.clipPath(p);
          canvas.drawPath(p, paint);
          canvas.restore();
        } else {
          canvas.drawPath(p, paint);
        }
      }
    }
  }

  @override
  bool shouldRepaint(_Peintre old) => old.pic != pic || old.couleur != couleur || old.c != c;
}

// ——— Pictogrammes du Figma (En-tête du fil, Navigation inférieure, Actions sociales) ———
const picPlus = BrainetPictogramme(Size(22, 22), [
    BrainetForme('M 11,0 L 11,11 M 11,11 L 11,22 M 11,11 L 0,11 M 11,11 L 22,11', trait: BrainetRole.texte, epaisseur: 1.6),
]);
const picCloche = BrainetPictogramme(Size(22, 22), [
    BrainetForme('M 9.411,19.2507 C 9.572,19.5294 9.804,19.7608 10.082,19.9217 C 10.361,20.0826 10.677,20.1673 10.999,20.1673 C 11.321,20.1673 11.637,20.0826 11.916,19.9217 C 12.194,19.7608 12.426,19.5294 12.587,19.2507 M 2.99,14.049 C 2.87,14.1803 2.791,14.3435 2.762,14.5189 C 2.733,14.6943 2.756,14.8742 2.828,15.0367 C 2.9,15.1993 3.017,15.3376 3.166,15.4347 C 3.315,15.5318 3.488,15.5835 3.666,15.5837 L 18.333,15.5837 C 18.511,15.5837 18.684,15.5322 18.833,15.4353 C 18.982,15.3383 19.1,15.2002 19.172,15.0378 C 19.244,14.8753 19.267,14.6954 19.238,14.5201 C 19.21,14.3447 19.131,14.1814 19.011,14.05 C 17.792,12.7931 16.5,11.4574 16.5,7.333 C 16.5,5.8742 15.92,4.4751 14.889,3.4436 C 13.857,2.412 12.458,1.8325 11,1.8325 C 9.541,1.8325 8.142,2.412 7.11,3.4436 C 6.079,4.4751 5.499,5.8742 5.499,7.333 C 5.499,11.4574 4.206,12.7931 2.99,14.049 Z', trait: BrainetRole.texte, epaisseur: 1.6),
]);
const picReglages = BrainetPictogramme(Size(22, 22), [
    BrainetForme('M 8.865,3.7921 C 8.915,3.2608 9.162,2.7673 9.557,2.4082 C 9.952,2.0491 10.466,1.8501 11,1.8501 C 11.534,1.8501 12.048,2.0491 12.443,2.4082 C 12.838,2.7673 13.085,3.2608 13.135,3.7921 C 13.166,4.1354 13.278,4.4663 13.464,4.7568 C 13.649,5.0473 13.902,5.2889 14.2,5.4611 C 14.499,5.6333 14.834,5.7311 15.178,5.7461 C 15.523,5.7612 15.865,5.693 16.178,5.5475 C 16.663,5.3273 17.212,5.2955 17.72,5.4582 C 18.227,5.6208 18.655,5.9664 18.922,6.4276 C 19.188,6.8889 19.274,7.4327 19.161,7.9534 C 19.049,8.4741 18.747,8.9343 18.314,9.2445 C 18.032,9.4423 17.801,9.7052 17.643,10.0108 C 17.484,10.3164 17.401,10.6559 17.401,11.0003 C 17.401,11.3448 17.484,11.6842 17.643,11.9898 C 17.801,12.2955 18.032,12.5583 18.314,12.7562 C 18.747,13.0664 19.049,13.5266 19.161,14.0473 C 19.274,14.5679 19.188,15.1118 18.922,15.573 C 18.655,16.0343 18.227,16.3798 17.72,16.5425 C 17.212,16.7052 16.663,16.6733 16.178,16.4531 C 15.865,16.3076 15.523,16.2395 15.178,16.2546 C 14.834,16.2696 14.499,16.3674 14.2,16.5396 C 13.902,16.7118 13.649,16.9534 13.464,17.2439 C 13.278,17.5344 13.166,17.8653 13.135,18.2085 C 13.085,18.7399 12.838,19.2333 12.443,19.5924 C 12.048,19.9516 11.534,20.1506 11,20.1506 C 10.466,20.1506 9.952,19.9516 9.557,19.5924 C 9.162,19.2333 8.915,18.7399 8.865,18.2085 C 8.834,17.8652 8.722,17.5342 8.536,17.2435 C 8.351,16.9529 8.098,16.7113 7.8,16.539 C 7.501,16.3668 7.165,16.2691 6.821,16.2541 C 6.477,16.2392 6.134,16.3074 5.821,16.4531 C 5.336,16.6733 4.787,16.7052 4.279,16.5425 C 3.772,16.3798 3.344,16.0343 3.077,15.573 C 2.811,15.1118 2.725,14.5679 2.838,14.0473 C 2.95,13.5266 3.252,13.0664 3.685,12.7562 C 3.967,12.5583 4.198,12.2955 4.357,11.9898 C 4.515,11.6842 4.598,11.3448 4.598,11.0003 C 4.598,10.6559 4.515,10.3164 4.357,10.0108 C 4.198,9.7052 3.967,9.4423 3.685,9.2445 C 3.253,8.9341 2.951,8.4741 2.839,7.9538 C 2.727,7.4335 2.812,6.89 3.079,6.4291 C 3.345,5.9682 3.773,5.6227 4.28,5.4598 C 4.786,5.2968 5.335,5.3281 5.82,5.5475 C 6.133,5.693 6.476,5.7612 6.82,5.7461 C 7.164,5.7311 7.5,5.6333 7.798,5.4611 C 8.097,5.2889 8.349,5.0473 8.535,4.7568 C 8.72,4.4663 8.832,4.1354 8.863,3.7921 M 13.749,11.0007 C 13.749,12.5194 12.518,13.7507 10.999,13.7507 C 9.48,13.7507 8.249,12.5194 8.249,11.0007 C 8.249,9.4819 9.48,8.2507 10.999,8.2507 C 12.518,8.2507 13.749,9.4819 13.749,11.0007 Z', trait: BrainetRole.texte, epaisseur: 1.6),
]);
const picInfo = BrainetPictogramme(Size(22, 22), [
    BrainetForme('M 11,14.6669 L 11,10.9999 M 11,7.333 L 11.009,7.333 M 20.167,10.9999 C 20.167,16.0629 16.063,20.1673 11,20.1673 C 5.937,20.1673 1.833,16.0629 1.833,10.9999 C 1.833,5.9369 5.937,1.8325 11,1.8325 C 16.063,1.8325 20.167,5.9369 20.167,10.9999 Z', trait: BrainetRole.texte, epaisseur: 1.6),
]);
const picAccueilActif = BrainetPictogramme(Size(22, 22), [
    BrainetForme('M 0,8.5556 L 11,0 L 22,8.5556 L 22,22 L 14.6667,22 L 14.6667,13.4444 L 7.3333,13.4444 L 7.3333,22 L 0,22 L 0,8.5556 Z', remplissage: BrainetRole.texte),
    BrainetForme('M 0,8.5556 L 11,0 L 22,8.5556 L 22,22 L 14.6667,22 L 14.6667,13.4444 L 7.3333,13.4444 L 7.3333,22 L 0,22 L 0,8.5556 Z', trait: BrainetRole.texte, epaisseur: 3.2, interieur: true),
]);
const picAccueil = BrainetPictogramme(Size(22, 22), [
    BrainetForme('M 0,8.5556 L 11,0 L 22,8.5556 L 22,22 L 14.667,22 L 14.667,13.4444 L 7.333,13.4444 L 7.333,22 L 0,22 L 0,8.5556 Z', trait: BrainetRole.secondaire, epaisseur: 3.2, interieur: true),
]);
const picExplorer = BrainetPictogramme(Size(22, 22), [
    BrainetForme('M 19.25,19.2501 L 15.272,15.2718 M 17.417,10.0833 C 17.417,14.1334 14.133,17.4167 10.083,17.4167 C 6.033,17.4167 2.75,14.1334 2.75,10.0833 C 2.75,6.0332 6.033,2.75 10.083,2.75 C 14.133,2.75 17.417,6.0332 17.417,10.0833 Z', trait: BrainetRole.texte, epaisseur: 1.6),
]);
const picExplorerActif = BrainetPictogramme(Size(22, 22), [
    BrainetForme('M 19.25,19.2501 L 15.272,15.2718 M 17.417,10.0833 C 17.417,14.1334 14.133,17.4167 10.083,17.4167 C 6.033,17.4167 2.75,14.1334 2.75,10.0833 C 2.75,6.0332 6.033,2.75 10.083,2.75 C 14.133,2.75 17.417,6.0332 17.417,10.0833 Z', trait: BrainetRole.texte, epaisseur: 2.2),
]);
const picReels = BrainetPictogramme(Size(22, 22), [
    BrainetForme('M 11.272,3.1758 L 11.272,3.176 M 11.272,3.176 L 14.04,6.802 M 11.272,3.176 L 15.492,1.9255 C 16.501,1.6505 17.509,2.2005 17.784,3.1172 L 18.517,5.5005 L 14.04,6.802 M 11.272,3.176 L 3.117,5.5922 C 2.201,5.8672 1.651,6.8755 1.926,7.8839 L 2.751,10.0839 M 14.04,6.802 L 14.04,6.8021 M 14.04,6.802 L 8.506,8.4106 M 2.751,10.0839 L 8.506,8.4106 M 2.751,10.0839 L 19.251,10.0839 L 19.251,17.4172 C 19.251,17.9035 19.057,18.3698 18.714,18.7136 C 18.37,19.0574 17.903,19.2506 17.417,19.2506 L 4.584,19.2506 C 4.098,19.2506 3.631,19.0574 3.288,18.7136 C 2.944,18.3698 2.751,17.9035 2.751,17.4172 L 2.751,10.0839 Z M 8.506,8.4106 L 5.665,4.8372 M 8.506,8.4106 L 8.507,8.4113', trait: BrainetRole.texte, epaisseur: 1.6),
]);
const picReelsActif = BrainetPictogramme(Size(22, 22), [

]);
const picMessages = BrainetPictogramme(Size(22, 22), [
    BrainetForme('M 2.742,14.98 C 2.876,15.3201 2.906,15.6926 2.828,16.0499 L 1.851,19.0659 C 1.82,19.2189 1.828,19.3773 1.875,19.5262 C 1.922,19.6752 2.006,19.8096 2.12,19.9169 C 2.233,20.0241 2.372,20.1006 2.524,20.1391 C 2.675,20.1775 2.834,20.1767 2.985,20.1366 L 6.113,19.2218 C 6.451,19.1549 6.8,19.1841 7.121,19.3061 C 9.078,20.2203 11.296,20.4137 13.382,19.8522 C 15.469,19.2907 17.29,18.0104 18.524,16.2372 C 19.758,14.464 20.327,12.3118 20.129,10.1603 C 19.931,8.0089 18.98,5.9965 17.443,4.4781 C 15.905,2.9597 13.882,2.033 11.728,1.8615 C 9.574,1.6899 7.429,2.2845 5.671,3.5404 C 3.913,4.7963 2.655,6.6328 2.119,8.7257 C 1.583,10.8187 1.804,13.0338 2.742,14.98 Z', trait: BrainetRole.texte, epaisseur: 1.6),
]);
const picMessagesActif = BrainetPictogramme(Size(22, 22), [
    BrainetForme('M 2.742,14.98 C 2.876,15.32 2.906,15.693 2.828,16.05 L 1.851,19.066 C 1.82,19.219 1.828,19.377 1.875,19.526 C 1.922,19.675 2.006,19.81 2.12,19.917 C 2.233,20.024 2.372,20.101 2.524,20.139 C 2.675,20.178 2.834,20.177 2.985,20.137 L 6.113,19.222 C 6.451,19.155 6.8,19.184 7.121,19.306 C 9.078,20.22 11.296,20.414 13.382,19.852 C 15.469,19.291 17.29,18.01 18.524,16.237 C 19.758,14.464 20.327,12.312 20.129,10.16 C 19.931,8.009 18.98,5.996 17.443,4.478 C 15.905,2.96 13.882,2.033 11.728,1.861 C 9.574,1.69 7.429,2.285 5.671,3.54 C 3.913,4.796 2.655,6.633 2.119,8.726 C 1.583,10.819 1.804,13.034 2.742,14.98 Z', trait: BrainetRole.texte, epaisseur: 2.2),
]);
const picJaime = BrainetPictogramme(Size(24, 24), [
    BrainetForme('M 1.9992,9.5001 C 1.9992,8.3873 2.3368,7.3007 2.9674,6.3837 C 3.598,5.4668 4.4919,4.7627 5.5311,4.3644 C 6.5703,3.9662 7.7058,3.8925 8.7877,4.1531 C 9.8697,4.4137 10.8471,4.9963 11.5909,5.8241 C 11.6433,5.8801 11.7067,5.9247 11.777,5.9553 C 11.8474,5.9858 11.9233,6.0015 12,6.0015 C 12.0767,6.0015 12.1525,5.9858 12.2229,5.9553 C 12.2933,5.9247 12.3566,5.8801 12.409,5.8241 C 13.1505,4.9909 14.1282,4.4034 15.2118,4.1396 C 16.2955,3.8759 17.4339,3.9484 18.4753,4.3475 C 19.5168,4.7467 20.412,5.4535 21.0418,6.374 C 21.6716,7.2944 22.006,8.3848 22.0007,9.5001 C 22.0007,11.7901 20.5006,13.5001 19.0005,15.0001 L 13.5081,20.3132 C 13.3217,20.5272 13.092,20.6991 12.8341,20.8175 C 12.5762,20.9359 12.296,20.9981 12.0123,20.9998 C 11.7285,21.0016 11.4476,20.943 11.1882,20.8279 C 10.9288,20.7128 10.6969,20.5438 10.5079,20.3322 L 4.9994,15.0001 C 3.4993,13.5001 1.9992,11.8001 1.9992,9.5001 Z', trait: BrainetRole.texte, epaisseur: 1.6),
]);
const picJaimeActif = BrainetPictogramme(Size(24, 24), [
    BrainetForme('M 20.344,5.5478 C 18.126,3.4626 14.539,3.4626 12.321,5.5478 L 12,5.8508 L 11.679,5.5478 C 9.461,3.4626 5.874,3.4626 3.656,5.5478 C 1.447,7.633 1.447,11.0282 3.656,13.1224 L 12,20.9999 L 20.344,13.1224 C 22.553,11.0282 22.553,7.633 20.344,5.5478 Z', remplissage: BrainetRole.jaime),
]);
const picCommenter = BrainetPictogramme(Size(24, 24), [
    BrainetForme('M 2.991,16.342 C 3.138,16.7129 3.171,17.1194 3.085,17.5091 L 2.02,20.7993 C 1.986,20.9662 1.994,21.139 2.046,21.3015 C 2.097,21.464 2.189,21.6107 2.313,21.7277 C 2.436,21.8447 2.588,21.9281 2.753,21.9701 C 2.918,22.012 3.091,22.0111 3.256,21.9674 L 6.669,20.9693 C 7.037,20.8964 7.418,20.9283 7.768,21.0613 C 9.904,22.0586 12.323,22.2696 14.599,21.6571 C 16.875,21.0446 18.861,19.6479 20.208,17.7135 C 21.555,15.779 22.175,13.4312 21.959,11.0842 C 21.743,8.7371 20.705,6.5418 19.028,4.8854 C 17.352,3.229 15.144,2.218 12.794,2.0309 C 10.445,1.8437 8.105,2.4924 6.187,3.8624 C 4.269,5.2325 2.896,7.2359 2.312,9.5191 C 1.727,11.8024 1.968,14.2188 2.991,16.342 Z', trait: BrainetRole.texte, epaisseur: 1.6),
]);
const picRepublier = BrainetPictogramme(Size(23, 23), [
    BrainetForme('M 16.292,9.5834 L 20.125,5.7501 L 16.292,1.9167 M 20.125,5.7501 L 4.792,5.7501 C 4.283,5.7501 3.796,5.952 3.436,6.3115 C 3.077,6.6709 2.875,7.1584 2.875,7.6667 L 2.875,10.5417 M 6.708,13.4167 L 2.875,17.2501 L 6.708,21.0834 M 2.875,17.2501 L 18.208,17.2501 C 18.717,17.2501 19.204,17.0481 19.564,16.6887 C 19.923,16.3293 20.125,15.8417 20.125,15.3334 L 20.125,12.4584', trait: BrainetRole.texte, epaisseur: 1.5333),
]);
const picRepublierActif = BrainetPictogramme(Size(23, 23), [
    BrainetForme('M 16.292,9.5834 L 20.125,5.7501 L 16.292,1.9167 M 20.125,5.7501 L 4.792,5.7501 C 4.283,5.7501 3.796,5.952 3.436,6.3115 C 3.077,6.6709 2.875,7.1584 2.875,7.6667 L 2.875,10.5417 M 6.708,13.4167 L 2.875,17.2501 L 6.708,21.0834 M 2.875,17.2501 L 18.208,17.2501 C 18.717,17.2501 19.204,17.0481 19.564,16.6887 C 19.923,16.3293 20.125,15.8417 20.125,15.3334 L 20.125,12.4584 M 8.625,11.5001 L 10.542,13.4167 L 14.375,9.5834', trait: BrainetRole.texte, epaisseur: 2.1083),
]);
const picPartager = BrainetPictogramme(Size(24, 24), [
    BrainetForme('M 21.855,2.1472 L 10.914,13.0858 M 14.536,21.6846 C 14.574,21.7793 14.64,21.8601 14.725,21.9162 C 14.811,21.9722 14.911,22.0009 15.013,21.9983 C 15.115,21.9956 15.214,21.9619 15.296,21.9016 C 15.378,21.8412 15.44,21.7571 15.473,21.6606 L 21.974,2.6613 C 22.006,2.5727 22.012,2.4768 21.991,2.3849 C 21.971,2.2929 21.925,2.2087 21.858,2.1421 C 21.791,2.0755 21.707,2.0292 21.615,2.0087 C 21.523,1.9882 21.427,1.9943 21.339,2.0263 L 2.337,8.5261 C 2.241,8.5592 2.156,8.621 2.096,8.7033 C 2.036,8.7855 2.002,8.8843 1.999,8.9862 C 1.997,9.0882 2.025,9.1886 2.081,9.2738 C 2.138,9.359 2.218,9.4251 2.313,9.4631 L 10.244,12.643 C 10.494,12.7433 10.722,12.8934 10.913,13.0842 C 11.104,13.2749 11.255,13.5024 11.356,13.7529 L 14.536,21.6846 Z', trait: BrainetRole.texte, epaisseur: 1.6),
]);
const picFavori = BrainetPictogramme(Size(20, 20), [
    BrainetForme('M 14.168,2.4993 C 14.61,2.4993 15.034,2.6749 15.347,2.9875 C 15.66,3.3001 15.835,3.724 15.835,4.1661 L 15.835,16.6673 C 15.835,16.8133 15.797,16.9566 15.724,17.0831 C 15.651,17.2096 15.546,17.3147 15.42,17.3879 C 15.294,17.4612 15.151,17.5 15.005,17.5005 C 14.859,17.501 14.715,17.4631 14.588,17.3907 L 10.828,15.2422 C 10.576,15.0984 10.291,15.0227 10.001,15.0227 C 9.711,15.0227 9.426,15.0984 9.174,15.2422 L 5.413,17.3907 C 5.286,17.4631 5.143,17.501 4.997,17.5005 C 4.851,17.5 4.708,17.4612 4.582,17.3879 C 4.455,17.3147 4.35,17.2096 4.278,17.0831 C 4.205,16.9566 4.166,16.8133 4.166,16.6673 L 4.166,4.1661 C 4.166,3.724 4.342,3.3001 4.655,2.9875 C 4.967,2.6749 5.391,2.4993 5.833,2.4993 L 14.168,2.4993 Z', trait: BrainetRole.texte, epaisseur: 1.6),
]);
const picFavoriActif = BrainetPictogramme(Size(20, 20), [
    BrainetForme('M 15.347,2.9875 C 15.034,2.6749 14.61,2.4993 14.168,2.4993 L 5.833,2.4993 C 5.391,2.4993 4.967,2.6749 4.655,2.9875 C 4.342,3.3001 4.166,3.724 4.166,4.1661 L 4.166,16.6673 C 4.166,16.8133 4.205,16.9566 4.278,17.0831 C 4.351,17.2096 4.455,17.3147 4.582,17.3879 C 4.708,17.4612 4.851,17.5 4.997,17.5005 C 5.143,17.501 5.287,17.4631 5.413,17.3907 L 9.174,15.2422 C 9.426,15.0984 9.711,15.0227 10.001,15.0227 C 10.291,15.0227 10.576,15.0984 10.828,15.2422 L 14.588,17.3907 C 14.715,17.4631 14.859,17.501 15.005,17.5005 C 15.151,17.5 15.294,17.4612 15.42,17.3879 C 15.546,17.3147 15.651,17.2096 15.724,17.0831 C 15.797,16.9566 15.835,16.8133 15.835,16.6673 L 15.835,4.1661 C 15.835,3.724 15.66,3.3001 15.347,2.9875 Z', remplissage: BrainetRole.texte, trait: BrainetRole.texte, epaisseur: 1.6),
]);

// ——— Publication : vidéo (Brainet/Social/Publication) ———
const picPause = BrainetPictogramme(Size(23, 23), [
    BrainetForme('M 0,-0.002 L 0,22.998 M 23,-0.002 L 23,22.998', trait: BrainetRole.texte, epaisseur: 1.6),
]);
const picSonCoupe = BrainetPictogramme(Size(23, 23), [
    BrainetForme('M 21.084,8.62 L 15.334,14.37 M 15.334,8.62 L 21.084,14.37 M 10.542,4.501 C 10.542,4.368 10.502,4.238 10.428,4.127 C 10.353,4.016 10.248,3.929 10.124,3.878 C 10.001,3.827 9.865,3.814 9.734,3.84 C 9.604,3.866 9.483,3.93 9.389,4.024 L 6.145,7.266 C 6.02,7.392 5.871,7.492 5.707,7.56 C 5.543,7.628 5.367,7.662 5.19,7.662 L 2.874,7.662 C 2.62,7.662 2.376,7.763 2.197,7.943 C 2.017,8.122 1.916,8.366 1.916,8.62 L 1.916,14.37 C 1.916,14.624 2.017,14.868 2.197,15.048 C 2.376,15.227 2.62,15.328 2.874,15.328 L 5.19,15.328 C 5.367,15.328 5.543,15.363 5.707,15.431 C 5.871,15.498 6.02,15.598 6.145,15.724 L 9.388,18.967 C 9.482,19.062 9.603,19.126 9.734,19.152 C 9.865,19.179 10.001,19.165 10.125,19.114 C 10.248,19.063 10.354,18.976 10.428,18.865 C 10.502,18.754 10.542,18.623 10.542,18.489 L 10.542,4.501 Z', trait: BrainetRole.texte, epaisseur: 1.6),
]);
const picChargementVideo = BrainetPictogramme(Size(23, 23), [
    BrainetForme('M 20.12,11.498 C 20.12,13.319 19.55,15.094 18.48,16.567 C 17.41,18.041 15.9,19.138 14.17,19.7 C 12.43,20.263 10.57,20.263 8.83,19.7 C 7.1,19.137 5.59,18.041 4.52,16.567 C 3.45,15.093 2.87,13.319 2.88,11.497 C 2.88,9.676 3.45,7.901 4.52,6.428 C 5.59,4.954 7.1,3.858 8.83,3.295 C 10.57,2.732 12.43,2.732 14.17,3.295', trait: BrainetRole.texte, epaisseur: 1.6),
]);
const picVideoIndisponible = BrainetPictogramme(Size(23, 23), [
    BrainetForme('M 10.216,5.75 L 13.417,5.75 C 13.925,5.75 14.413,5.95 14.772,6.31 C 15.132,6.67 15.334,7.16 15.334,7.66 L 15.334,10.06 L 20.363,7.13 C 20.436,7.08 20.519,7.06 20.603,7.06 C 20.688,7.06 20.771,7.08 20.844,7.12 C 20.917,7.17 20.978,7.23 21.02,7.3 C 21.062,7.37 21.084,7.46 21.084,7.54 L 21.084,15.39 M 15.334,15.33 C 15.334,15.84 15.132,16.33 14.772,16.69 C 14.413,17.05 13.925,17.25 13.417,17.25 L 3.833,17.25 C 3.324,17.25 2.837,17.05 2.477,16.69 C 2.118,16.33 1.916,15.84 1.916,15.33 L 1.916,7.66 C 1.916,7.16 2.118,6.67 2.477,6.31 C 2.837,5.95 3.324,5.75 3.833,5.75 L 5.75,5.75 M 1.916,1.91 L 21.084,21.08', trait: BrainetRole.texte, epaisseur: 1.6),
]);

/// « Badge officiel » : badge-check Lucide plein (couleur du texte), coche en couleur de fond.
/// Repère 24 : affiché à 14 px, le trait de 2 donne les 1,17 px du Figma.
const picBadgeOfficiel = BrainetPictogramme(Size(24, 24), [
  BrainetForme(
    'M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z',
    remplissage: BrainetRole.texte,
  ),
  BrainetForme('m16 9-5.5 5.5L8 12', trait: BrainetRole.fond, epaisseur: 2),
]);
