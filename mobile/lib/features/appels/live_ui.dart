// Éléments visuels du live : cœurs (éclat au double tap, cœurs qui montent,
// combo), commentaires qui défilent puis s'effacent, feuille de commentaires,
// colonne d'actions et scène partagée (animateur + invités).
import 'dart:math';

import 'package:flutter/material.dart';
import 'package:flutter_webrtc/flutter_webrtc.dart' as rtc;

import '../../core/session.dart';
import 'appels.dart' show Visage;

const rose = Color(0xFFFE2C55);
const _palettes = [
  [Color(0xFFFF7AA8), Color(0xFFFF1F5A)],
  [Color(0xFFFFC56E), Color(0xFFFF5E62)],
  [Color(0xFFD7A2FF), Color(0xFFFF5FCB)],
  [Color(0xFFFFE98A), Color(0xFFFFAA3B)],
  [Color(0xFF8BE9FF), Color(0xFF3D8BFF)],
  [Color(0xFF9EFFC9), Color(0xFF18C99B)],
];
final _hasard = Random();

/// Cœur dégradé avec reflet et liseré blanc.
class CoeurDegrade extends StatelessWidget {
  const CoeurDegrade({super.key, required this.taille, required this.palette});
  final double taille;
  final int palette;
  @override
  Widget build(BuildContext context) {
    final p = _palettes[palette % _palettes.length];
    return SizedBox(
      width: taille,
      height: taille,
      child: Stack(alignment: Alignment.center, children: [
        Icon(Icons.favorite, size: taille, color: Colors.white.withValues(alpha: .85)),
        ShaderMask(
          shaderCallback: (r) => LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: p).createShader(r),
          child: Icon(Icons.favorite, size: taille * .9, color: Colors.white),
        ),
        Positioned(
          left: taille * .24,
          top: taille * .26,
          child: Container(width: taille * .16, height: taille * .1, decoration: BoxDecoration(color: Colors.white.withValues(alpha: .6), borderRadius: BorderRadius.circular(taille))),
        ),
      ]),
    );
  }
}

class _Eclat {
  _Eclat(this.position) : palette = _hasard.nextInt(_palettes.length), angle = (_hasard.nextDouble() - .5) * .6, id = UniqueKey();
  final Offset position;
  final int palette;
  final double angle;
  final Key id;
}

class _Monte {
  /// [depart] : point de départ (coordonnées écran) ; sinon le bas droit, près du bouton J'aime.
  _Monte([this.depart])
      : palette = _hasard.nextInt(_palettes.length),
        // Tailles variées : beaucoup de petits cœurs, quelques grands (14 à 64 px).
        taille = 14 + pow(_hasard.nextDouble(), 2.2).toDouble() * 50,
        oscillation = (12 + _hasard.nextDouble() * 34) * (_hasard.nextBool() ? 1 : -1),
        derive = (_hasard.nextDouble() - .5) * 260,
        hauteur = .55 + _hasard.nextDouble() * .4,
        duree = 2600 + _hasard.nextInt(2200),
        id = UniqueKey();
  final Offset? depart;
  final int palette, duree;
  final double taille, oscillation, derive, hauteur;
  final Key id;
}

/// Pilote des cœurs : `eclat` au double tap (avec combo), `monter` pour chaque j'aime.
class Coeurs extends ChangeNotifier {
  final _eclats = <_Eclat>[];
  final _montes = <_Monte>[];
  int combo = 0;
  Key comboId = UniqueKey();
  DateTime _dernier = DateTime(0);

  void monter([Offset? depart]) {
    // Un appui lâche une petite volée de cœurs de tailles différentes.
    final n = 1 + _hasard.nextInt(3);
    for (var i = 0; i < n; i++) {
      if (_montes.length > 60) _montes.removeAt(0);
      _montes.add(_Monte(depart));
    }
    notifyListeners();
  }

  void eclat([Offset? a]) {
    final now = DateTime.now();
    combo = now.difference(_dernier).inMilliseconds < 700 ? combo + 1 : 1;
    _dernier = now;
    final id = comboId = UniqueKey();
    Future<void>.delayed(const Duration(milliseconds: 950), () {
      if (comboId == id && combo != 0) {
        combo = 0;
        notifyListeners();
      }
    });
    if (a != null) {
      if (_eclats.length > 6) _eclats.removeAt(0);
      _eclats.add(_Eclat(a));
    }
    monter(a);
  }

  void _retirer(Object o) {
    _eclats.remove(o);
    _montes.remove(o);
    notifyListeners();
  }
}

class CoucheCoeurs extends StatelessWidget {
  const CoucheCoeurs({super.key, required this.coeurs});
  final Coeurs coeurs;
  @override
  Widget build(BuildContext context) {
    return IgnorePointer(
      child: ListenableBuilder(
        listenable: coeurs,
        builder: (_, _) => Stack(fit: StackFit.expand, children: [
          for (final e in coeurs._eclats) _VueEclat(key: e.id, e: e, fin: () => coeurs._retirer(e)),
          // Les cœurs flottent sur tout l'écran.
          Positioned.fill(
            child: LayoutBuilder(
              builder: (_, cs) => Stack(clipBehavior: Clip.none, children: [
                for (final m in coeurs._montes) _VueMonte(key: m.id, m: m, ecran: cs.biggest, bas: 58 + MediaQuery.paddingOf(context).bottom, fin: () => coeurs._retirer(m)),
              ]),
            ),
          ),
          if (coeurs.combo >= 2) Positioned(right: 70, bottom: 150 + MediaQuery.paddingOf(context).bottom, child: _Combo(key: coeurs.comboId, n: coeurs.combo)),
        ]),
      ),
    );
  }
}

mixin _Anime<T extends StatefulWidget> on State<T>, SingleTickerProviderStateMixin<T> {
  late final AnimationController a;
  int get dureeMs;
  VoidCallback get fin;
  @override
  void initState() {
    super.initState();
    a = AnimationController(vsync: this, duration: Duration(milliseconds: dureeMs))..forward().whenComplete(() => fin());
  }

  @override
  void dispose() {
    a.dispose();
    super.dispose();
  }
}

class _VueEclat extends StatefulWidget {
  const _VueEclat({super.key, required this.e, required this.fin});
  final _Eclat e;
  final VoidCallback fin;
  @override
  State<_VueEclat> createState() => _VueEclatState();
}

class _VueEclatState extends State<_VueEclat> with SingleTickerProviderStateMixin, _Anime {
  @override
  int get dureeMs => 1000;
  @override
  VoidCallback get fin => widget.fin;
  @override
  Widget build(BuildContext context) {
    final e = widget.e;
    return AnimatedBuilder(
      animation: a,
      builder: (_, _) {
        final t = a.value;
        // Pop élastique, maintien, puis le cœur s'envole en rétrécissant.
        final pop = Curves.elasticOut.transform((t / .45).clamp(0.0, 1.0));
        final sortie = ((t - .7) / .3).clamp(0.0, 1.0);
        final echelle = (pop * (1 - .3 * sortie)).clamp(0.0, 1.4);
        final anneau = Curves.easeOut.transform((t / .6).clamp(0.0, 1.0));
        final eclats = Curves.easeOutCubic.transform((t / .8).clamp(0.0, 1.0));
        return Stack(children: [
          Positioned(
            left: e.position.dx - 40,
            top: e.position.dy - 40,
            child: Opacity(
              opacity: (1 - anneau).clamp(0.0, 1.0),
              child: Transform.scale(
                scale: .3 + 1.6 * anneau,
                child: Container(width: 80, height: 80, decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: _palettes[e.palette][1], width: 3))),
              ),
            ),
          ),
          for (var i = 0; i < 8; i++)
            Builder(builder: (_) {
              final ang = i / 8 * 2 * pi + e.angle;
              final d = 70 * eclats;
              return Positioned(
                left: e.position.dx - 7 + cos(ang) * d,
                top: e.position.dy - 7 + sin(ang) * d,
                child: Opacity(opacity: (1 - eclats).clamp(0.0, 1.0), child: CoeurDegrade(taille: 14, palette: e.palette + i)),
              );
            }),
          Positioned(
            left: e.position.dx - 48,
            top: e.position.dy - 48 - 90 * sortie,
            child: Opacity(
              opacity: 1 - sortie,
              child: Transform.rotate(angle: e.angle, child: Transform.scale(scale: echelle, child: CoeurDegrade(taille: 96, palette: e.palette))),
            ),
          ),
        ]);
      },
    );
  }
}

class _VueMonte extends StatefulWidget {
  const _VueMonte({super.key, required this.m, required this.fin, required this.ecran, required this.bas});
  final _Monte m;
  final Size ecran;
  final double bas;
  final VoidCallback fin;
  @override
  State<_VueMonte> createState() => _VueMonteState();
}

class _VueMonteState extends State<_VueMonte> with SingleTickerProviderStateMixin, _Anime {
  @override
  int get dureeMs => widget.m.duree;
  @override
  VoidCallback get fin => widget.fin;
  @override
  Widget build(BuildContext context) {
    final m = widget.m;
    return AnimatedBuilder(
      animation: a,
      builder: (_, _) {
        final t = a.value;
        final monte = Curves.easeOutCubic.transform(t);
        final entree = (t / .1).clamp(0.0, 1.0);
        final echelle = t < .1 ? .3 + .85 * entree : (t < .22 ? 1.15 - .15 * ((t - .1) / .12) : 1 - .2 * ((t - .22) / .78));
        final e = widget.ecran;
        final d = m.depart;
        // Départ : point touché, sinon près du bouton J'aime (bas droit).
        final x0 = d?.dx ?? (e.width - 34);
        final y0 = d == null ? widget.bas : (e.height - d.dy);
        final x = x0 - m.taille / 2 + sin(t * pi * 2.6) * m.oscillation * (1 - t * .4) + m.derive * t;
        return Positioned(
          left: x.clamp(-m.taille / 2, e.width - m.taille / 2),
          bottom: y0 + (e.height * m.hauteur) * monte,
          child: Opacity(
            opacity: t > .8 ? (1 - t) / .2 : entree,
            child: Transform.rotate(angle: sin(t * pi * 2.6) * .18, child: Transform.scale(scale: echelle, child: CoeurDegrade(taille: m.taille, palette: m.palette))),
          ),
        );
      },
    );
  }
}

class _Combo extends StatefulWidget {
  const _Combo({super.key, required this.n});
  final int n;
  @override
  State<_Combo> createState() => _ComboState();
}

class _ComboState extends State<_Combo> with SingleTickerProviderStateMixin, _Anime {
  @override
  int get dureeMs => 900;
  @override
  VoidCallback get fin => () {};
  @override
  Widget build(BuildContext context) => AnimatedBuilder(
        animation: a,
        builder: (_, _) {
          final t = a.value;
          final s = Curves.elasticOut.transform((t / .4).clamp(0.0, 1.0));
          return Opacity(
            opacity: t > .7 ? (1 - t) / .3 : 1,
            child: Transform.translate(
              offset: Offset(0, -20 * ((t - .7) / .3).clamp(0.0, 1.0)),
              child: Transform.rotate(
                angle: -.14,
                child: Transform.scale(
                  scale: .4 + .6 * s,
                  child: Text('×${widget.n}', style: const TextStyle(color: Colors.white, fontSize: 28, fontWeight: FontWeight.w900, fontStyle: FontStyle.italic, shadows: [Shadow(color: rose, offset: Offset(0, 2)), Shadow(color: Color(0x99FF2D5E), blurRadius: 18)])),
                ),
              ),
            ),
          );
        },
      );
}

Map<String, dynamic> _auteur(Map<String, dynamic> c) => Map<String, dynamic>.from(c['author'] as Map? ?? {});

/// Commentaires qui montent sur la vidéo et disparaissent doucement (15 s chacun).
class CommentairesFlottants extends StatelessWidget {
  const CommentairesFlottants({super.key, required this.session, required this.items, required this.fin});
  final Session session;
  final List<Map<String, dynamic>> items;
  final void Function(Map<String, dynamic>) fin;
  @override
  Widget build(BuildContext context) {
    final h = MediaQuery.sizeOf(context).height;
    return Positioned(
      left: 10,
      right: 92,
      bottom: 62 + MediaQuery.paddingOf(context).bottom,
      height: h * .34,
      child: IgnorePointer(
        child: ShaderMask(
          shaderCallback: (r) => const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Colors.transparent, Colors.black], stops: [0, .3]).createShader(r),
          blendMode: BlendMode.dstIn,
          child: SingleChildScrollView(
            reverse: true,
            physics: const NeverScrollableScrollPhysics(),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              for (final c in items) _Flottant(key: ValueKey(c['id']), session: session, c: c, fin: () => fin(c)),
            ]),
          ),
        ),
      ),
    );
  }
}

class _Flottant extends StatefulWidget {
  const _Flottant({super.key, required this.session, required this.c, required this.fin});
  final Session session;
  final Map<String, dynamic> c;
  final VoidCallback fin;
  @override
  State<_Flottant> createState() => _FlottantState();
}

class _FlottantState extends State<_Flottant> with SingleTickerProviderStateMixin, _Anime {
  @override
  int get dureeMs => 15000;
  @override
  VoidCallback get fin => widget.fin;
  @override
  Widget build(BuildContext context) {
    final a0 = _auteur(widget.c);
    return AnimatedBuilder(
      animation: a,
      builder: (_, enfant) {
        final t = a.value;
        // Entrée en glissant (≈ 0,6 s), lecture tranquille, sortie en fondu (≈ 1,8 s).
        final entree = Curves.easeOutCubic.transform((t / .04).clamp(0.0, 1.0));
        final sortie = Curves.easeIn.transform(((t - .88) / .12).clamp(0.0, 1.0));
        return Opacity(
          opacity: (entree * (1 - sortie)).clamp(0.0, 1.0),
          child: Transform.translate(offset: Offset(0, 18 * (1 - entree) - 40 * sortie), child: enfant),
        );
      },
      child: Padding(
        padding: const EdgeInsets.only(top: 8),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Visage(session: widget.session, nom: '${a0['name'] ?? ''}', avatar: a0['avatar_url'] as String?, taille: 26),
          const SizedBox(width: 8),
          Flexible(
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(color: const Color(0x33000000), borderRadius: BorderRadius.circular(12)),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('${a0['name'] ?? ''}', style: const TextStyle(color: Color(0xCCFFFFFF), fontSize: 12, fontWeight: FontWeight.w600, shadows: [Shadow(blurRadius: 2)])),
                Text('${widget.c['text'] ?? ''}', style: const TextStyle(color: Colors.white, fontSize: 13.5, fontWeight: FontWeight.w500, shadows: [Shadow(blurRadius: 2)])),
              ]),
            ),
          ),
        ]),
      ),
    );
  }
}

/// Feuille « Commentaires » : tout l'historique du live, du bas vers le haut.
Future<void> ouvrirCommentaires(BuildContext context, Session s, List<Map<String, dynamic>> Function() liste, Listenable maj, {Future<void> Function(String)? onEnvoyer}) {
  final champ = TextEditingController();
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: const Color(0xF5141416),
    shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
    builder: (_) => SizedBox(
      height: MediaQuery.sizeOf(context).height * .62,
      child: ListenableBuilder(
        listenable: maj,
        builder: (ctx, _) {
          final l = liste();
          return Column(children: [
            const SizedBox(height: 8),
            Container(width: 36, height: 4, decoration: BoxDecoration(color: Colors.white30, borderRadius: BorderRadius.circular(2))),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 8, 4),
              child: Row(children: [
                Text('Commentaires', style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w600)),
                const SizedBox(width: 6),
                Text('${l.length}', style: const TextStyle(color: Colors.white60)),
                const Spacer(),
                IconButton(tooltip: 'Fermer', onPressed: () => Navigator.of(ctx).pop(), icon: const Icon(Icons.close, color: Colors.white)),
              ]),
            ),
            Expanded(
              child: l.isEmpty
                  ? const Center(child: Text('Aucun commentaire pour l’instant.\nLancez la conversation !', textAlign: TextAlign.center, style: TextStyle(color: Colors.white60)))
                  : ListView.builder(
                      reverse: true,
                      padding: const EdgeInsets.fromLTRB(16, 4, 16, 16),
                      itemCount: l.length,
                      itemBuilder: (_, i) {
                        final c = l[l.length - 1 - i];
                        final a0 = _auteur(c);
                        return Padding(
                          padding: const EdgeInsets.only(top: 12),
                          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            Visage(session: s, nom: '${a0['name'] ?? ''}', avatar: a0['avatar_url'] as String?, taille: 34),
                            const SizedBox(width: 10),
                            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Text('${a0['name'] ?? ''}', style: const TextStyle(color: Colors.white60, fontSize: 13, fontWeight: FontWeight.w600)),
                              const SizedBox(height: 2),
                              Text('${c['text'] ?? ''}', style: const TextStyle(color: Colors.white, fontSize: 14)),
                            ])),
                          ]),
                        );
                      },
                    ),
            ),
            if (onEnvoyer != null)
              Padding(
                padding: EdgeInsets.fromLTRB(12, 6, 12, 10 + MediaQuery.viewInsetsOf(ctx).bottom),
                child: TextField(
                  controller: champ,
                  maxLength: 300,
                  style: const TextStyle(color: Colors.white),
                  textInputAction: TextInputAction.send,
                  onSubmitted: (t) {
                    if (t.trim().isEmpty) return;
                    champ.clear();
                    onEnvoyer(t.trim());
                  },
                  decoration: InputDecoration(
                    counterText: '',
                    hintText: 'Ajouter un commentaire…',
                    hintStyle: const TextStyle(color: Colors.white54),
                    filled: true,
                    fillColor: const Color(0x1FFFFFFF),
                    isDense: true,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(99), borderSide: BorderSide.none),
                  ),
                ),
              ),
          ]);
        },
      ),
    ),
  ).whenComplete(champ.dispose);
}

/// Bouton rond de la colonne d'actions (droite), libellé dessous.
class BoutonLive extends StatelessWidget {
  const BoutonLive({super.key, required this.icone, required this.libelle, required this.texte, this.onTap, this.style = 0, this.pastille});
  final IconData icone;
  final String libelle, texte;
  final VoidCallback? onTap;
  /// 0 : verre, 1 : j'aime (blanc, cœur rose), 2 : actif (blanc), 3 : danger.
  final int style;
  final int? pastille;
  @override
  Widget build(BuildContext context) {
    final fond = switch (style) { 1 || 2 => Colors.white, 3 => const Color(0xE6E5484D), _ => const Color(0x52000000) };
    final couleur = switch (style) { 1 => rose, 2 => Colors.black, _ => Colors.white };
    return Semantics(
      button: true,
      label: libelle,
      child: GestureDetector(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.only(top: 14),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Stack(clipBehavior: Clip.none, children: [
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(color: fond, shape: BoxShape.circle, boxShadow: style == 1 ? const [BoxShadow(color: Color(0x59FF2D5E), blurRadius: 20, offset: Offset(0, 6))] : null),
                child: Icon(icone, color: couleur, size: 24),
              ),
              if ((pastille ?? 0) > 0)
                Positioned(
                  right: -2,
                  top: -2,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 5),
                    constraints: const BoxConstraints(minWidth: 18, minHeight: 18),
                    decoration: BoxDecoration(color: rose, borderRadius: BorderRadius.circular(9)),
                    child: Text('$pastille', textAlign: TextAlign.center, style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w700)),
                  ),
                ),
            ]),
            const SizedBox(height: 4),
            ExcludeSemantics(child: Text(texte, style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w600, shadows: [Shadow(blurRadius: 3)]))),
          ]),
        ),
      ),
    );
  }
}

String compte(int v) => v >= 10000 ? '${v ~/ 1000} k' : v >= 1000 ? '${(v / 1000).toStringAsFixed(1).replaceAll('.', ',')} k' : '$v';

/// Une vignette de la scène.
class Tuile {
  Tuile({required this.id, required this.nom, this.avatar, this.rendu, this.miroir = false, this.hote = false, this.retirer});
  final String id, nom;
  final String? avatar;
  final rtc.RTCVideoRenderer? rendu;
  final bool miroir, hote;
  final VoidCallback? retirer;
}

/// Scène : plein cadre seul, écran partagé à deux (haut / bas), grille 2 × 2 au-delà.
class ScenePartagee extends StatelessWidget {
  const ScenePartagee({super.key, required this.session, required this.tuiles});
  final Session session;
  final List<Tuile> tuiles;

  Widget _tuile(BuildContext context, Tuile t, {bool nomEnHaut = false}) {
    final r = t.rendu;
    return Stack(fit: StackFit.expand, children: [
      ColoredBox(
        color: const Color(0xFF0D0D0F),
        child: r != null && r.srcObject != null
            ? rtc.RTCVideoView(r, mirror: t.miroir, objectFit: rtc.RTCVideoViewObjectFit.RTCVideoViewObjectFitCover)
            : Center(child: Column(mainAxisSize: MainAxisSize.min, children: [
                Visage(session: session, nom: t.nom, avatar: t.avatar, taille: 84),
                const SizedBox(height: 10),
                const Text('Connexion…', style: TextStyle(color: Colors.white60)),
              ])),
      ),
      if (!t.hote)
        Positioned(
          left: 10,
          top: nomEnHaut ? 10 : null,
          bottom: nomEnHaut ? null : 10,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(color: const Color(0x73000000), borderRadius: BorderRadius.circular(99)),
            child: Text(t.nom, style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w600)),
          ),
        ),
      if (t.retirer != null)
        Positioned(
          right: 10,
          top: 10,
          child: Material(
            color: const Color(0x80000000),
            shape: const CircleBorder(),
            child: IconButton(tooltip: 'Retirer ${t.nom} du live', iconSize: 18, onPressed: t.retirer, icon: const Icon(Icons.person_remove_outlined, color: Colors.white)),
          ),
        ),
    ]);
  }

  @override
  Widget build(BuildContext context) {
    final l = tuiles.take(4).toList();
    if (l.length <= 1) return l.isEmpty ? const ColoredBox(color: Colors.black) : _tuile(context, l.first);
    const sep = SizedBox(width: 2, height: 2);
    if (l.length == 2) {
      return Column(children: [
        Expanded(child: _tuile(context, l[0])),
        sep,
        Expanded(child: _tuile(context, l[1], nomEnHaut: true)),
      ]);
    }
    return Column(children: [
      Expanded(child: l.length == 3 ? _tuile(context, l[0]) : Row(children: [Expanded(child: _tuile(context, l[0])), sep, Expanded(child: _tuile(context, l[1]))])),
      sep,
      Expanded(child: Row(children: [
        Expanded(child: _tuile(context, l.length == 3 ? l[1] : l[2], nomEnHaut: true)),
        sep,
        Expanded(child: _tuile(context, l.length == 3 ? l[2] : l[3], nomEnHaut: true)),
      ])),
    ]);
  }
}

/// Un rendu vidéo par participant distant, tenu à jour avec le maillage.
class Rendus {
  final map = <String, rtc.RTCVideoRenderer>{};
  void synchroniser(Map<String, rtc.MediaStream> flux, VoidCallback maj) {
    for (final e in flux.entries) {
      final r = map[e.key];
      if (r == null) {
        final n = map[e.key] = rtc.RTCVideoRenderer();
        n.initialize().then((_) {
          n.srcObject = flux[e.key];
          maj();
        });
      } else if (r.textureId != null && r.srcObject != e.value) {
        r.srcObject = e.value;
      }
    }
    for (final id in [...map.keys]) {
      if (!flux.containsKey(id)) map.remove(id)?.dispose();
    }
    maj();
  }

  void liberer() {
    for (final r in map.values) {
      r.dispose();
    }
    map.clear();
  }
}

/// Bouton rond de la barre du bas (TikTok Live) : 40 px, fond sombre translucide.
class RondLive extends StatelessWidget {
  const RondLive({super.key, required this.icone, required this.libelle, this.onTap, this.actif = false, this.danger = false, this.coeur = false, this.pastille, this.legende, this.tours = 0, this.taille = 40});
  final IconData icone;
  final String libelle;
  final VoidCallback? onTap;
  final bool actif, danger, coeur;
  final int? pastille;
  /// Petit texte sous le bouton (colonne de droite, façon TikTok).
  final String? legende;
  /// Rotation animée (en tours) : le bouton « Retourner » pivote à chaque appui.
  final double tours;
  final double taille;
  @override
  Widget build(BuildContext context) => Semantics(
        button: true,
        label: libelle,
        excludeSemantics: true,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: onTap,
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Stack(clipBehavior: Clip.none, children: [
              AnimatedContainer(
                duration: const Duration(milliseconds: 180),
                width: taille,
                height: taille,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: danger ? const Color(0xE6E5484D) : (actif ? Colors.white : const Color(0x59000000)),
                  gradient: coeur ? const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFFFF6B9A), Color(0xFFFE2C55)]) : null,
                ),
                child: AnimatedRotation(
                  turns: tours,
                  duration: const Duration(milliseconds: 380),
                  curve: Curves.easeOutBack,
                  child: AnimatedSwitcher(
                    duration: const Duration(milliseconds: 180),
                    transitionBuilder: (c, a) => ScaleTransition(scale: a, child: c),
                    child: Icon(icone, key: ValueKey(icone), size: taille * .53, color: actif ? Colors.black : Colors.white),
                  ),
                ),
              ),
              if ((pastille ?? 0) > 0)
                Positioned(
                  right: -3,
                  top: -3,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 5),
                    constraints: const BoxConstraints(minWidth: 17, minHeight: 17),
                    decoration: BoxDecoration(color: rose, borderRadius: BorderRadius.circular(9), border: Border.all(color: Colors.black, width: 1.5)),
                    child: Text('$pastille', textAlign: TextAlign.center, style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w700)),
                  ),
                ),
            ]),
            if (legende != null) ...[
              const SizedBox(height: 3),
              Text(legende!, maxLines: 1, style: const TextStyle(color: Colors.white, fontSize: 10.5, fontWeight: FontWeight.w600, shadows: [Shadow(color: Color(0x99000000), blurRadius: 4)])),
            ],
          ]),
        ),
      );
}

/// Colonne de boutons à droite, alignés verticalement (même taille, légende dessous).
class ColonneLive extends StatelessWidget {
  const ColonneLive({super.key, required this.boutons});
  final List<Widget> boutons;
  @override
  Widget build(BuildContext context) => Positioned(
        right: 8,
        bottom: 64 + MediaQuery.paddingOf(context).bottom,
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          for (final (i, b) in boutons.indexed) ...[if (i > 0) const SizedBox(height: 14), b],
        ]),
      );
}

/// Bouton « J'aime » du live (TikTok) : cœur dans un rond rose, rebond à chaque appui.
class BoutonJaimeLive extends StatefulWidget {
  const BoutonJaimeLive({super.key, required this.onTap, this.libelle = 'J’aime'});
  final void Function(Offset centre) onTap;
  final String libelle;
  @override
  State<BoutonJaimeLive> createState() => _BoutonJaimeLiveState();
}

class _BoutonJaimeLiveState extends State<BoutonJaimeLive> with SingleTickerProviderStateMixin {
  late final _a = AnimationController(vsync: this, duration: const Duration(milliseconds: 260));

  @override
  void dispose() {
    _a.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Semantics(
        button: true,
        label: widget.libelle,
        excludeSemantics: true,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTapDown: (d) {
            _a.forward(from: 0);
            final box = context.findRenderObject() as RenderBox?;
            widget.onTap(box == null ? d.globalPosition : box.localToGlobal(box.size.center(Offset.zero)));
          },
          child: AnimatedBuilder(
            animation: _a,
            builder: (_, c) => Transform.scale(scale: 1 + .28 * Curves.easeOut.transform(1 - (2 * _a.value - 1).abs()), child: c),
            child: Container(
              width: 40,
              height: 40,
              decoration: const BoxDecoration(
                shape: BoxShape.circle,
                gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFFFF6B9A), Color(0xFFFE2C55)]),
                boxShadow: [BoxShadow(color: Color(0x66FE2C55), blurRadius: 10)],
              ),
              child: const Icon(Icons.favorite_rounded, size: 22, color: Colors.white),
            ),
          ),
        ),
      );
}
