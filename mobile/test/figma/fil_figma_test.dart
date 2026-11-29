// Captures 390 × 844 de la page Figma « 03A — Fil & interactions »
// (sections 13 à 16), sombre et clair.
// Les photos de démonstration (test/figma/fixtures/03A) sont découpées dans les
// références Figma : dans l'application, elles viennent du serveur.
import 'dart:convert';
import 'dart:io';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/fil/commentaires.dart';
import 'package:brainet_app/features/fil/detail.dart';
import 'package:brainet_app/features/fil/fil_screen.dart';
import 'package:brainet_app/features/fil/partage.dart';
import 'package:brainet_app/features/fil/visionneuse.dart';
import 'package:brainet_app/ui/icons.dart' show BrainetPicto;
import 'package:brainet_app/ui/social_kit.dart';
import 'package:brainet_app/ui/theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'barre_systeme.dart';

class JetonsTest implements TokenStore {
  String? v;
  @override
  Future<String?> read() async => v;
  @override
  Future<void> write(String token) async {
    v = token;
  }

  @override
  Future<void> clear() async {
    v = null;
  }
}

ImageProvider _photo(String nom, bool clair) =>
    MemoryImage(File('test/figma/fixtures/03A/${nom}_${clair ? 'clair' : 'sombre'}.png').readAsBytesSync());

List<MomentApercu> momentsDemo(bool clair) => [
      const MomentApercu(nom: 'Votre Moment', personnel: true, initiales: 'CM'),
      MomentApercu(nom: 'claire', image: _photo('moment_claire', clair)),
      MomentApercu(nom: 'léo', image: _photo('moment_leo', clair), vu: true),
      MomentApercu(nom: 'inès', image: _photo('moment_ines', clair)),
      const MomentApercu(nom: 'julie', initiales: 'CL'),
    ];

List<PublicationVue> publicationsDemo(bool clair, {bool aime = false, bool enregistre = false, bool republie = false}) => [
      PublicationVue(
        id: 'porto',
        nom: 'Claire Martin',
        pseudo: 'claire.photo',
        date: 'Il y a 2 h',
        dateLongue: '3 octobre',
        avatar: _photo('avatar_claire', clair),
        texte: 'Ce matin, j’ai suivi la lumière dans les ruelles de Porto. Des pavés, des façades colorées et des fenêtres ouvertes sur la ville.',
        media: _photo('photo_porto', clair),
        jaime: aime ? 129 : 128,
        commentaires: 12,
        republications: republie ? 25 : 24,
        aime: aime,
        enregistre: enregistre,
        republie: republie,
      ),
      PublicationVue(
        id: 'ines',
        nom: 'Inès Moreau',
        pseudo: 'ines.cree',
        date: 'Il y a 3 h',
        dateLongue: '2 octobre',
        avatar: _photo('moment_ines', clair),
        mediaPleineLargeur: true,
        jaime: 54,
        commentaires: 3,
        republications: 2,
      ),
    ];

/// Écran d'accueil (fil + barre du bas) dans le cadre iPhone du Figma.
Widget cadreFil(Session session, Widget fil, {bool clair = false, Widget? dessus, Destination actif = Destination.accueil, bool navigation = true, double indicateur = 824.5}) => SessionScope(
      session: session,
      child: MaterialApp(
        debugShowCheckedModeBanner: false,
        theme: brainetTheme(clair ? Brightness.light : Brightness.dark),
        builder: (context, child) => MediaQuery(
          data: MediaQuery.of(context).copyWith(
            padding: const EdgeInsets.only(top: 44, bottom: 34),
            viewPadding: const EdgeInsets.only(top: 44, bottom: 34),
          ),
          child: Stack(children: [
            child!,
            if (dessus != null) Positioned.fill(child: Overlay(initialEntries: [OverlayEntry(builder: (_) => dessus)])),
            Positioned(
              left: 0,
              top: 0,
              child: IgnorePointer(child: BrainetPicto(barreSystemeFigma, couleur: clair ? const Color(0xFF111111) : null)),
            ),
            Positioned.fill(child: IgnorePointer(child: CustomPaint(painter: _Indicateur(clair, indicateur)))),
          ]),
        ),
        home: Scaffold(
          body: fil,
          bottomNavigationBar: navigation ? NavigationInferieure(active: actif, onChoisir: (_) {}, initiales: 'CM') : null,
        ),
      ),
    );

class _Indicateur extends CustomPainter {
  _Indicateur(this.clair, [this.haut = 824.5]);
  final bool clair;
  /// Position de l'indicateur d'accueil (cadre Figma plus court : plus haut).
  final double haut;
  @override
  void paint(Canvas canvas, Size size) => canvas.drawRRect(
        RRect.fromRectAndRadius(Rect.fromLTWH(128, haut, 134, 5), const Radius.circular(2.5)),
        Paint()..color = clair ? const Color(0xFF111111) : const Color(0xFFFFFFFF),
      );
  @override
  bool shouldRepaint(_Indicateur oldDelegate) => false;
}

FilScreen _fil(bool clair, {EtatFil etat = EtatFil.charge, SuperpositionFil sup = SuperpositionFil.aucune, ToastFil toast = ToastFil.aucun, bool aime = false, bool enregistre = false, bool republie = false}) =>
    FilScreen(
      etat: etat,
      superposition: sup,
      toast: toast,
      republiee: 0,
      moments: momentsDemo(clair),
      publications: publicationsDemo(clair, aime: aime, enregistre: enregistre, republie: republie),
    );

PublicationVue _claire(bool clair, {FormatPublication format = FormatPublication.photo, bool officiel = false}) => PublicationVue(
      id: 'porto-$format',
      nom: 'Claire Martin',
      pseudo: 'claire.photo',
      date: 'Il y a 2 h',
      dateLongue: '3 octobre',
      avatar: _photo('avatar_claire', clair),
      format: format,
      officiel: officiel,
      texte: format == FormatPublication.combine ? '' : 'Ce matin, j’ai suivi la lumière dans les ruelles de Porto. Des pavés, des façades colorées et des fenêtres ouvertes sur la ville.',
      media: format == FormatPublication.combine ? _photo('combine_porto', clair) : _photo('photo_porto', clair),
      medias: format == FormatPublication.carrousel ? [_photo('photo_porto', clair), _photo('atelier', clair), _photo('photo_porto', clair), _photo('atelier', clair)] : const [],
      titre: format == FormatPublication.combine ? 'Porto, au fil des ruelles' : '',
      surtitre: format == FormatPublication.combine ? 'Combiné · 3 parties · Posts et Mémos' : '',
      sousTitre: format == FormatPublication.combine ? 'À suivre · Mémo — Prendre le temps' : '',
      legende: format == FormatPublication.combine ? 'Un carnet de promenade, entre photos et notes.' : '',
      traduisible: true,
      jaime: 128,
      commentaires: 12,
      republications: 24,
    );

PublicationVue _inesTexte(bool clair) => PublicationVue(
      id: 'ines-texte',
      nom: 'Inès Moreau',
      pseudo: 'ines.cree',
      date: 'Il y a 3 h',
      dateLongue: '3 octobre',
      avatar: _photo('avatar_ines', clair),
      format: FormatPublication.texte,
      titre: 'Créer, c’est aussi prendre le temps.',
      texte: 'À l’atelier, je garde une place pour les essais. Une tasse un peu de travers, une couleur inattendue, un carnet rempli de petites idées.\n\n'
          'Ce sont souvent ces détours qui font naître les choses que je préfère. Aujourd’hui, j’ai laissé les outils de côté pour regarder rétrospectivement ma semaine à l’atelier.',
      traduisible: true,
      jaime: 128,
      commentaires: 12,
      republications: 24,
    );

PublicationVue _leo(bool clair, EtatVideo etat) => PublicationVue(
      id: 'douro',
      nom: 'Léo Dubois',
      pseudo: 'leo.vagabond',
      date: 'Il y a 2 h',
      dateLongue: '3 octobre',
      avatar: _photo('avatar_leo', clair),
      format: FormatPublication.video,
      etatVideo: etat,
      texte: 'Le Douro au lever du jour. Quarante-deux secondes pour ralentir.',
      media: _photo('video_douro', clair),
      traduisible: true,
      jaime: 128,
      commentaires: 12,
      republications: 24,
    );

PublicationVue _inesPhoto(bool clair) => PublicationVue(
      id: 'ines',
      nom: 'Inès Moreau',
      pseudo: 'ines.cree',
      date: 'Il y a 3 h',
      dateLongue: '3 octobre',
      avatar: _photo('avatar_ines', clair),
      media: _photo('atelier', clair),
      mediaPleineLargeur: true,
      jaime: 54,
      commentaires: 3,
      republications: 2,
    );

/// Section 15 : liste sans Moments, filet entre publications.
FilScreen _format(bool clair, PublicationVue premiere, {bool moments = false, SuperpositionFil sup = SuperpositionFil.aucune}) => FilScreen(
      etat: EtatFil.charge,
      superposition: sup,
      republiee: 0,
      avecMoments: moments,
      separateurs: !moments,
      moments: momentsDemo(clair),
      publications: [premiere, _inesPhoto(clair)],
    );

final Map<String, (bool, FilScreen Function(bool))> etats = {
  // 15 — Formats de publication
  '91-1886': (false, (c) => _format(c, _claire(c))),
  '91-1966': (false, (c) => _format(c, _inesTexte(c))),
  '91-2047': (false, (c) => _format(c, _claire(c, format: FormatPublication.carrousel))),
  '91-2137': (false, (c) => _format(c, _leo(c, EtatVideo.lecture))),
  '91-2224': (false, (c) => _format(c, _claire(c, format: FormatPublication.combine))),
  '91-2310': (false, (c) => _format(c, _leo(c, EtatVideo.chargement))),
  '91-2394': (false, (c) => _format(c, _leo(c, EtatVideo.indisponible))),
  '97-14539': (false, (c) => _format(c, _claire(c, officiel: true), moments: true)),
  '93-6430': (true, (c) => _format(c, _claire(c))),
  '97-15372': (true, (c) => _format(c, _claire(c, officiel: true), moments: true)),
  '336-103708': (false, (c) => _format(c, _claire(c), sup: SuperpositionFil.options)),
  '336-103858': (true, (c) => _format(c, _claire(c), sup: SuperpositionFil.options)),
  // 13 — Fil d'actualité
  '91-1194': (false, (c) => _fil(c)),
  '91-1301': (false, (c) => _fil(c, etat: EtatFil.chargement)),
  '91-1383': (false, (c) => _fil(c, etat: EtatFil.vide)),
  '91-1459': (false, (c) => _fil(c, etat: EtatFil.erreur)),
  '91-1540': (false, (c) => _fil(c, sup: SuperpositionFil.creation)),
  '91-1660': (false, (c) => _fil(c, toast: ToastFil.enregistree, enregistre: true)),
  '97-13854': (false, (c) => _fil(c, sup: SuperpositionFil.informations)),
  '97-14018': (false, (c) => _fil(c, sup: SuperpositionFil.republier)),
  '97-14176': (false, (c) => _fil(c, toast: ToastFil.republiee, republie: true)),
  '97-14361': (false, (c) => _fil(c, aime: true)),
  '93-6276': (true, (c) => _fil(c)),
  '97-14687': (true, (c) => _fil(c, sup: SuperpositionFil.informations)),
  '97-14851': (true, (c) => _fil(c, sup: SuperpositionFil.republier)),
  '97-15009': (true, (c) => _fil(c, toast: ToastFil.republiee, republie: true)),
  '97-15194': (true, (c) => _fil(c, aime: true)),
  // 14 — Menu Brainet
  '91-1772': (false, (c) => _fil(c, sup: SuperpositionFil.menuBrainet)),
  '93-6344': (true, (c) => _fil(c, sup: SuperpositionFil.menuBrainet)),
};

ImageProvider _fixe(String nom) => MemoryImage(File('test/figma/fixtures/03A/$nom.png').readAsBytesSync());

PublicationVue _album({String photo = 'visionneuse_porto'}) => PublicationVue(
      id: 'porto',
      nom: 'Claire Martin',
      pseudo: 'claire.photo',
      date: 'Il y a 2 h',
      format: FormatPublication.carrousel,
      medias: [for (var i = 0; i < 4; i++) _fixe(photo)],
    );

PublicationVue _douro() => PublicationVue(
      id: 'douro',
      nom: 'Léo Dubois',
      pseudo: 'leo.vagabond',
      date: 'Il y a 2 h',
      format: FormatPublication.video,
      texte: 'Le Douro au lever du jour. Quarante-deux secondes pour ralentir.',
      media: _fixe('lecteur_douro'),
    );

Widget _lecteur(EtatLecteur e, int s) => LecteurVideo(p: _douro(), etat: e, position: Duration(seconds: s), duree: const Duration(seconds: 42));

List<CommentaireVue> _commentaires({bool envoi = false}) => [
      const CommentaireVue(id: '1', pseudo: 'claire.photo', initiales: 'CL', texte: 'Cette lumière est magnifique. Tu étais dans quel quartier ?', moment: '2 h', jaime: 8),
      const CommentaireVue(id: '2', pseudo: 'leo.vagabond', initiales: 'LV', texte: 'On dirait que la ville se réveille.', moment: '1 h', jaime: 3),
      const CommentaireVue(id: '3', pseudo: 'ines.cree', initiales: 'IC', texte: 'Ces façades, quelle inspiration pour l’atelier !', moment: '48 min', jaime: 5),
      const CommentaireVue(id: '4', pseudo: 'claire.photo', initiales: 'CL', texte: 'J’adore les petits détails sur les balcons.', moment: '32 min', jaime: 2),
      const CommentaireVue(id: '5', pseudo: 'leo.vagabond', initiales: 'LV', texte: 'Une belle raison de se lever tôt.', moment: '12 min', jaime: 1),
      if (envoi) const CommentaireVue(id: 'envoi', pseudo: 'camille.martin', initiales: 'CM', texte: 'Merci Claire, près de la Ribeira !', envoi: true),
    ];

/// Fil derrière le panneau : publication photo pleine largeur, sans Moments.
FilScreen _filDerriere(bool clair) => FilScreen(
      etat: EtatFil.charge,
      avecMoments: false,
      moments: const [],
      publications: [
        PublicationVue(
          id: 'porto',
          nom: 'Claire Martin',
          pseudo: 'claire.photo',
          date: 'Il y a 2 h',
          avatar: _photo('avatar_claire', clair),
          media: _photo('porto_large', clair),
          mediaPleineLargeur: true,
          jaime: 128,
          commentaires: 12,
          republications: 24,
        ),
      ],
    );

const _brouillon = 'Merci Claire, près de la Ribeira !';

const _dest = [
  DestinataireVue(id: 'claire', nom: 'Claire', pseudo: 'claire.photo', initiales: 'CL'),
  DestinataireVue(id: 'leo', nom: 'Léo', pseudo: 'leo.vagabond', initiales: 'LV'),
  DestinataireVue(id: 'ines', nom: 'Inès', pseudo: 'ines.cree', initiales: 'IC'),
];
const _deux = {'claire', 'leo'};
const _note = 'Ces ruelles m’ont fait penser à vous.';

PanneauPartage _partage({Set<String> choix = const {}, String message = '', String recherche = '', List<DestinataireVue>? resultats, EtatPartage etat = EtatPartage.saisie, bool accesLimite = false}) =>
    PanneauPartage(postId: 'porto', recents: _dest, resultats: resultats, recherche: recherche, selection: choix, message: message, etat: etat, accesLimite: accesLimite);

const _parent = CommentaireVue(id: '1', pseudo: 'claire.photo', initiales: 'CL', texte: 'Cette lumière est magnifique. Tu étais dans quel quartier ?', moment: '2 h', jaime: 8);
const _reponses = [
  CommentaireVue(id: 'r1', pseudo: 'leo.vagabond', initiales: 'LV', texte: 'Près de la Ribeira, je crois !', moment: '1 h', jaime: 2, parent: '1'),
  CommentaireVue(id: 'r2', pseudo: 'camille.martin', initiales: 'CM', texte: 'Oui, juste au-dessus du quai. Merci Claire !', moment: '54 min', jaime: 3, parent: '1'),
  CommentaireVue(id: 'r3', pseudo: 'claire.photo', initiales: 'CL', texte: 'Merci, je note pour ma prochaine balade.', moment: '43 min', jaime: 1, parent: '1'),
];

PanneauCommentaires _rep({EtatCommentaires etat = EtatCommentaires.charge, int total = 3, String brouillon = ''}) => PanneauCommentaires(
      postId: 'porto',
      parent: _parent,
      repondreA: 'claire.photo',
      total: total,
      initiales: 'CM',
      etat: etat,
      brouillon: brouillon,
      commentaires: etat == EtatCommentaires.charge ? _reponses : const [],
    );

/// Section 18 : panneau « Commentaires » au-dessus du fil (clavier : référence statique du Figma).
final Map<String, (bool, Widget Function())> panneaux = {
  '91-2912': (false, () => PanneauCommentaires(postId: 'porto', total: 12, initiales: 'CM', commentaires: _commentaires())),
  '91-3036': (false, () => PanneauCommentaires(postId: 'porto', total: 12, initiales: 'CM', developpe: true, commentaires: _commentaires())),
  '91-3150': (false, () => _clavier(PanneauCommentaires(postId: 'porto', total: 12, initiales: 'CM', developpe: true, brouillon: _brouillon, commentaires: _commentaires()))),
  '91-3317': (false, () => PanneauCommentaires(postId: 'porto', total: 12, initiales: 'CM', developpe: true, brouillon: _brouillon, commentaires: _commentaires(envoi: true))),
  '91-3441': (false, () => PanneauCommentaires(postId: 'porto', total: 12, initiales: 'CM', developpe: true, brouillon: _brouillon, echec: true, commentaires: _commentaires())),
  '91-3563': (false, () => const PanneauCommentaires(postId: 'porto', total: 0, initiales: 'CM', commentaires: [])),
  '93-6619': (true, () => PanneauCommentaires(postId: 'porto', total: 12, initiales: 'CM', commentaires: _commentaires())),
  // 19 — Réponses aux commentaires
  '91-3642': (false, () => _rep()),
  '91-3760': (false, () => _clavier(_rep(brouillon: _brouillon))),
  '91-3934': (false, () => _rep(etat: EtatCommentaires.chargement)),
  '91-4025': (false, () => _rep(etat: EtatCommentaires.vide, total: 0)),
  '91-4115': (false, () => _rep(etat: EtatCommentaires.erreur)),
  '93-6734': (true, () => _rep()),
  // 20 — Partage de publication
  '91-4207': (false, () => _partage()),
  '91-4315': (false, () => _partage(choix: _deux, message: _note)),
  '91-4426': (false, () => _partage(recherche: 'Claire', resultats: [_dest.first])),
  '91-4518': (false, () => _partage(recherche: 'marie.porto', resultats: const [])),
  '91-4604': (false, () => _partage(choix: _deux, message: _note, etat: EtatPartage.envoi)),
  '91-4716': (false, () => _partage(choix: _deux, message: _note, etat: EtatPartage.envoye)),
  '91-4829': (false, () => _partage(choix: _deux, message: _note, etat: EtatPartage.echec)),
  '91-4942': (false, () => _partage(etat: EtatPartage.lienCopie)),
  '91-5052': (false, () => _partage(accesLimite: true)),
  '93-6842': (true, () => _partage()),
};

Widget _clavier(Widget panneau) => Builder(
      builder: (context) => Stack(children: [
        MediaQuery(data: MediaQuery.of(context).copyWith(viewInsets: const EdgeInsets.only(bottom: 278)), child: panneau),
        Positioned(left: 0, right: 0, bottom: 0, child: Image(image: _fixe('clavier'), width: 390, height: 278)),
      ]),
    );

PublicationVue _claireDetail(bool clair, {bool combine = false}) => PublicationVue(
      id: 'porto',
      nom: 'Claire Martin',
      pseudo: 'claire.photo',
      date: 'Il y a 2 h',
      dateLongue: '3 octobre',
      avatar: _photo('avatar_claire', clair),
      format: combine ? FormatPublication.combine : FormatPublication.photo,
      texte: combine ? '' : 'Ce matin, j’ai suivi la lumière dans les ruelles de Porto. Des pavés, des façades et le temps de regarder. Une ville qui se découvre à pied, sans itinéraire précis.',
      titre: combine ? 'Porto, au fil des ruelles' : '',
      surtitre: combine ? 'Combiné · 3 parties · Posts et Mémos' : '',
      media: combine ? null : _photo('detail_porto', clair),
      traduisible: true,
      jaime: 128,
      commentaires: 12,
      republications: 24,
    );

/// Section 17 : détail (références corrigées : barre du bas remise en bas).
final Map<String, (bool, Widget Function(bool))> details = {
  '91-2701': (false, (c) => DetailPublication(id: 'porto', p: _claireDetail(c), apercu: _apercu)),
  '93-6555': (true, (c) => DetailPublication(id: 'porto', p: _claireDetail(c), apercu: _apercu)),
  '91-2782': (
    false,
    (c) => DetailPublication(id: 'porto', p: _claireDetail(c, combine: true), apercu: const [], parties: [
          PartieCombine(type: 'Post', titre: 'La lumière des ruelles', image: _photo('combine_partie', c)),
          const PartieCombine(type: 'Mémo', titre: 'Prendre le temps', texte: 'Partir tôt, suivre les pavés et s’arrêter là où la lumière entre. Mon meilleur itinéraire : ne pas en avoir.'),
          PartieCombine(type: 'Post', titre: 'Une pause à l’atelier', texte: 'Création et quotidien à Porto', image: _photo('combine_atelier', c), compacte: true),
        ])
  ),
  '91-2867': (false, (c) => const DetailPublication(id: 'porto', indisponible: true)),
};

/// Détail réutilisé par 03B (31B : publication ouverte depuis la recherche).
Widget detailDemo(bool c, {bool combine = false, bool indisponible = false, bool enregistre = false}) {
  if (indisponible) return const DetailPublication(id: 'porto', indisponible: true);
  if (combine) return details['91-2782']!.$2(c);
  return DetailPublication(id: 'porto', p: _claireDetail(c).copie(enregistre: enregistre), apercu: _apercu);
}

const _apercu = [
  ApercuCommentaire('leo.vagabond', 'On dirait que la ville se réveille.', initiales: 'LV'),
  ApercuCommentaire('ines.cree', 'Ces façades, quelle inspiration !', initiales: 'IC'),
];

/// Section 16 : plein écran (toujours sombre, sans barre du bas ni indicateur).
final Map<String, (bool, Widget Function())> immersifs = {
  '91-2478': (false, () => VisionneusePhoto(p: _album(), lieu: 'Porto, Portugal')),
  '91-2516': (false, () => VisionneusePhoto(p: _album(photo: 'visionneuse_porto_hd'), lieu: 'Porto, Portugal', zoomee: true)),
  '91-2554': (false, () => VisionneusePhoto(p: _album(), lieu: 'Porto, Portugal', commandesMasquees: true)),
  '93-6481': (true, () => VisionneusePhoto(p: _album(), lieu: 'Porto, Portugal')),
  '91-2572': (false, () => _lecteur(EtatLecteur.lecture, 15)),
  '91-2607': (false, () => _lecteur(EtatLecteur.terminee, 42)),
  '91-2642': (false, () => _lecteur(EtatLecteur.chargement, 0)),
  '91-2676': (false, () => _lecteur(EtatLecteur.indisponible, 0)),
  '93-6520': (true, () => _lecteur(EtatLecteur.lecture, 15)),
};

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    await (FontLoader('Inter')..addFont(rootBundle.load('assets/fonts/Inter.ttf'))).load();
  });
  setUp(() => SharedPreferences.setMockInitialValues({}));

  final tous = <String, (bool, Widget Function(bool), Widget Function()?)>{
    for (final e in etats.entries) e.key: (e.value.$1, e.value.$2, null),
    for (final e in panneaux.entries) e.key: (e.value.$1, _filDerriere, e.value.$2),
    for (final e in details.entries) e.key: (e.value.$1, e.value.$2, null),
  };
  // 08B · 107 — Combiné enregistré en favori : même écran que le Fil (03A).
  final favoris08B = <String, (bool, Widget Function(bool), Widget Function()?)>{
    '253-55067': (false, (c) => _format(c, _claire(c, format: FormatPublication.combine)), null),
    '253-77129': (true, (c) => _format(c, _claire(c, format: FormatPublication.combine)), null),
    '253-54848': (false, (c) => DetailPublication(id: 'porto', p: _claireDetail(c), apercu: _apercu), null),
    '253-76928': (true, (c) => DetailPublication(id: 'porto', p: _claireDetail(c), apercu: _apercu), null),
  };
  // Cadres 08B sans barre de navigation.
  const sansNavigation = {'253-54848', '253-76928'};
  for (final (page, e) in [for (final e in tous.entries) ('03A', e), for (final e in favoris08B.entries) ('08B', e)]) {
    testWidgets('Figma $page · ${e.key}', (tester) async {
      tester.view.physicalSize = const Size(390, 844);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final (clair, ecran, dessus) = e.value;
      final session = Session(
        BrainetApi(client: MockClient((r) async => http.Response(jsonEncode([]), 200))),
        tokenStore: JetonsTest(),
      )..loading = false;
      await tester.pumpWidget(RepaintBoundary(key: const ValueKey('ecran'), child: cadreFil(session, ecran(clair), clair: clair, dessus: dessus?.call(), navigation: !sansNavigation.contains(e.key))));
      await tester.runAsync(() async {
        final ctx = tester.element(find.byType(Scaffold).first);
        await precacheImage(const AssetImage(symboleBrainet), ctx);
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
      await expectLater(find.byKey(const ValueKey('ecran')), matchesGoldenFile('goldens/$page/${e.key}.png'));
    });
  }


  for (final e in immersifs.entries) {
    testWidgets('Figma 03A · ${e.key}', (tester) async {
      tester.view.physicalSize = const Size(390, 844);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final (clair, ecran) = e.value;
      await tester.pumpWidget(RepaintBoundary(
        key: const ValueKey('ecran'),
        child: MaterialApp(
          debugShowCheckedModeBanner: false,
          theme: brainetTheme(clair ? Brightness.light : Brightness.dark),
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(context).copyWith(
              padding: const EdgeInsets.only(top: 44, bottom: 34),
              viewPadding: const EdgeInsets.only(top: 44, bottom: 34),
            ),
            child: Stack(children: [
              child!,
              Positioned(left: 0, top: 0, child: IgnorePointer(child: BrainetPicto(barreSystemeFigma))),
            ]),
          ),
          home: Scaffold(body: ecran()),
        ),
      ));
      await tester.runAsync(() async {
        final ctx = tester.element(find.byType(Scaffold).first);
        for (final w in tester.widgetList<Container>(find.byType(Container))) {
          final d = w.decoration;
          if (d is BoxDecoration && d.image != null) await precacheImage(d.image!.image, ctx);
        }
      });
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));
      expect(tester.takeException(), isNull);
      await expectLater(find.byKey(const ValueKey('ecran')), matchesGoldenFile('goldens/03A/${e.key}.png'));
    });
  }
}
