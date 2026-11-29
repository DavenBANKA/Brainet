// 07B — lecture d'un Combiné publié, partie par partie, ouverte depuis le détail.
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../creation/lecture.dart';
import 'detail.dart' show PartieCombine;

/// Blocs de lecture d'une partie (même ordre que le Figma : numéro, contenu, texte).
List<BlocLecture> blocsPartie(int rang, int total, PartieCombine p) => [
      BlocWidget(NumeroPartie('Partie $rang · ${p.type}')),
      if (p.type == 'Mémo') ...[
        if (p.titre.isNotEmpty) BlocTitre(p.titre),
        BlocTexte(p.texte),
      ] else ...[
        BlocMedia(p.image, hauteur: 358),
        if (p.titre.isNotEmpty) BlocTexte(p.titre),
        if (p.texte.isNotEmpty) BlocTexte(p.texte, secondaire: true),
      ],
    ];

class LectureCombineEnDirect extends StatefulWidget {
  const LectureCombineEnDirect({super.key, required this.parties, this.depart = 0, this.titre = 'Combiné'});
  final List<PartieCombine> parties;
  final int depart;
  final String titre;
  @override
  State<LectureCombineEnDirect> createState() => _LectureCombineEnDirectState();
}

class _LectureCombineEnDirectState extends State<LectureCombineEnDirect> {
  late int _i = widget.depart.clamp(0, widget.parties.length - 1);
  bool _sommaire = false;

  void _aller(int i) => setState(() {
        _i = i.clamp(0, widget.parties.length - 1);
        _sommaire = false;
      });

  @override
  Widget build(BuildContext context) {
    final n = widget.parties.length;
    final p = widget.parties[_i];
    return LectureCombineScreen(
      titre: widget.titre,
      favori: false,
      partie: _i + 1,
      total: n,
      blocs: blocsPartie(_i + 1, n, p),
      onRetour: () => Navigator.maybePop(context),
      onPrecedente: _i > 0 ? () => _aller(_i - 1) : null,
      onSuivante: _i < n - 1 ? () => _aller(_i + 1) : null,
      onSommaire: () => setState(() => _sommaire = !_sommaire),
      panneau: !_sommaire
          ? null
          : PanneauLecture(
              titre: 'Sommaire',
              sousTitre: '$n partie${n > 1 ? 's' : ''}',
              onFermer: () => setState(() => _sommaire = false),
              actions: [
                for (var k = 0; k < n; k++)
                  ActionLecture(
                    '${k + 1}. ${widget.parties[k].titre.isNotEmpty ? widget.parties[k].titre : widget.parties[k].type}',
                    widget.parties[k].type == 'Mémo' ? BrainetIcons.journal : BrainetIcons.image,
                    onTap: () => _aller(k),
                  ),
              ],
            ),
    );
  }
}
