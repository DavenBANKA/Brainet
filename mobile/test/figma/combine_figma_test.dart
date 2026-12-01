// Captures 390 × 844 de la page Figma « 07B — Combiné », sombre et clair.
import 'dart:convert';
import 'dart:io';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/creation/apercu_final.dart';
import 'package:brainet_app/features/creation/assemblage.dart';
import 'package:brainet_app/features/creation/combine.dart';
import 'package:brainet_app/features/creation/lecture.dart';
import 'package:brainet_app/features/creation/partie_memo.dart';
import 'package:brainet_app/features/creation/partie_post.dart';
import 'package:brainet_app/ui/icons.dart';
import 'package:brainet_app/ui/tokens.dart';
import 'package:brainet_app/features/creation/presentation.dart';
import 'package:brainet_app/features/fil/commentaires.dart' show CommentaireVue, LigneCommentaire;
import 'package:brainet_app/features/fil/partage.dart' show DestinataireVue, PanneauPartage;
import 'package:brainet_app/ui/social_kit.dart' show AvatarBrainet;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'fil_figma_test.dart' show cadreFil, JetonsTest;

ImageProvider _f(String nom, bool clair) => MemoryImage(File('test/figma/fixtures/07B/${nom}_${clair ? 'clair' : 'sombre'}.png').readAsBytesSync());

List<PartieVue> _intro(bool c) => [
      PartieVue(type: 'Post', titre: 'La lumière des ruelles', nature: 'Photo', miniature: _f('ruelle_mini', c)),
      const PartieVue(type: 'Mémo', titre: 'Prendre le temps', nature: 'Texte'),
      PartieVue(type: 'Post', titre: 'Une pause à l’atelier', nature: 'Vidéo', miniature: _f('atelier_mini', c)),
    ];

List<PartieVue> _exemple(bool c) => [
      PartieVue(type: 'Post', titre: 'Au fil des ruelles', nature: 'Photo', miniature: _f('ruelle_large', c), texte: 'Claire Martin · @claire.photo'),
      const PartieVue(type: 'Mémo', titre: 'Prendre le temps', nature: 'Texte', texte: 'Ce matin, j’ai suivi la lumière dans les ruelles de Porto. Des pavés, des façades…'),
      PartieVue(type: 'Post', titre: 'Une pause à l’atelier', nature: 'Vidéo', miniature: _f('atelier_large', c), texte: 'Une pause à l’atelier · 0:42'),
    ];

const _porto = 'Ce matin, j’ai suivi la lumière dans les ruelles de Porto. @ines.cree #Porto';

List<MediaPartie> _galerie(bool c) => [
      for (var i = 0; i < 9; i++) MediaPartie(_f('galerie_$i', c), ordre: i < 3 ? i + 1 : null, duree: switch (i) { 1 => '00:18', 2 => '00:24', _ => null }),
    ];

const _court = 'Partir tôt, suivre les pavés et s’arrêter là où la lumière entre. Mon meilleur itinéraire : ne pas en avoir.';
const _long = '$_court\n\nÀ Porto, les ruelles se découvrent au rythme des pas. Une façade d’azulejos, du linge aux fenêtres, un café qui ouvre : chaque détour invite à regarder autrement.\n\nJe range parfois l’appareil pour écouter la ville. Les voix montent des balcons, les pavés gardent la fraîcheur du matin. Rien ne presse.\n\nÀ l’atelier, Inès me montre ses gestes. Je retiens cette attention aux détails, ce plaisir de faire sans se dépêcher. La lumière change et nous restons encore un peu.\n\nCe que je rapporte tient en quelques images et quelques mots : ralentir, observer, puis laisser une place à l’imprévu.';

PartieVue _ruelles(bool c, String image) => PartieVue(type: 'Post', titre: 'La lumière des ruelles', nature: 'Vidéo', duree: '00:24', miniature: _f(image, c));

const _memo2 = PartieVue(type: 'Mémo', titre: 'Prendre le temps', nature: 'Partir tôt, suivre les pavés…');
const _memo5 = PartieVue(type: 'Mémo', titre: 'Ce que je garde', nature: 'Ralentir et regarder autrement.');

List<(int, PartieVue)> _six(bool c) => [
      (1, PartieVue(type: 'Post', titre: 'Lumière des ruelles', nature: 'Photo', duree: 'Avec légende', miniature: _f('mini_ruelles', c))),
      (2, _memo2),
      (3, PartieVue(type: 'Post', titre: 'Une pause à l’atelier', nature: 'Vidéo', duree: '00:24', miniature: _f('mini_atelier', c))),
      (4, PartieVue(type: 'Post', titre: 'Ribeira en mouvement', nature: 'Vidéo', duree: '00:18', miniature: _f('mini_ribeira', c))),
      (5, _memo5),
      (6, PartieVue(type: 'Post', titre: 'La ville une dernière fois', nature: 'Carrousel', duree: '3 médias', miniature: _f('mini_ruelles', c))),
    ];

const _reveil = 'La lumière des ruelles de Porto, juste avant que la ville se réveille. @ines.cree #Porto';
const _memo148 = 'Partir tôt, suivre les pavés et s’arrêter là où la lumière entre. Mon meilleur itinéraire : ne pas en avoir. Prendre le temps de regarder, vraiment.';

List<(int, PartieVue)> _ordre(bool c, String atelier) => [
      (1, PartieVue(type: 'Post', titre: 'La lumière des ruelles', nature: 'Photo', duree: 'Avec légende', miniature: _f('r_ruelles', c))),
      (2, _memo2),
      if (atelier.isNotEmpty) (3, PartieVue(type: 'Post', titre: 'Une pause à l’atelier', nature: 'Vidéo', duree: '00:24', miniature: _f(atelier, c))),
    ];

PartieVue _atelier(bool c, String image) => PartieVue(type: 'Post', titre: 'Une pause à l’atelier', nature: 'Vidéo', duree: '00:24', miniature: _f(image, c));

List<(int, PartieVue)> _trois(bool c) => [
      (1, PartieVue(type: 'Post', titre: 'La lumière des ruelles', nature: 'Photo', duree: 'Avec légende', miniature: _f('x_ruelles', c))),
      (2, _memo2),
      (3, _atelier(c, 'x_atelier')),
    ];

PartieVue _ruellesPub(bool c, String image, {String? entete}) =>
    PartieVue(type: 'Post', titre: 'La lumière des ruelles', nature: 'Photo', duree: 'Avec légende', miniature: _f(image, c), entete: entete);

List<(int, PartieVue)> _apercu(bool c) => [
      (1, PartieVue(type: 'Post', titre: 'La lumière des ruelles', nature: 'Photo', duree: 'Avec légende', miniature: _f('af_mini', c))),
      (2, _memo2),
    ];


List<BlocLecture> _couverture(bool c) => [
      BlocMedia(_f('l_couv', c)),
      BlocWidget(Builder(builder: (ctx) => SizedBox(
            height: 20,
            child: Row(children: [
              const SymboleCombine(taille: 20),
              const SizedBox(width: 8),
              Text('Combiné · 6 parties · Posts et Mémos', style: BrainetText.medium13.copyWith(color: BrainetColors.of(ctx).texteSecondaire)),
            ]),
          ))),
      const BlocTitre('Porto, au fil des ruelles'),
      const BlocTexte('Un carnet de promenade, entre photos et notes. Suivre la lumière, s’arrêter, puis repartir.'),
      BlocWidget(auteurLecture(_f('l_avatar', c), options: true)),
      const BlocTexte('Avec Inès Moreau · 3 octobre · 6 parties', secondaire: true),
      const BlocWidget(BoutonCombine('Suivre', principal: true)),
      const BlocWidget(InteractionsCombine()),
      BlocCarte(1, PartieVue(type: 'Post', titre: 'La lumière des ruelles', nature: 'Photo', duree: 'Avec légende', miniature: _f('l_mini1', c))),
    ];

List<BlocLecture> _parties12(bool c) => [
      const BlocEtiquette('Partie 1 sur 6 · Post photo'),
      BlocMedia(_f('l_p1', c)),
      const BlocTexte('Ce matin, j’ai suivi la lumière dans les ruelles de Porto. Des pavés, des façades, et l’envie de ralentir. #Porto'),
      const BlocEtiquette('Partie 2 sur 6 · Mémo'),
      const BlocTitre('Prendre le temps'),
      const BlocTexte('Partir tôt, suivre les pavés et s’arrêter là où la lumière entre. Mon meilleur itinéraire : ne pas en avoir.'),
      BlocCarte(3, PartieVue(type: 'Post', titre: 'Une pause à l’atelier', nature: 'Vidéo', duree: '00:24', miniature: _f('l_mini3', c))),
    ];

const _actionsLecteur = [
  ActionLecture('Ajouter aux favoris', BrainetIcons.favori),
  ActionLecture('Copier le lien', BrainetIcons.lien),
  ActionLecture('Partager via…', BrainetIcons.partage),
  ActionLecture('Masquer ce Combiné', BrainetIcons.oeilBarre),
  ActionLecture('Ne plus suivre Claire Martin', BrainetIcons.retirerPersonne),
  ActionLecture('Signaler', BrainetIcons.drapeau, danger: true),
];

const _carte = BlocTexte('@claire.photo · Porto, au fil des ruelles', secondaire: true);

List<BlocLecture> _partie(String type, String numero, List<BlocLecture> corps, {bool interactions = true, int jaime = 32, int commentaires = 4, bool enregistre = false, List<BlocLecture> avant = const []}) => [
      BlocTexte('$type · Claire Martin · 3 octobre', secondaire: true),
      _carte,
      ...avant,
      BlocWidget(NumeroPartie(numero)),
      ...corps,
      const BlocWidget(OptionPartie('Porto, Portugal', icone: BrainetIcons.repere)),
      if (interactions) ...[
        const BlocTexte('Interactions sur cette partie', secondaire: true),
        BlocWidget(InteractionsCombine(jaime: jaime, commentaires: commentaires, republications: 0, enregistre: enregistre)),
      ],
    ];


// --- 86 : Combinés « Posts uniquement », « Mémos uniquement », « Long Combiné » -----------------

/// « Numéro et type » (36) : filet de continuité 1 + libellé 13 Semi Bold.
Widget _numero36(String texte) => Builder(builder: (ctx) {
      final k = BrainetColors.of(ctx);
      return SizedBox(
        height: 36,
        child: Row(children: [
          Container(width: 1, color: k.bordure),
          const SizedBox(width: 8),
          Text(texte, style: BrainetText.semi13h189.copyWith(color: k.texte)),
        ]),
      );
    });

/// « Aperçu Post » (fond, marge 16) : média 180 arrondi 8, légende 15/21,8, texte 13/18,9.
Widget _apercuPost(ImageProvider image, String legende, String texte) => Builder(builder: (ctx) {
      final k = BrainetColors.of(ctx);
      return Container(
        color: k.fond,
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          ClipRRect(borderRadius: BorderRadius.circular(8), child: Image(image: image, height: 180, fit: BoxFit.cover)),
          const SizedBox(height: 12),
          Text(legende, style: BrainetText.texte15h218.copyWith(color: k.texte)),
          const SizedBox(height: 12),
          Text(texte, style: BrainetText.regular13h189.copyWith(color: k.texte)),
        ]),
      );
    });

/// « Partie » : numéro, aperçu, lieu (espacement 8).
BlocLecture _partieLue(String numero, Widget apercu) => BlocWidget(Builder(builder: (ctx) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          _numero36(numero),
          const SizedBox(height: 8),
          apercu,
          const SizedBox(height: 8),
          Text('Porto, Portugal', style: BrainetText.regular13h189.copyWith(color: BrainetColors.of(ctx).texteSecondaire)),
        ])));

BlocLecture _formatCombine(int n) => BlocWidget(Builder(builder: (ctx) => SizedBox(
          height: 24,
          child: Row(children: [
            const SymboleCombine(),
            const SizedBox(width: 8),
            Text('Combiné · $n parties', style: BrainetText.regular13h189.copyWith(color: BrainetColors.of(ctx).texteSecondaire)),
          ]),
        )));

List<BlocLecture> _couvertureCourte(bool c) => [
      BlocWidget(Builder(builder: (ctx) => Container(
            color: BrainetColors.of(ctx).fond,
            padding: const EdgeInsets.all(16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              ApercuPartie(_f('l_couv2', c), hauteur: 148),
              const SizedBox(height: 12),
              Text('Porto, au fil des ruelles', style: BrainetText.titre26.copyWith(color: BrainetColors.of(ctx).texte)),
            ]),
          ))),
      const BlocTexte('Un carnet de promenade, entre photos et notes. Suivre la lumière, s’arrêter, puis repartir.'),
      BlocWidget(auteurLecture(_f('l_avatar', c))),
    ];

const _memoTemps = 'Partir tôt, suivre les pavés et s’arrêter là où la lumière entre. Mon meilleur itinéraire : ne pas en avoir.';
const _memoGarde = 'Je garde la lumière sur les murs, les conversations au détour d’une porte et les gestes d’Inès. Voyager, c’est aussi apprendre à faire une pause. @ines.cree #Porto';

List<BlocLecture> _postsUniquement(bool c) => [
      _formatCombine(3),
      ..._couvertureCourte(c),
      _partieLue('Partie 1 · Post', _apercuPost(_f('u_p1', c), 'Lumière des ruelles · Photo · Avec légende', 'Ce matin, j’ai suivi la lumière dans les ruelles de Porto. @ines.cree #Porto')),
    ];

List<BlocLecture> _memosUniquement(bool c) => [
      _formatCombine(3),
      ..._couvertureCourte(c),
      _partieLue('Partie 1 · Mémo', const ApercuMemo(numero: 1, titre: 'Prendre le temps', texte: _memoTemps)),
      _partieLue('Partie 2 · Mémo', const ApercuMemo(numero: 2, titre: 'Ce que je garde', texte: _memoGarde)),
    ];

List<BlocLecture> _longCombine(bool c) => [
      _formatCombine(10),
      BlocWidget(Builder(builder: (ctx) => Text('Porto, au fil des ruelles', style: BrainetText.titre22.copyWith(height: 31.9 / 22, color: BrainetColors.of(ctx).texte)))),
      BlocWidget(auteurLecture(_f('l_avatar', c))),
      BlocWidget(Builder(builder: (ctx) {
        final k = BrainetColors.of(ctx);
        return Container(
          height: 58,
          padding: const EdgeInsets.only(top: 12),
          decoration: BoxDecoration(border: Border(bottom: BorderSide(color: k.bordure))),
          alignment: Alignment.topLeft,
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Expanded(child: Text('Sommaire · 10 parties\nPosts et Mémos, dans l’ordre', style: BrainetText.semi15.copyWith(color: k.texte))),
            const SizedBox(width: 12),
            Padding(padding: const EdgeInsets.only(top: 6), child: BrainetIcon(BrainetIcons.liste, taille: 22, couleur: k.texte)),
          ]),
        );
      })),
      _partieLue('Partie 1 · Post', _apercuPost(_f('g_p1', c), 'Lumière des ruelles · Photo · Avec légende', 'Ce matin, j’ai suivi la lumière dans les ruelles de Porto. @ines.cree #Porto')),
    ];


/// 87 — Commentaires d'une partie : lien vers les commentaires du Combiné (56), panneau (poignée,
/// titre 17 + compteur, filet, liste, rédaction fixe 72, zone sûre).
Widget _commentairesPartie({String titre = 'Commentaires de la partie 3', String total = '4', bool lien = true, String indication = 'Ajouter un commentaire à cette partie…'}) => Builder(builder: (ctx) {
      final k = BrainetColors.of(ctx);
      const liste = [
        CommentaireVue(id: '1', pseudo: 'claire.photo', initiales: 'CL', texte: 'Cette lumière est magnifique. Tu étais dans quel quartier ?', moment: '2 h', jaime: 8),
        CommentaireVue(id: '2', pseudo: 'leo.vagabond', initiales: 'LV', texte: 'On dirait que la ville se réveille.', moment: '1 h', jaime: 3),
        CommentaireVue(id: '3', pseudo: 'ines.cree', initiales: 'IC', texte: 'Ces façades, quelle inspiration pour l’atelier !', moment: '48 min', jaime: 5),
        CommentaireVue(id: '4', pseudo: 'claire.photo', initiales: 'CL', texte: 'J’adore les petits détails sur les balcons.', moment: '32 min', jaime: 2),
      ];
      return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (lien) Container(
          height: 56,
          color: k.surface,
          padding: const EdgeInsets.symmetric(horizontal: 16),
          alignment: Alignment.centerLeft,
          child: Text('Voir les commentaires du Combiné', style: BrainetText.regular13h189.copyWith(color: k.texte)),
        ),
        Expanded(
          child: Container(
            decoration: BoxDecoration(color: k.surface, border: Border.all(color: k.bordure)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              SizedBox(height: 24, child: Center(child: Container(width: 36, height: 4, decoration: BoxDecoration(color: k.texteSecondaire, borderRadius: BorderRadius.circular(2))))),
              SizedBox(
                height: 44,
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Row(children: [
                    Text(titre, style: BrainetText.semi15.copyWith(fontSize: 17, height: 24.7 / 17, color: k.texte)),
                    const SizedBox(width: 8),
                    Text(total, style: BrainetText.regular13.copyWith(color: k.texteSecondaire)),
                  ]),
                ),
              ),
              Container(height: 1, color: k.bordure),
              Expanded(
                child: ClipRect(
                  child: OverflowBox(
                    alignment: Alignment.topCenter,
                    maxHeight: double.infinity,
                    child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [for (final c in liste) LigneCommentaire(c)]),
                  ),
                ),
              ),
              Container(
                height: 72,
                padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
                decoration: BoxDecoration(color: k.surface, border: Border(top: BorderSide(color: k.bordure))),
                child: Row(children: [
                  AvatarBrainet(taille: 28, initiales: 'CM', styleInitiales: BrainetText.initiales10),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Container(
                      height: 52,
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      alignment: Alignment.centerLeft,
                      decoration: BoxDecoration(color: k.surfaceTertiaire, border: Border.all(color: k.bordure), borderRadius: BorderRadius.circular(12)),
                      child: Text(indication, maxLines: 1, overflow: TextOverflow.clip, softWrap: false, style: (lien ? BrainetText.regular15 : BrainetText.regular13).copyWith(color: k.texteSecondaire)),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Opacity(
                    opacity: 0.32,
                    child: Container(
                      width: 96,
                      height: 52,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(color: k.actionFond, borderRadius: BorderRadius.circular(12)),
                      child: Text('Envoyer', style: BrainetText.semi15.copyWith(color: k.actionTexte)),
                    ),
                  ),
                ]),
              ),
              const SizedBox(height: 34),
            ]),
          ),
        ),
      ]);
    });

const _porto76 = 'Ce matin, j’ai suivi la lumière dans les ruelles de Porto. @ines.cree #Porto';

final Map<(String, String), Widget Function(bool clair)> ecrans = {
  // 74 — Introduction.
  ('192-37651', '192-45689'): (c) => IntroCombineScreen(parties: _intro(c)),
  ('192-45791', '192-45839'): (c) => IntroCombineScreen(exemple: true, parties: _exemple(c)),
  // 75 — Choix de partie (vues 02 à 05 identiques dans le Figma).
  ('192-37754', '192-37789'): (c) => const ChoixPartieScreen(),
  ('255-48013', '255-48153'): (c) => const ChoixPartieScreen(nombre: 2),
  ('255-48048', '255-48188'): (c) => const ChoixPartieScreen(nombre: 2),
  ('255-48083', '255-48223'): (c) => const ChoixPartieScreen(nombre: 2),
  ('255-48118', '255-48258'): (c) => const ChoixPartieScreen(nombre: 2),
  // 76 — Partie Post.
  ('192-37829', '192-37877'): (c) => PartiePostScreen(premiere: true, image: _f('post_vue01', c), legende: _porto),
  ('283-161308', '289-75295'): (c) => ChoixMediaPartieScreen(apercu: _f('choix_apercu', c), medias: _galerie(c)),
  ('283-161371', '289-75246'): (c) => CadragePartieScreen(image: _f('cadrage', c)),
  ('283-161419', '289-75190'): (c) => PartiePostScreen(nature: 'Vidéo', image: _f('post_video', c), indication: '00:24', legende: 'Une pause à l’atelier avec @ines.cree. #Porto', couverture: 'Image à 00:08'),
  ('283-161471', '289-75108'): (c) => PartiePostScreen(nature: 'Carrousel · 3 médias', image: _f('post_carrousel', c), indication: '1 / 3', legende: _porto, carrousel: [
        MediaCarrousel(_f('carrousel_1', c), 'La ruelle au petit matin.'),
        MediaCarrousel(_f('carrousel_1', c), 'La lumière sur les façades.'),
        MediaCarrousel(_f('carrousel_1', c), 'Une dernière pause à l’atelier.'),
      ]),
  ('283-161548', '289-75062'): (c) => PartiePostScreen(image: _f('post_photo', c)),
  ('283-161592', '289-74947'): (c) => PartiePostScreen(image: _f('post_photo120', c), hauteurMedia: 120, clavier: Image(image: _f('clavier', c), width: 390, height: 270)),
  ('283-161705', '289-74897'): (c) => PartiePostScreen(image: _f('post_photo', c), legende: _porto, etat: EtatPartie.preparation),
  ('283-161752', '289-74847'): (c) => PartiePostScreen(image: _f('post_photo', c), legende: _porto, etat: EtatPartie.erreur),
  ('283-161800', '289-74780'): (c) => ChoixMediaPartieScreen(apercu: _f('choix_apercu', c), medias: _galerie(c), limite: true),
  // 77 — Partie Mémo.
  ('192-37930', '192-37988'): (c) => const PartieMemoScreen(premiere: true, titre: 'Prendre le temps', texte: _court),
  ('283-161867', '289-74721'): (c) => const PartieMemoScreen(titre: 'Prendre le temps', texte: _long, hauteurTexte: 416),
  ('283-161924', '289-74661'): (c) => const PartieMemoScreen(texte: _court),
  ('283-161982', '289-74599'): (c) => const PartieMemoScreen(
        titre: 'Une pensée en chemin',
        texte: '« Mon meilleur itinéraire : ne pas en avoir. »\n\nUne pensée au détour d’une ruelle, à garder avec ces images.',
        citation: 'Mon meilleur itinéraire : ne pas en avoir.',
      ),
  ('283-162042', '289-74540'): (c) => const PartieMemoScreen(
        titre: 'Mes petits repères',
        texte: '• Partir tôt pour la lumière.\n• Suivre les pavés sans itinéraire.\n• S’arrêter à l’atelier d’Inès.\n• Garder une place pour l’imprévu.',
        hauteurTexte: 140,
      ),
  ('283-162099', '289-74412'): (c) => PartieMemoScreen(titre: 'Prendre le temps', clavier: Image(image: _f('clavier_memo', c), width: 390, height: 270)),
  ('283-162225', '289-74349'): (c) => const PartieMemoScreen(titre: 'Prendre le temps', texte: _long, hauteurTexte: 416, avis: AvisMemo.limite),
  ('283-162286', '289-74286'): (c) => const PartieMemoScreen(titre: 'Prendre le temps', texte: _court, avis: AvisMemo.enregistre),
  ('283-162346', '289-74223'): (c) => const PartieMemoScreen(titre: 'Prendre le temps', texte: _court, avis: AvisMemo.echec),
  // 78 — Partie ajoutée.
  ('192-44942', '192-45208'): (c) => PartieAjouteeScreen(numero: 1, partie: _ruelles(c, 'ruelle_carte')),
  ('192-44986', '192-45252'): (c) => PartieAjouteeScreen(numero: 1, partie: PartieVue(type: 'Mémo', titre: 'Notes de route', nature: 'Texte', duree: '12 lignes', miniature: _f('memo_carte', c))),
  ('192-45030', '192-45296'): (c) => PartieAjouteeScreen(numero: 3, partie: _ruelles(c, 'ruelle_carte3')),
  ('192-45074', '192-45340'): (c) => PartieAjouteeScreen(numero: 3, partie: _ruelles(c, 'ruelle_carte3'), etat: EtatAjout.sauvegarde),
  ('192-45118', '192-45384'): (c) => PartieAjouteeScreen(numero: 3, partie: _ruelles(c, 'ruelle_carte3')),
  ('192-45162', '192-45428'): (c) => PartieAjouteeScreen(numero: 3, partie: _ruelles(c, 'ruelle_carte3'), etat: EtatAjout.echec),
  // 79 — Assemblage.
  ('192-38140', '192-38195'): (c) => AssemblageScreen(premiere: true, parties: [
        (1, PartieVue(type: 'Post', titre: 'La lumière des ruelles', nature: 'Photo', duree: 'Avec légende', miniature: _f('v1_ruelles', c))),
        (2, _memo2),
        (3, PartieVue(type: 'Post', titre: 'Une pause à l’atelier', nature: 'Vidéo', duree: '00:24', miniature: _f('v1_atelier', c))),
      ]),
  ('283-162407', '289-74153'): (c) => AssemblageScreen(parties: _six(c).take(2).toList()),
  ('283-162509', '289-74096'): (c) => AssemblageScreen(parties: _six(c).take(1).toList(), etat: EtatAssemblage.unePartie),
  ('283-162581', '289-73955'): (c) => AssemblageScreen(parties: _six(c)),
  ('283-162815', '289-73848'): (c) => AssemblageScreen(parties: [for (final p in _six(c)) if (p.$2.type == 'Post') p]),
  ('283-162983', '289-73779'): (c) => AssemblageScreen(parties: [for (final p in _six(c)) if (p.$2.type == 'Mémo') p]),
  ('283-163085', '289-73634'): (c) => AssemblageScreen(parties: _six(c), etat: EtatAssemblage.limite),
  ('283-163322', '289-73542'): (c) => AssemblageScreen(parties: _six(c).take(3).toList(), etat: EtatAssemblage.sauvegarde),
  ('283-163460', '289-73450'): (c) => AssemblageScreen(parties: _six(c).take(3).toList(), etat: EtatAssemblage.sauvegardee),
  ('283-163598', '289-73356'): (c) => AssemblageScreen(parties: _six(c).take(3).toList(), etat: EtatAssemblage.echec),
  ('283-163739', '289-73246'): (c) => AssemblageScreen(parties: _six(c).take(3).toList(), menu: 2),
  ('283-163892', '289-73146'): (c) => AssemblageScreen(parties: _six(c).take(3).toList(), etat: EtatAssemblage.quitter),
  ('283-164039', '289-72995'): (c) => AssemblageScreen(parties: _six(c), etat: EtatAssemblage.modification),
  // 80 — Modifier une partie.
  ('192-38255', '192-38313'): (c) => PartiePostScreen(premiere: true, modification: 2, image: _f('m80_v1', c), hauteurMedia: 100, indication: '1 / 3', legende: 'Une pause à l’atelier avec @ines.cree. #Porto'),
  ('283-164281', '289-72947'): (c) => PartiePostScreen(modification: 1, image: _f('m80_200', c), legende: _reveil),
  ('283-164326', '289-72895'): (c) => const PartieMemoScreen(modification: true, titre: 'Prendre le temps', texte: _memo148, hauteurTexte: 152),
  ('283-164376', '289-72778'): (c) => PartiePostScreen(modification: 1, image: _f('m80_100', c), hauteurMedia: 100, hauteurChamp: 92, legende: _reveil, clavier: Image(image: _f('clavier80', c), width: 390, height: 270)),
  ('283-164490', '289-72726'): (c) => PartiePostScreen(modification: 1, image: _f('m80_200', c), legende: _reveil, etat: EtatPartie.enregistrement),
  ('283-164538', '289-72642'): (c) => AssemblageScreen(etat: EtatAssemblage.misAJour, misAJour: 1, total: 3, parties: [
        (1, PartieVue(type: 'Post', titre: 'Lumière des ruelles', nature: 'Photo', duree: 'Légende modifiée', miniature: _f('maj_1', c))),
        (2, _memo2),
        (3, PartieVue(type: 'Post', titre: 'Une pause à l’atelier', nature: 'Vidéo', duree: '00:24', miniature: _f('maj_3', c))),
      ]),
  ('283-164668', '289-72590'): (c) => PartiePostScreen(modification: 1, image: _f('m80_200', c), legende: _reveil, etat: EtatPartie.erreur),
  ('283-164717', '289-72531'): (c) => PartiePostScreen(modification: 1, image: _f('m80_200', c), legende: _reveil, abandon: true),
  ('283-164775', '289-72439'): (c) => PartiePostScreen(modification: 6, nature: 'Carrousel', image: _f('m80_carrousel', c), hauteurMedia: 148, indication: '1 / 3', legende: _reveil, carrousel: [
        MediaCarrousel(_f('m80_cmini', c), 'La ruelle au petit matin.'),
        MediaCarrousel(_f('m80_cmini', c), 'La lumière sur les façades.'),
        MediaCarrousel(_f('m80_cmini', c), 'Une dernière pause à l’atelier.'),
      ]),
  ('283-164859', '289-72378'): (c) => PartiePostScreen(modification: 3, nature: 'Vidéo', image: _f('m80_video', c), indication: '00:08 / 00:24', legende: 'Une pause à l’atelier avec @ines.cree. #Porto',
        vignettes: [_f('vign_0', c), _f('vign_1', c), _f('vign_2', c)]),
  // 81 — Réorganiser.
  ('192-38376', '192-38427'): (c) => ReorganiserScreen(parties: _ordre(c, 'r_atelier')),
  ('255-47479', '255-47746'): (c) => ReorganiserScreen(parties: _ordre(c, 'r_atelier_d'), deplacement: 3),
  for (final k in [('255-47534', '255-47801'), ('255-47587', '255-47854'), ('255-47640', '255-47907'), ('255-47693', '255-47960')])
    k: (c) => ReorganiserScreen(parties: [
          _ordre(c, '')[0],
          (2, PartieVue(type: 'Post', titre: 'Une pause à l’atelier', nature: 'Vidéo', duree: '00:24', miniature: _f('r_atelier2', c))),
          (3, _memo2),
        ]),
  // 82 — Retirer une partie.
  ('192-38483', '192-38546'): (c) => RetirerPartieScreen(parties: _trois(c), retiree: (2, _memo2)),
  ('233-42950', '233-43015'): (c) => RetirerPartieScreen(parties: _trois(c), retiree: (2, _memo2), etat: EtatRetrait.enCours),
  ('233-43078', '233-43123'): (c) => RetirerPartieScreen(parties: [_trois(c)[0], (2, _atelier(c, 'x_atelier2'))], retiree: (2, _memo2), etat: EtatRetrait.succes),
  ('233-43169', '233-43236'): (c) => RetirerPartieScreen(parties: _trois(c), retiree: (2, _memo2), etat: EtatRetrait.echec),
  ('233-43304', '233-43366'): (c) => RetirerPartieScreen(parties: [_trois(c)[0], (2, _atelier(c, 'x_atelier2'))], retiree: (2, _atelier(c, 'x_atelier_p')), etat: EtatRetrait.dernierePartie),
  // 83 — Couverture et présentation.
  ('192-38614', '192-38661'): (c) => PresentationScreen(premiere: true, couverture: _f('couv_v1', c), presentation: ''),
  ('283-164917', '289-72276'): (c) => PresentationScreen(etat: EtatPresentation.sansCouverture, medias: [_f('couv_m0', c), _f('couv_m1', c), _f('couv_m2', c)]),
  ('283-165034', '289-72168'): (c) => PresentationScreen(couverture: _f('couv_148', c), titre: '', etat: EtatPresentation.titreVide),
  ('283-165158', '289-72057'): (c) => PresentationScreen(
        couverture: _f('couv_148', c),
        titre: 'Porto, au fil des ruelles : toutes les lumières du matin, les rencontres à l’atelier et les promenades au bord du Douro, un carnet pour ne rien oublier',
        hauteurTitre: 112,
        etat: EtatPresentation.titreLong,
      ),
  ('283-165285', '289-71950'): (c) => PresentationScreen(couverture: _f('couv_148', c)),
  ('283-165408', '289-71778'): (c) => PresentationScreen(couverture: _f('couv_56', c), clavier: Image(image: _f('clavier83', c), width: 390, height: 270)),
  ('283-165597', '289-71667'): (c) => PresentationScreen(couverture: _f('couv_148', c), etat: EtatPresentation.invitation),
  ('283-165723', '289-71556'): (c) => PresentationScreen(couverture: _f('couv_148', c), etat: EtatPresentation.erreurMedia),
  // 84 — Aperçu final.
  ('192-38713', '192-38776'): (c) => ApercuFinalScreen(premiere: true, couverture: _f('af_couv', c), avatar: _f('af_avatar', c), parties: _apercu(c)),
  ('283-165850', '289-71338'): (c) => ApercuFinalScreen(couverture: _f('af_couv2', c), avatar: _f('af_avatar', c), parties: _apercu(c), etat: EtatApercu.titreManquant),
  ('283-166166', '289-71122'): (c) => ApercuFinalScreen(couverture: _f('af_couv2', c), avatar: _f('af_avatar', c), parties: _apercu(c), etat: EtatApercu.invitation),
  ('283-166479', '289-70900'): (c) => ApercuFinalScreen(couverture: _f('af_couv2', c), avatar: _f('af_avatar', c), parties: _apercu(c), etat: EtatApercu.preparation),
  ('283-166797', '289-70676'): (c) => ApercuFinalScreen(couverture: _f('af_couv2', c), avatar: _f('af_avatar', c), parties: _apercu(c), etat: EtatApercu.erreurPartie),
  // 85 — Publication.
  ('255-46649', '255-46723'): (c) => PublicationCombineScreen(etape: EtapePublication.preparation, partie: (3, _ruellesPub(c, 'pub_mini', entete: 'Partie 3 sur 6 · Post'))),
  ('255-46797', '255-46871'): (c) => PublicationCombineScreen(etape: EtapePublication.televersement, progression: 0.72, partie: (4, _ruellesPub(c, 'pub_mini'))),
  ('255-46945', '255-46991'): (c) => PublicationCombineScreen(etape: EtapePublication.succes, partie: (1, _ruellesPub(c, 'pub_succes'))),
  ('255-47037', '255-47107'): (c) => PublicationCombineScreen(etape: EtapePublication.echec, partie: (5, _ruellesPub(c, 'pub_mini'))),
  ('255-47177', '255-47247'): (c) => PublicationCombineScreen(etape: EtapePublication.echecPartiel, partie: (1, _ruellesPub(c, 'pub_mini', entete: 'Brouillon conservé · 6 parties'))),
  // 86 — Lecture du Combiné.
  ('192-38933', '192-39036'): (c) => LectureCombineScreen(blocs: _couverture(c), espacement: 8),
  ('258-45864', '258-45941'): (c) => LectureCombineScreen(
        arrierePlan: 'Porto, au fil des ruelles',
        pied: false,
        hautPanneau: 100,
        panneau: PanneauSommaire(parties: [
          EntreeSommaire(type: 'Partie 1 · Post photo', titre: 'La lumière des ruelles', miniature: _f('som_1', c)),
          const EntreeSommaire(type: 'Partie 2 · Mémo', titre: 'Prendre le temps', memo: true),
          EntreeSommaire(type: 'Partie 3 · Post vidéo · 00:24', titre: 'Une pause à l\'atelier', miniature: _f('som_3', c)),
          EntreeSommaire(type: 'Partie 4 · Post vidéo · 00:24', titre: 'La Ribeira en mouvement', miniature: _f('som_4', c)),
          const EntreeSommaire(type: 'Partie 5 · Mémo', titre: 'Ce que je garde', memo: true),
          EntreeSommaire(type: 'Partie 6 · Post carrousel · 1/3', titre: 'La ville, une dernière fois', miniature: _f('som_6', c)),
        ]),
      ),
  ('258-46018', '258-46116'): (c) => LectureCombineScreen(
        arrierePlan: 'Porto, au fil des ruelles',
        arrierePlanSuite: 'Avec Inès Moreau · 3 octobre · 6 parties',
        pied: false,
        hautPanneau: 320,
        panneau: _commentairesPartie(titre: 'Commentaires du Combiné', total: '48', lien: false, indication: 'Ajouter un commentaire…'),
      ),
  ('192-39139', '192-39191'): (c) => LectureCombineScreen(blocs: _parties12(c)),
  ('258-46214', '258-46269'): (c) => LectureCombineScreen(arrierePlan: 'Porto, au fil des ruelles', pied: false, hautPanneau: 320, panneau: const PanneauLecture(titre: 'Options du Combiné', actions: _actionsLecteur)),
  ('258-46324', '258-46380'): (c) => LectureCombineScreen(
        arrierePlan: 'Porto, au fil des ruelles', pied: false,
        hautPanneau: 220,
        panneau: const PanneauLecture(titre: 'Options du Combiné', actions: [
          ActionLecture('Modifier la présentation', BrainetIcons.crayonSimple),
          ActionLecture('Modifier les parties', BrainetIcons.calques),
          ActionLecture('Réorganiser les parties', BrainetIcons.poignee),
          ActionLecture('Copier le lien', BrainetIcons.lien),
          ActionLecture('Partager', BrainetIcons.partage),
          ActionLecture('Supprimer ce Combiné', BrainetIcons.poubelle, danger: true),
        ]),
      ),
  ('192-39244', '192-39293'): (c) => LectureCombineScreen(partie: 3, blocs: [
        const BlocEtiquette('Partie 3 sur 6 · Post vidéo'),
        BlocMedia(_f('l_p3', c), hauteur: 180, indication: '▶  00:24'),
        const BlocTexte('Une pause à l’atelier avec @ines.cree. Les gestes, la lumière, le quotidien.'),
        const BlocEtiquette('Partie 4 sur 6 · Post vidéo'),
        BlocMedia(_f('l_p4', c), hauteur: 170, indication: '▶  00:24'),
        const BlocTexte('La Ribeira en mouvement, au bord du Douro. #Porto'),
      ]),
  ('192-39342', '192-39389'): (c) => LectureCombineScreen(partie: 6, blocs: [
        const BlocEtiquette('Partie 5 sur 6 · Mémo'),
        const BlocTitre('Ce que je garde'),
        const BlocTexte('Ralentir, regarder, partager. Merci @ines.cree pour la rencontre. Si vous passez à Porto, laissez une place à l’imprévu. #Porto'),
        const BlocEtiquette('Partie 6 sur 6 · Post carrousel'),
        BlocMedia(_f('l_p6', c), hauteur: 230, indication: '1 / 3'),
        const BlocTexte('La ville, une dernière fois. Trois images avant de repartir.'),
        const BlocEtiquette('Vous avez lu toutes les parties.'),
      ]),
  ('258-46437', '258-46468'): (c) => LectureCombineScreen(
        arrierePlan: 'Porto, au fil des ruelles', pied: false,
        dialogue: Builder(builder: (ctx) {
          final k = BrainetColors.of(ctx);
          Widget bouton(String t, {bool danger = false}) => Container(
                height: 52,
                alignment: Alignment.center,
                decoration: BoxDecoration(color: danger ? BrainetEtat.danger : k.surface, border: danger ? null : Border.all(color: k.bordure), borderRadius: BorderRadius.circular(12)),
                child: Text(t, style: BrainetText.semi15.copyWith(color: danger ? BrainetColors.mediaBlanc : k.texte)),
              );
          return Container(
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(color: k.surface, borderRadius: BorderRadius.circular(20)),
            child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Text('Supprimer ce Combiné ?', style: BrainetText.semi15.copyWith(fontSize: 17, height: 1.45, color: k.texte)),
              const SizedBox(height: 16),
              Text('Le Combiné et l’accès à toutes ses parties seront retirés de Brainet. Cette action est irréversible.', style: BrainetText.regular14.copyWith(height: 1.45, color: k.texteSecondaire)),
              const SizedBox(height: 16),
              bouton('Supprimer', danger: true),
              const SizedBox(height: 8),
              bouton('Annuler'),
            ]),
          );
        }),
      ),
  ('258-46499', '258-46577'): (c) => const LectureCombineScreen(
        arrierePlan: 'Porto, au fil des ruelles',
        hautPanneau: 0,
        panneau: PanneauPartage(opaciteVoile: 0, postId: 'porto', recents: [
          DestinataireVue(id: 'claire', nom: 'Claire', pseudo: 'claire.photo', initiales: 'CL'),
          DestinataireVue(id: 'leo', nom: 'Léo', pseudo: 'leo.vagabond', initiales: 'LV'),
          DestinataireVue(id: 'ines', nom: 'Inès', pseudo: 'ines.cree', initiales: 'IC'),
        ]),
      ),
  ('258-46656', '258-46685'): (c) => LectureCombineScreen(
        favori: true,
        pied: false,
        centre: Builder(builder: (ctx) {
          final k = BrainetColors.of(ctx);
          return Padding(
            padding: const EdgeInsets.fromLTRB(32, 32, 32, 0),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Center(child: BrainetIcon(BrainetIcons.wifiCoupe, taille: 48, couleur: k.texteSecondaire)),
              const SizedBox(height: 16),
              Text('Impossible de charger', textAlign: TextAlign.center, style: BrainetText.semi15.copyWith(fontSize: 17, height: 24.7 / 17, color: k.texte)),
              const SizedBox(height: 16),
              Text('Vérifiez votre connexion et réessayez.', textAlign: TextAlign.center, style: BrainetText.regular14.copyWith(height: 20.3 / 14, color: k.texteSecondaire)),
              const SizedBox(height: 16),
              Center(
                child: Container(
                  width: 200,
                  height: 52,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: k.actionFond, borderRadius: BorderRadius.circular(12)),
                  child: Text('Réessayer', style: BrainetText.semi15.copyWith(color: k.actionTexte)),
                ),
              ),
            ]),
          );
        }),
      ),
  ('258-46714', '258-46754'): (c) => LectureCombineScreen(
        pied: false,
        blocs: [
          for (final h in <double>[220, 22, 22, 64, 44])
            BlocWidget(Builder(builder: (ctx) => Container(height: h, decoration: BoxDecoration(color: BrainetColors.of(ctx).surface, borderRadius: BorderRadius.circular(8))))),
        ],
      ),
  ('258-46795', '258-46873'): (c) => LectureCombineScreen(blocs: [
        const BlocEtiquette('Partie 1 sur 6 · Post photo'),
        BlocMedia(_f('l_p1', c)),
        const BlocTexte('Ce matin, j’ai suivi la lumière dans les ruelles de Porto.'),
        const BlocWidget(InteractionsCombine()),
        const BlocWidget(AvisPartie('Les commentaires sont désactivés pour ce Combiné.', icone: BrainetIcons.bulle)),
      ]),
  ('258-46951', '258-47002'): (c) => LectureCombineScreen(partie: 3, partieIndisponible: 3, blocs: [
        const BlocEtiquette('Partie 3 sur 6'),
        BlocWidget(Builder(builder: (ctx) {
          final k = BrainetColors.of(ctx);
          return Container(
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(color: k.surface, border: Border.all(color: k.bordure), borderRadius: BorderRadius.circular(8)),
            child: Column(children: [
              BrainetIcon(BrainetIcons.cadenas, taille: 32, couleur: k.texte),
              const SizedBox(height: 8),
              Text('Partie indisponible', style: BrainetText.semi15.copyWith(height: 1.45, color: k.texte)),
              const SizedBox(height: 8),
              Text('Cette partie a été retirée ou n’est plus accessible.', textAlign: TextAlign.center, style: BrainetText.regular13h189.copyWith(color: k.texteSecondaire)),
            ]),
          );
        })),
        const BlocEtiquette('Partie 4 sur 6 · Post vidéo'),
        BlocMedia(_f('l_p4b', c), hauteur: 170, indication: '▶  00:24'),
        const BlocTexte('La Ribeira en mouvement, au bord du Douro. #Porto'),
      ]),
  ('283-167119', '289-70546'): (c) => LectureCombineScreen(partie: 1, total: 3, navigationTexte: true, favori: false, blocs: _postsUniquement(c)),
  ('283-167257', '289-70423'): (c) => LectureCombineScreen(partie: 1, total: 3, navigationTexte: true, favori: false, blocs: _memosUniquement(c)),
  ('283-167554', '289-70048'): (c) => LectureCombineScreen(partie: 1, total: 10, navigationTexte: true, favori: false, blocs: _longCombine(c)),
  ('283-167388', '289-70261'): (c) => LectureCombineScreen(partie: 3, navigationTexte: true, favori: false, defilement: 706, blocs: [
        _formatCombine(6),
        BlocWidget(Builder(builder: (ctx) => Text('Porto, au fil des ruelles', style: BrainetText.titre22.copyWith(height: 31.9 / 22, color: BrainetColors.of(ctx).texte)))),
        BlocWidget(auteurLecture(_f('l_avatar', c))),
        _partieLue('Partie 1 · Post', _apercuPost(_f('g_p1', c), 'Lumière des ruelles · Photo · Avec légende', 'Ce matin, j’ai suivi la lumière dans les ruelles de Porto. @ines.cree #Porto')),
        _partieLue('Partie 2 · Mémo', const ApercuMemo(numero: 2, titre: 'Prendre le temps', texte: _memoTemps)),
        BlocWidget(Builder(builder: (ctx) {
          final k = BrainetColors.of(ctx);
          return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            _numero36('Partie 3 · Post'),
            const SizedBox(height: 8),
            ClipRRect(
              borderRadius: BorderRadius.circular(8),
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                ApercuPartie(_f('v_p3', c), hauteur: 182, indication: '00:24'),
                Container(
                  height: 48,
                  color: BrainetColors.mediaNoir,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  child: Row(children: [
                    BrainetIcon(BrainetIcons.pause, taille: 22, couleur: k.texte),
                    const SizedBox(width: 12),
                    Expanded(child: Text('00:08 / 00:24', style: BrainetText.regular13h189.copyWith(color: k.texte))),
                    const SizedBox(width: 12),
                    BrainetIcon(BrainetIcons.volume, taille: 22, couleur: k.texte),
                  ]),
                ),
              ]),
            ),
            const SizedBox(height: 8),
            Text('Une pause à l’atelier avec @ines.cree. Des gestes précis, une lumière douce. #Porto', style: BrainetText.texte15h218.copyWith(color: k.texte)),
            const SizedBox(height: 8),
            Text('Porto, Portugal', style: BrainetText.regular13h189.copyWith(color: k.texteSecondaire)),
          ]);
        })),
        _partieLue('Partie 4 · Post', _apercuPost(_f('v_p4', c), 'Ribeira en mouvement · Vidéo · 00:18', 'Le long du Douro, la ville continue sa journée. #Porto #Ribeira')),
      ]),
  ('283-167772', '289-70020'): (c) => LectureCombineScreen(
        favori: false,
        sansAction: true,
        piedAction: const BoutonCombine('Retour'),
        blocs: [
          BlocWidget(Builder(builder: (ctx) {
            final k = BrainetColors.of(ctx);
            return Padding(
              padding: const EdgeInsets.fromLTRB(16, 128, 16, 0),
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Text('Ce Combiné n’est plus disponible', style: BrainetText.titre22.copyWith(fontSize: 24, height: 34.8 / 24, color: k.texte)),
                const SizedBox(height: 16),
                Text('Il a pu être retiré ou son accès a changé.', style: BrainetText.texte15h218.copyWith(color: k.texteSecondaire)),
              ]),
            );
          })),
        ],
      ),
  ('283-167801', '289-69943'): (c) => LectureCombineScreen(partie: 6, navigationTexte: true, favori: false, actionsGlobales: true, blocs: [
        _formatCombine(6),
        BlocWidget(Builder(builder: (ctx) => Text('Porto, au fil des ruelles', style: BrainetText.titre22.copyWith(height: 31.9 / 22, color: BrainetColors.of(ctx).texte)))),
        const BlocWidget(AvisPartie('Vous avez lu les 6 parties du Combiné.', icone: BrainetIcons.coche)),
        BlocWidget(auteurLecture(_f('l_avatar', c))),
        const BlocWidget(BoutonCombine('Suivre Claire Martin', principal: true)),
        const BlocWidget(BoutonCombine('Voir le profil')),
        BlocWidget(Builder(builder: (ctx) => Text('D’autres Combinés à découvrir', style: BrainetText.semi15.copyWith(height: 21.8 / 15, color: BrainetColors.of(ctx).texte)))),
        for (final (titre, sous, image) in [('Au rythme de l’atelier', 'Inès · 4 parties', 'fin_sugg'), ('Promenades au bord du Douro', 'Claire Martin · 3 parties', 'fin_sugg2')])
          BlocWidget(Builder(builder: (ctx) {
            final k = BrainetColors.of(ctx);
            return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              ClipRRect(borderRadius: BorderRadius.circular(8), child: Image(image: _f(image, c), height: 96, fit: BoxFit.cover)),
              const SizedBox(height: 8),
              Text(titre, style: BrainetText.semi15.copyWith(height: 21.8 / 15, color: k.texte)),
              const SizedBox(height: 8),
              Text(sous, style: BrainetText.regular13h189.copyWith(color: k.texteSecondaire)),
            ]);
          })),
      ]),
  ('283-167883', '289-69753'): (c) => LectureCombineScreen(
        navigationTexte: true,
        favori: false,
        blocs: [_formatCombine(6), ..._couvertureCourte(c), _partieLue('Partie 1 · Post', _apercuPost(_f('u_p1', c), 'Lumière des ruelles · Photo · Avec légende', 'Ce matin, j’ai suivi la lumière dans les ruelles de Porto. @ines.cree #Porto'))],
        hautPanneau: 393,
        panneau: const PanneauLecture(titre: 'Combiné enregistré', simple: true, contenu: [
          OptionPartie('Retirer des favoris', icone: BrainetIcons.favori),
          OptionPartie('Copier le lien', icone: BrainetIcons.lien),
          OptionPartie('Partager', icone: BrainetIcons.envoyer),
          OptionPartie('Masquer ce Combiné', icone: BrainetIcons.oeilBarre),
          OptionPartie('Ne plus suivre Claire Martin', icone: BrainetIcons.retirerPersonne),
          OptionPartie('Signaler', icone: BrainetIcons.drapeau, danger: true),
        ]),
      ),
  ('192-39441', '192-39518'): (c) => LectureCombineScreen(titre: 'Partie 3 sur 6', favori: false, voirCombine: true, progression: false, partie: 3, blocs: [
        const BlocTexte('Post · Claire Martin · 3 octobre', secondaire: true),
        BlocMedia(_f('p_v1', c), hauteur: 230),
        const BlocTexte('Ce matin, j’ai suivi la lumière dans les ruelles de Porto. Des pavés, des façades, et l’envie de ralentir. Merci @ines.cree. #Porto'),
        const BlocWidget(OptionPartie('Porto, Portugal', icone: BrainetIcons.repere)),
        const BlocTexte('Interactions sur cette partie', secondaire: true),
        const BlocWidget(InteractionsCombine(jaime: 32, commentaires: 4, republications: 0)),
      ]),
  ('283-168075', '289-69667'): (c) => LectureCombineScreen(titre: 'Partie 3 sur 6', gauche: 'Retour Combiné', favori: false, voirCombine: true, navigationTexte: true, partie: 3, blocs: _partie('Post', 'Partie 3 · Post', [
        BlocMedia(_f('p_video', c), hauteur: 210, indication: '00:24'),
        const BlocTexte('Une pause à l’atelier avec @ines.cree. Des gestes précis, une lumière douce. #Porto'),
      ])),
  ('283-168161', '289-69577'): (c) => LectureCombineScreen(titre: 'Partie 6 sur 6', gauche: 'Retour Combiné', favori: false, voirCombine: true, navigationTexte: true, partie: 6, blocs: _partie('Post', 'Partie 6 · Post', [
        BlocMedia(_f('p_carr', c), hauteur: 210, indication: '1 / 3'),
        const BlocTexte('Une dernière promenade : la ruelle, la façade et l’atelier. Merci @ines.cree. #Porto'),
        BlocWidget(Row(children: [
          for (final (i, k) in ['p_c0', 'p_c1', 'p_c2'].indexed) ...[
            if (i > 0) const SizedBox(width: 8),
            Expanded(child: ClipRRect(borderRadius: BorderRadius.circular(4), child: Image(image: _f(k, c), height: 48, fit: BoxFit.cover))),
          ],
        ])),
      ])),
  ('283-168251', '289-69492'): (c) => LectureCombineScreen(titre: 'Partie 2 sur 6', gauche: 'Retour Combiné', favori: false, voirCombine: true, navigationTexte: true, partie: 2, blocs: _partie('Mémo', 'Partie 2 · Mémo', [
        const BlocWidget(ApercuMemo(numero: 2, titre: 'Prendre le temps', texte: _court)),
      ])),
  ('283-168336', '289-69330'): (c) => LectureCombineScreen(
        titre: 'Partie 3 sur 6', gauche: 'Retour Combiné', favori: false, voirCombine: true, navigationTexte: true, partie: 3,
        blocs: _partie('Post', 'Partie 3 · Post', [BlocMedia(_f('p_video', c), hauteur: 180, indication: '00:24')]),
        hautPanneau: 264,
        panneau: _commentairesPartie(),
      ),
  ('283-168498', '289-69207'): (c) => LectureCombineScreen(
        titre: 'Partie 3 sur 6', gauche: 'Retour Combiné', favori: false, voirCombine: true, navigationTexte: true, partie: 3,
        blocs: _partie('Post', 'Partie 3 · Post', [BlocMedia(_f('p_video', c), hauteur: 180, indication: '00:24')]),
        hautPanneau: 237,
        panneau: PanneauLecture(titre: 'Partager une partie', simple: true, contenu: [
          Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            const OptionPartie('Partager cette partie', precision: 'Partie 3 · Post vidéo', icone: BrainetIcons.envoyer),
            const SizedBox(height: 8),
            ClipRRect(borderRadius: BorderRadius.circular(8), child: Image(image: _f('sp_partie', c), height: 64, fit: BoxFit.cover)),
          ]),
          Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            const OptionPartie('Partager le Combiné complet', precision: 'Porto, au fil des ruelles · 6 parties', icone: BrainetIcons.partage),
            const SizedBox(height: 8),
            ClipRRect(borderRadius: BorderRadius.circular(8), child: Image(image: _f('sp_combine', c), height: 64, fit: BoxFit.cover)),
          ]),
          Builder(builder: (ctx) {
            final k = BrainetColors.of(ctx);
            Widget mode(BrainetIconData icone, String t) => SizedBox(
                  height: 44,
                  child: Row(children: [
                    BrainetIcon(icone, taille: 20, couleur: k.texte),
                    const SizedBox(width: 12),
                    Expanded(child: Text(t, style: BrainetText.regular14.copyWith(height: 20.3 / 14, color: k.texte))),
                  ]),
                );
            return Container(
              height: 220,
              clipBehavior: Clip.hardEdge,
              decoration: BoxDecoration(color: k.surfaceTertiaire, border: Border.all(color: k.bordure)),
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                SizedBox(
                  height: 44,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: Align(alignment: Alignment.centerLeft, child: Text('Autres options', style: BrainetText.semi15.copyWith(fontSize: 17, height: 24.7 / 17, color: k.texte))),
                  ),
                ),
                Container(height: 1, color: k.bordure),
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 10, 0, 0),
                  child: Column(children: [mode(BrainetIcons.lien, 'Copier le lien de cette partie'), mode(BrainetIcons.partagerSysteme, 'Partager via…')]),
                ),
              ]),
            );
          }),
        ]),
      ),
  ('283-168655', '289-69119'): (c) => LectureCombineScreen(titre: 'Partie 1 sur 6', gauche: 'Retour Combiné', favori: false, voirCombine: true, navigationTexte: true, partie: 1, blocs: _partie(
        'Post', 'Partie 1 · Post', [BlocMedia(_f('p_fav', c), hauteur: 210), const BlocTexte(_porto76)],
        enregistre: true,
        avant: [const BlocWidget(AvisPartie('Partie 1 enregistrée dans vos favoris.', icone: BrainetIcons.coche))],
      )),
  ('283-168772', '289-69077'): (c) => LectureCombineScreen(titre: 'Partie 1 sur 6', gauche: 'Retour Combiné', favori: false, voirCombine: true, navigationTexte: true, partie: 1, blocs: [
        const BlocTexte('Post · Claire Martin · 3 octobre', secondaire: true),
        _carte,
        BlocWidget(Builder(builder: (ctx) {
          final k = BrainetColors.of(ctx);
          return Padding(
            padding: const EdgeInsets.fromLTRB(16, 64, 16, 0),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Text('Cette partie n’est plus disponible', style: BrainetText.titre22.copyWith(height: 1.45, color: k.texte)),
              const SizedBox(height: 16),
              Text('Vous pouvez continuer la lecture des autres parties du Combiné.', style: BrainetText.texte15h218.copyWith(color: k.texteSecondaire)),
              const SizedBox(height: 16),
              const BoutonCombine('Retour au Combiné'),
            ]),
          );
        })),
      ]),
  ('283-168815', '289-68993'): (c) => LectureCombineScreen(titre: 'Partie 1 sur 6', gauche: 'Retour Combiné', favori: false, voirCombine: true, navigationTexte: true, partie: 1,
      blocs: _partie('Post', 'Partie 1 · Post', [BlocMedia(_f('p_porto', c), hauteur: 210), const BlocTexte(_porto76)])),
  ('283-168899', '289-68903'): (c) => LectureCombineScreen(titre: 'Partie 6 sur 6', gauche: 'Retour Combiné', favori: false, voirCombine: true, navigationTexte: true, partie: 6,
      blocs: _partie('Post', 'Partie 6 · Post', [
        BlocMedia(_f('p_derniere', c), hauteur: 210, indication: '1 / 3'),
        const BlocTexte('Une dernière promenade : la ruelle, la façade et l’atelier. Merci @ines.cree. #Porto'),
        BlocWidget(Row(children: [
          for (final (i, k) in ['p_c0', 'p_c1', 'p_c2'].indexed) ...[
            if (i > 0) const SizedBox(width: 8),
            Expanded(child: ClipRRect(borderRadius: BorderRadius.circular(4), child: Image(image: _f(k, c), height: 48, fit: BoxFit.cover))),
          ],
        ])),
      ])),
  ('283-168989', '289-68806'): (c) => LectureCombineScreen(
        titre: 'Partie 1 sur 6', gauche: 'Retour Combiné', favori: false, voirCombine: true, navigationTexte: true, partie: 1,
        blocs: _partie('Post', 'Partie 1 · Post', [BlocMedia(_f('fav_p1', c), hauteur: 180), const BlocTexte(_porto76)]),
        hautPanneau: 613,
        panneau: const PanneauLecture(titre: 'Enregistrer dans les favoris', simple: true, contenu: [
          OptionPartie('Enregistrer cette partie', precision: 'Partie 1 · Post', icone: BrainetIcons.favori),
          OptionPartie('Enregistrer le Combiné complet', precision: 'Porto, au fil des ruelles · 6 parties', icone: BrainetIcons.favori),
        ]),
      ),
  ('283-169084', '289-68725'): (c) => LectureCombineScreen(titre: 'Partie 1 sur 6', gauche: 'Retour Combiné', favori: false, voirCombine: true, navigationTexte: true, partie: 1, blocs: [
        ..._partie('Post', 'Partie 1 · Post', [BlocMedia(_f('p_porto', c), hauteur: 210), const BlocTexte(_porto76)], interactions: false),
        const BlocTexte('Interactions du Combiné', secondaire: true),
        const BlocWidget(InteractionsCombine()),
        const BlocTexte('Partager et enregistrer le Combiné complet'),
      ]),
};

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    await (FontLoader('Inter')..addFont(rootBundle.load('assets/fonts/Inter.ttf'))).load();
  });
  setUp(() => SharedPreferences.setMockInitialValues({}));

  for (final e in ecrans.entries) {
    for (final clair in [false, true]) {
      final id = clair ? e.key.$2 : e.key.$1;
      testWidgets('Figma 07B · $id', (tester) async {
        tester.view.physicalSize = const Size(390, 844);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        final session = Session(
          BrainetApi(client: MockClient((r) async => http.Response(jsonEncode([]), 200))),
          tokenStore: JetonsTest(),
        )..loading = false;
        await tester.pumpWidget(RepaintBoundary(
          key: const ValueKey('ecran'),
          child: cadreFil(session, e.value(clair), clair: clair, navigation: false),
        ));
        await tester.runAsync(() async {
          final ctx = tester.element(find.byType(Scaffold).first);
          for (final w in tester.widgetList<Image>(find.byType(Image))) {
            await precacheImage(w.image, ctx);
          }
          for (final w in tester.widgetList<Container>(find.byType(Container))) {
            final d = w.decoration;
            if (d is BoxDecoration && d.image != null) await precacheImage(d.image!.image, ctx);
          }
        });
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 300));
        expect(tester.takeException(), isNull);
        await expectLater(find.byKey(const ValueKey('ecran')), matchesGoldenFile('goldens/07B/$id.png'));
      });
    }
  }
}
