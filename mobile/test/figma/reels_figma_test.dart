// Captures 390 × 844 de la page Figma « 04 — Reels ». Le lecteur est toujours
// sombre ; seuls les toasts et dialogues suivent le thème clair.
import 'dart:convert';
import 'dart:io';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/fil/commentaires.dart';
import 'package:brainet_app/features/fil/partage.dart';
import 'package:brainet_app/features/reels/panneaux_reel.dart';
import 'package:brainet_app/features/reels/reels_screen.dart';
import 'package:brainet_app/ui/icons.dart';
import 'package:brainet_app/ui/social_kit.dart';
import 'package:brainet_app/ui/theme.dart';
import 'package:brainet_app/ui/tokens.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'fil_figma_test.dart' show cadreFil, JetonsTest;

ImageProvider _f(String nom) => MemoryImage(File('test/figma/fixtures/04/$nom.png').readAsBytesSync());

const _legende = 'Le Douro au petit matin. Une pause avant que la ville s’éveille.';
const _complete = 'Le Douro au petit matin. Une pause avant que la ville s’éveille. Les pas ralentissent sur le quai, la lumière change et Porto s’ouvre doucement.';

ReelVue _leo({SuiviReel suivi = SuiviReel.abonne, bool prive = false, bool aime = false, bool republie = false, bool enregistre = false}) => ReelVue(
      nom: 'Léo Dubois',
      pseudo: '@leo.vagabond',
      legende: _legende,
      legendeComplete: _complete,
      avatar: _f('leo40'),
      couverture: _f('couverture'),
      suivi: suivi,
      prive: prive,
      jaime: aime ? 981 : 980,
      republications: republie ? 13 : 12,
      aime: aime,
      republie: republie,
      enregistre: enregistre,
    );

/// Écran : (lecteur, son, toast, dialogue plein écran, bannières, sans barre).
typedef Ecran = ({Widget lecteur, bool son, Widget? toast, Widget? dialogue, List<Widget> bannieres});

Ecran _e(Widget lecteur, {bool son = false, Widget? toast, Widget? dialogue, List<Widget> bannieres = const []}) =>
    (lecteur: lecteur, son: son, toast: toast, dialogue: dialogue, bannieres: bannieres);

/// Section 32 — Lecteur Reels.
final Map<(String, String), Ecran Function()> lecteur = {
  ('119-184189', '126-22821'): () => _e(LecteurReel(r: _leo())),
  ('119-184504', '126-22933'): () => _e(LecteurReel(
        r: ReelVue(nom: 'Claire Martin', pseudo: '@claire.photo', legende: _legende, avatar: _f('claire40'), couverture: _f('couverture'), suivi: SuiviReel.suivre),
      )),
  ('119-184821', '126-23047'): () => _e(LecteurReel(r: _leo(prive: true))),
  ('119-185137', '126-23161'): () => _e(LecteurReel(
        r: ReelVue(nom: 'Atelier Porto', pseudo: '@atelier.porto', legende: _legende, initiales: 'AP', couverture: _f('couverture'), officiel: true),
      )),
  ('119-185453', '126-23277'): () => _e(LecteurReel(r: _leo()), son: true),
  ('119-185768', '126-23389'): () => _e(LecteurReel(r: _leo(), pause: true)),
  ('119-186085', '126-23504'): () => _e(LecteurReel(r: _leo(), developpe: true)),
  ('119-186400', '126-23616'): () => _e(LecteurReel(r: _leo(aime: true))),
  ('119-186715', '126-23728'): () => _e(LecteurReel(r: _leo(republie: true)), toast: const ConfirmationReel('Reel republié', action: 'Annuler')),
  ('119-187034', '126-23844'): () => _e(LecteurReel(r: _leo(enregistre: true)), toast: const ConfirmationReel('Reel enregistré')),
  ('119-187351', '126-23958'): () => _e(LecteurReel(
        r: ReelVue(nom: 'Camille Martin', pseudo: '@camille.martin', legende: _legende, initiales: 'CM', couverture: _f('couverture'), suivi: SuiviReel.aucun),
        mien: true,
      )),
  ('119-187665', '126-24069'): () => _e(LecteurReel(r: _leo(), pause: true),
      dialogue: const DialogueReel(titre: 'Republier', texte: 'Partagez ce Reel avec vos abonnés.', principal: 'Republier')),
};

// ——— 33 · 34 · 35 : panneaux (positionnés hors cadre dans le Figma : zone masquée) ———

Ecran _p(Widget panneau) => _e(LecteurReel(r: _leo(), pause: true), dialogue: panneau);

List<CommentaireVue> _commentaires({bool envoi = false}) => [
      const CommentaireVue(id: '1', pseudo: 'claire.photo', initiales: 'CL', texte: 'Cette lumière est magnifique. Tu étais dans quel quartier ?', moment: '2 h', jaime: 8),
      const CommentaireVue(id: '2', pseudo: 'leo.vagabond', initiales: 'LV', texte: 'On dirait que la ville se réveille.', moment: '1 h', jaime: 3),
      const CommentaireVue(id: '3', pseudo: 'ines.cree', initiales: 'IC', texte: 'Ces façades, quelle inspiration pour l’atelier !', moment: '48 min', jaime: 5),
      const CommentaireVue(id: '4', pseudo: 'claire.photo', initiales: 'CL', texte: 'J’adore les petits détails sur les balcons.', moment: '32 min', jaime: 2),
      const CommentaireVue(id: '5', pseudo: 'leo.vagabond', initiales: 'LV', texte: 'Une belle raison de se lever tôt.', moment: '12 min', jaime: 1),
      if (envoi) const CommentaireVue(id: 'envoi', pseudo: 'camille.martin', initiales: 'CM', texte: 'Très beau Reel !', envoi: true),
    ];
const _brouillon = 'Très beau Reel !';
const _parent = CommentaireVue(id: '1', pseudo: 'claire.photo', initiales: 'CL', texte: 'Cette lumière est magnifique. Tu étais dans quel quartier ?', moment: '2 h', jaime: 8);
const _reponses = [
  CommentaireVue(id: 'r1', pseudo: 'leo.vagabond', initiales: 'LV', texte: 'Près de la Ribeira, je crois !', moment: '1 h', jaime: 2, parent: '1'),
  CommentaireVue(id: 'r2', pseudo: 'camille.martin', initiales: 'CM', texte: 'Oui, juste au-dessus du quai. Merci Claire !', moment: '54 min', jaime: 3, parent: '1'),
];
Widget _clavier(Widget panneau) => Builder(
      builder: (context) => Stack(children: [
        MediaQuery(data: MediaQuery.of(context).copyWith(viewInsets: const EdgeInsets.only(bottom: 278)), child: panneau),
        Positioned(left: 0, right: 0, bottom: 0, child: Image(image: _f('clavier'), width: 390, height: 278)),
      ]),
    );
PanneauCommentaires _com({bool developpe = false, String brouillon = '', bool echec = false, bool envoi = false, int total = 48, List<CommentaireVue>? liste, EtatCommentaires? etat}) =>
    PanneauCommentaires(postId: 'reel', opaciteVoile: 0.55, total: total, initiales: 'CM', developpe: developpe, brouillon: brouillon, echec: echec, etat: etat, commentaires: liste ?? _commentaires(envoi: envoi));
PanneauCommentaires _rep({String brouillon = '', int total = 3}) =>
    PanneauCommentaires(postId: 'reel', opaciteVoile: 0.55, parent: _parent, repondreA: 'claire.photo', total: total, initiales: 'CM', brouillon: brouillon, commentaires: _reponses);

/// Section 33 — Commentaires Reel.
final Map<(String, String), Ecran Function()> commentaires = {
  ('119-187990', '126-24190'): () => _p(_com()),
  ('119-188402', '126-24340'): () => _p(_com(developpe: true)),
  ('119-188814', '126-24490'): () => _p(_clavier(_com(developpe: true, brouillon: _brouillon))),
  ('119-189298', '126-24710'): () => _p(_com(developpe: true, brouillon: _brouillon, envoi: true)),
  ('119-189711', '126-24860'): () => _p(_com(developpe: true, total: 49, liste: [..._commentaires(), const CommentaireVue(id: 'cm', pseudo: 'camille.martin', initiales: 'CM', texte: 'Très beau Reel !', moment: 'À l’instant')])),
  ('119-190123', '126-25010'): () => _p(_com(developpe: true, brouillon: _brouillon, echec: true)),
  ('119-190535', '126-25160'): () => _p(_com(total: 0, liste: const [])),
  ('119-190956', '126-25240'): () => _p(_com(developpe: true, etat: EtatCommentaires.chargement)),
  ('119-191421', '126-25338'): () => _p(_rep()),
  ('119-191825', '126-25479'): () => _p(_com(developpe: true, etat: EtatCommentaires.erreur)),
  ('119-192237', '126-25629'): () => _p(_clavier(_rep(brouillon: 'Merci !'))),
  ('119-192744', '126-25809'): () => _p(_com(developpe: true, brouillon: _brouillon)),
};

const _dest = [
  DestinataireVue(id: 'claire', nom: 'Claire', pseudo: 'claire.photo', initiales: 'CL'),
  DestinataireVue(id: 'leo', nom: 'Léo', pseudo: 'leo.vagabond', initiales: 'LV'),
  DestinataireVue(id: 'ines', nom: 'Inès', pseudo: 'ines.cree', initiales: 'IC'),
];
const _deux = {'claire', 'leo'};
const _note = 'Regarde ce Reel !';
PanneauPartage _partage({Set<String> choix = const {}, String message = '', String recherche = '', List<DestinataireVue>? resultats, EtatPartage etat = EtatPartage.saisie, bool accesLimite = false}) =>
    PanneauPartage(postId: 'reel', opaciteVoile: 0.55, recents: _dest, resultats: resultats, recherche: recherche, selection: choix, message: message, etat: etat, accesLimite: accesLimite);

/// Section 34 — Partage Reel.
final Map<(String, String), Ecran Function()> partage = {
  ('119-193163', '126-25966'): () => _p(_partage()),
  ('119-193556', '126-26093'): () => _p(_partage(choix: _deux, message: _note)),
  ('119-194009', '126-26225'): () => _p(_partage(recherche: 'Cl')),
  ('119-194416', '126-26338'): () => _p(_partage(recherche: 'Claire', resultats: [_dest.first])),
  ('119-194823', '126-26451'): () => _p(_partage(recherche: 'marie.porto', resultats: const [])),
  ('119-195232', '126-26562'): () => _p(_clavier(_partage(choix: _deux, message: _note))),
  ('119-195754', '126-26745'): () => _p(_partage(choix: _deux, message: _note, etat: EtatPartage.envoi)),
  ('119-196208', '126-26877'): () => _p(_partage(choix: _deux, message: _note, etat: EtatPartage.envoye)),
  ('119-196661', '126-27009'): () => _p(_partage(choix: _deux, message: _note, etat: EtatPartage.echec)),
  ('119-197114', '126-27141'): () => _p(_partage(etat: EtatPartage.lienCopie)),
  ('119-197509', '126-27270'): () => _p(_partage(accesLimite: true)),
  ('119-197905', '126-27401'): () => _p(_partage()),
  ('119-198319', '126-27489'): () => _p(_partage(accesLimite: true)),
};

List<Widget> _menuLecteur({bool suivi = false, bool limite = false}) => [
      MenuReel([
        ActionMenuReel(BrainetIcons.favori, suivi ? 'Retirer des favoris' : 'Ajouter aux favoris'),
        const ActionMenuReel(BrainetIcons.lien, 'Copier le lien'),
        const ActionMenuReel(BrainetIcons.partagerSysteme, 'Partager via…'),
        ActionMenuReel(BrainetIcons.republier, suivi ? 'Annuler la republication' : 'Republier'),
        const ActionMenuReel(BrainetIcons.utilisateur, 'Voir le profil'),
        if (suivi) const ActionMenuReel(BrainetIcons.retirerPersonne, 'Ne plus suivre @leo.vagabond'),
        const ActionMenuReel(BrainetIcons.oeilBarre, 'Masquer ce Reel'),
        const ActionMenuReel(BrainetIcons.aide, 'Pourquoi je vois ce Reel ?'),
        const ActionMenuReel(BrainetIcons.drapeau, 'Signaler', danger: true),
      ]),
      if (limite) const TexteReel('Le partage de ce Reel est limité par son auteur.'),
    ];
List<Widget> _menuProprio({bool telechargement = false}) => [
      MenuReel([
        const ActionMenuReel(BrainetIcons.crayonSimple, 'Modifier la légende'),
        const ActionMenuReel(BrainetIcons.lien, 'Copier le lien'),
        const ActionMenuReel(BrainetIcons.partagerSysteme, 'Partager via…'),
        const ActionMenuReel(BrainetIcons.statistiques, 'Voir l’activité'),
        const ActionMenuReel(BrainetIcons.bulle, 'Gérer les commentaires'),
        if (telechargement) const ActionMenuReel(BrainetIcons.telecharger, 'Enregistrer la vidéo sur l’appareil'),
        const ActionMenuReel(BrainetIcons.poubelle, 'Supprimer le Reel', danger: true),
      ]),
    ];
const _motifs = ['Spam ou arnaque', 'Harcèlement ou intimidation', 'Discours haineux', 'Violence ou contenu dangereux', 'Nudité ou contenu sexuel', 'Atteinte à la vie privée', 'Autre'];
List<Widget> _precisions(Widget fin) => [
      const TexteReel('Léo Dubois · @leo.vagabond', secondaire: false, gras: true),
      const TexteReel('Spam ou arnaque', secondaire: false, taille: 14, gras: true),
      const TexteReel('Ajouter des précisions', secondaire: false),
      const TexteReel('Ce compte propose un lien trompeur.'),
      const TexteReel('Facultatif', taille: 12),
      fin,
    ];
Ecran _menu(String titre, double h, List<Widget> e) => _p(PanneauReel(titre: titre, hauteur: h, enfants: e));
Ecran _toastMenu(String texte, {String? action}) => _e(LecteurReel(r: _leo(), pause: true), toast: ConfirmationReel(texte, action: action));

/// Section 35 — Menu Reel.
final Map<(String, String), Ecran Function()> menus = {
  ('119-198714', '126-27618'): () => _menu('Options du Reel', 524, _menuLecteur()),
  ('119-199066', '126-27711'): () => _menu('Options du Reel', 564, _menuLecteur(suivi: true)),
  ('119-199419', '126-27806'): () => _menu('Options du Reel', 524, _menuLecteur(limite: true)),
  ('119-199770', '126-27898'): () => _menu('Pourquoi je vois ce Reel ?', 264, const [TexteReel('Ce Reel vous est proposé dans votre fil de découverte.', taille: 14), BoutonReel('Fermer', plein: false)]),
  ('119-200098', '126-27959'): () => _menu('Pourquoi je vois ce Reel ?', 264, const [TexteReel('Vous suivez ce compte.', taille: 14), BoutonReel('Fermer', plein: false)]),
  ('119-200426', '126-28020'): () => _toastMenu('Reel masqué', action: 'Annuler'),
  ('119-200746', '126-28071'): () => _toastMenu('Ne plus suivre @leo.vagabond', action: 'Annuler'),
  ('119-201065', '126-28121'): () => _menu('Votre Reel', 524, _menuProprio()),
  ('119-201408', '126-28203'): () => _menu('Votre Reel', 524, _menuProprio(telechargement: true)),
  ('119-201754', '126-28289'): () => _menu('Gérer les commentaires', 364, const [
        MenuReel([
          ActionMenuReel(BrainetIcons.cercleCoche, 'Autoriser les commentaires', hauteur: 52),
          ActionMenuReel(BrainetIcons.cercle, 'Limiter les commentaires', hauteur: 52),
          ActionMenuReel(BrainetIcons.cercle, 'Désactiver les commentaires', hauteur: 44),
        ]),
        BoutonReel('Enregistrer'),
      ]),
  ('119-202090', '126-28361'): () => _menu('Supprimer ce Reel ?', 552, const [TexteReel('Il ne sera plus visible dans votre profil ni dans le fil Reels.', taille: 14), BoutonReel('Annuler', plein: false), BoutonReel('Supprimer', danger: true)]),
  ('119-202414', '126-28417'): () => _menu('Supprimer ce Reel ?', 552, const [TexteReel('Il ne sera plus visible dans votre profil ni dans le fil Reels.', taille: 14), BoutonReel('Annuler', plein: false), BoutonReel('Suppression…', danger: true)]),
  ('119-202738', '126-28473'): () => _toastMenu('Reel supprimé'),
  ('119-203056', '126-28522'): () => _menu('Impossible de supprimer le Reel', 344, const [TexteReel('La suppression a échoué. Votre Reel est toujours visible.', taille: 14), BoutonReel('Réessayer'), BoutonReel('Annuler', plein: false)]),
  ('119-203388', '126-28587'): () => _menu('Signaler ce Reel', 644, [
        const TexteReel('Pourquoi signalez-vous ce Reel ?', secondaire: false, taille: 16, gras: true),
        MenuReel([for (final (i, m) in _motifs.indexed) ActionMenuReel(i == 0 ? BrainetIcons.cercleCoche : BrainetIcons.cercle, m, hauteur: 50)]),
        const BoutonReel('Continuer'),
      ]),
  ('119-203738', '126-28677'): () => _menu('Signaler ce Reel', 584, _precisions(const BoutonReel('Envoyer le signalement'))),
  ('119-204081', '126-28754'): () => _menu('Signaler ce Reel', 584, _precisions(const BoutonReel('Envoi en cours…'))),
  ('119-204424', '126-28831'): () => _menu('Signaler ce Reel', 584, _precisions(const Column(children: [
        TexteReel('Le signalement n’a pas pu être envoyé. Vos précisions sont conservées.'),
        SizedBox(height: 12),
        BoutonReel('Réessayer'),
      ]))),
  ('119-204771', '126-28912'): () => _menu('Signalement envoyé', 414, [
        Center(child: Builder(builder: (ctx) => BrainetIcon(BrainetIcons.cercleCoche, taille: 38, couleur: BrainetColors.of(ctx).texte))),
        const TexteReel('Signalement envoyé', secondaire: false, taille: 20, gras: true, centre: true),
        const TexteReel('Merci. Votre signalement sera examiné.', taille: 14, centre: true),
        const BoutonReel('Terminer'),
      ]),
};

/// Section 36 — États Reels.
final Map<(String, String), Ecran Function()> etats = {
  ('119-205102', '126-28977'): () => _e(const ChargementReel()),
  ('119-205183', '126-29008'): () => _e(LecteurReel(r: _leo(), tampon: true)),
  ('119-205500', '126-29056'): () => _e(const EtatReel(icone: BrainetIcons.clap, titre: 'Aucun Reel pour le moment', texte: 'Suivez des personnes ou explorez de nouveaux contenus pour découvrir des Reels.', principal: 'Explorer les contenus', secondaire: 'Créer un Reel')),
  ('119-205579', '126-29083'): () => _e(const EtatReel(icone: BrainetIcons.cercleCoche, titre: 'Vous êtes à jour', texte: 'Revenez plus tard pour découvrir de nouveaux Reels.', principal: 'Revoir les Reels précédents', secondaire: 'Explorer')),
  ('119-205658', '126-29110'): () => _e(const EtatReel(icone: BrainetIcons.wifiCoupe, titre: 'Impossible de charger les Reels', texte: 'Vérifiez votre connexion puis réessayez.', principal: 'Réessayer', secondaire: 'Retour à l’accueil')),
  ('119-205737', '126-29137'): () => _e(const EtatReel(icone: BrainetIcons.videoBarree, titre: 'Ce Reel n’est plus disponible.', principal: 'Reel suivant')),
  ('119-205813', '126-29162'): () => _e(LecteurReel(r: _leo(), actionsAttenuees: true), bannieres: const [BanniereReel('Vous êtes hors connexion', icone: BrainetIcons.wifiCoupe)]),
  ('119-206131', '126-29211'): () => _e(const EtatReel(icone: BrainetIcons.wifiCoupe, titre: 'Vous êtes hors connexion', texte: 'Connectez-vous pour découvrir les Reels.', principal: 'Réessayer'),
      bannieres: const [BanniereReel('Vous êtes hors connexion', icone: BrainetIcons.wifiCoupe)]),
  ('119-206211', '126-29241'): () => _e(LecteurReel(r: _leo(), actionsAttenuees: true),
      bannieres: const [BanniereReel('Vous êtes hors connexion', icone: BrainetIcons.wifiCoupe), BanniereReel('Cette action nécessite une connexion.')]),
};

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    await (FontLoader('Inter')..addFont(rootBundle.load('assets/fonts/Inter.ttf'))).load();
  });
  setUp(() => SharedPreferences.setMockInitialValues({}));

  // 08B · 107 — Reel enregistré en favori : même lecteur que les Reels (04).
  final favoris08B = <(String, String), Ecran Function()>{('253-54955', '253-77015'): () => _e(LecteurReel(r: _leo()))};
  for (final (page, e) in [
    for (final e in {...lecteur, ...commentaires, ...partage, ...menus, ...etats}.entries) ('04', e),
    for (final e in favoris08B.entries) ('08B', e),
  ]) {
    for (final (id, clair) in [(e.key.$1, false), (e.key.$2, true)]) {
      testWidgets('Figma $page · $id', (tester) async {
        tester.view.physicalSize = const Size(390, 844);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        final session = Session(
          BrainetApi(client: MockClient((r) async => http.Response(jsonEncode([]), 200))),
          tokenStore: JetonsTest(),
        )..loading = false;
        final ecran = e.value();
        final themeApp = brainetTheme(clair ? Brightness.light : Brightness.dark);
        await tester.pumpWidget(RepaintBoundary(
          key: const ValueKey('ecran'),
          child: cadreFil(
            session,
            ReelsScreen(lecteur: ecran.lecteur, son: ecran.son, toast: ecran.toast, bannieres: ecran.bannieres, themeSurcouche: themeApp),
            actif: Destination.reels,
            // Le cadre 08B (Reel en favori) n'a ni barre de navigation ni indicateur d'accueil : bas masqué en noir.
            indicateur: page == '08B' ? 2000 : 824.5,
            dessus: ecran.dialogue == null
                ? (page == '08B' ? const Align(alignment: Alignment.bottomCenter, child: SizedBox(height: 86, width: double.infinity, child: ColoredBox(color: BrainetColors.mediaNoir))) : null)
                : Theme(data: themeApp, child: ecran.dialogue is DialogueReel ? Padding(padding: const EdgeInsets.only(top: 44), child: ecran.dialogue!) : ecran.dialogue!),
          ),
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
        await expectLater(find.byKey(const ValueKey('ecran')), matchesGoldenFile('goldens/$page/$id.png'));
      });
    }
  }
}
