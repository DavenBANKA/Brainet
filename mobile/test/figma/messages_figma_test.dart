// Captures 390 × 844 de la page Figma « 05 — Messages, groupes & communautés ».
import 'dart:convert';
import 'dart:io';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/messages/communautes.dart';
import 'package:brainet_app/features/messages/conversation.dart';
import 'package:brainet_app/features/messages/groupes.dart';
import 'package:brainet_app/features/messages/messages_screen.dart';
import 'package:brainet_app/features/messages/nouveau_message.dart';
import 'package:brainet_app/features/messages/pieces_jointes.dart';
import 'package:brainet_app/features/messages/vocal.dart';
import 'package:brainet_app/ui/icons.dart';
import 'package:brainet_app/ui/social_kit.dart';
import 'package:brainet_app/ui/tokens.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'fil_figma_test.dart' show cadreFil, JetonsTest;

ImageProvider _f(String nom, bool c) => MemoryImage(File('test/figma/fixtures/05/${nom}_${c ? 'clair' : 'sombre'}.png').readAsBytesSync());

const _espaces = [
  EspaceHub(icone: BrainetIcons.bulle, titre: 'Conversations', description: 'Échangez directement avec vos contacts.', derniere: 'Léo : On se retrouve à 18 h ?', nonLus: 3),
  EspaceHub(icone: BrainetIcons.personnes, titre: 'Groupes privés', description: 'Discutez dans des espaces sur invitation.', derniere: 'Atelier photo · 2 nouveaux messages', nonLus: 2),
  EspaceHub(icone: BrainetIcons.boussole, titre: 'Communautés', description: 'Rejoignez des espaces autour de vos centres d’intérêt.', derniere: 'Passion céramique · Nouvelle discussion'),
];
const _espacesCalmes = [
  EspaceHub(icone: BrainetIcons.bulle, titre: 'Conversations', description: 'Échangez directement avec vos contacts.'),
  EspaceHub(icone: BrainetIcons.personnes, titre: 'Groupes privés', description: 'Discutez dans des espaces sur invitation.'),
  EspaceHub(icone: BrainetIcons.boussole, titre: 'Communautés', description: 'Rejoignez des espaces autour de vos centres d’intérêt.'),
];
const _activites = [
  ActiviteHub(icone: BrainetIcons.bulle, type: 'Conversation', titre: 'Léo Dubois', message: 'On se retrouve à 18 h ?', heure: '14:32'),
  ActiviteHub(icone: BrainetIcons.personnes, type: 'Groupe', titre: 'Atelier photo', message: 'Claire : 📷 Photo', heure: '13:48'),
  ActiviteHub(icone: BrainetIcons.boussole, type: 'Communauté', titre: 'Passion céramique', message: 'Inès : Les pièces du week-end', heure: '12:10'),
];

/// Section 37 — Hub Messages.
final Map<(String, String), Widget Function(bool)> hub = {
  ('173-46538', '265-62918'): (_) => const HubMessages(espaces: _espaces, activites: _activites),
  ('173-46915', '265-62649'): (_) => const HubMessages(etat: EtatHub.vide, espaces: _espacesCalmes),
  ('173-47204', '265-62397'): (_) => const HubMessages(etat: EtatHub.chargement, espaces: _espacesCalmes),
  ('173-47392', '265-62257'): (_) => const HubMessages(etat: EtatHub.erreur, espaces: _espacesCalmes),
};

List<ConversationVue> _liste(bool c) => [
      const ConversationVue(id: 'leo', nom: 'Léo Dubois', pseudo: '@leo.vagabond', initiales: 'LD', apercu: 'On se retrouve à 18 h ?', heure: '14:32', nonLus: 2),
      ConversationVue(id: 'claire', nom: 'Claire Martin', pseudo: '@claire.photo', avatar: _f('claire40', c), apercu: '📷 Photo', heure: '13:48', nonLus: 1),
      ConversationVue(id: 'ines', nom: 'Inès Moreau', pseudo: '@ines.cree', avatar: _f('ines40', c), apercu: 'Vous : À tout à l’heure', heure: '12:10', lu: true),
      const ConversationVue(id: 'afi', nom: 'Afi', initiales: 'AF', apercu: '🎤 Message vocal · 0:24', heure: '11:42'),
      const ConversationVue(id: 'koffi', nom: 'Koffi', initiales: 'KO', apercu: '🎥 Vidéo', heure: 'Hier', sourdine: true),
      const ConversationVue(id: 'ama', nom: 'Ama', initiales: 'AM', apercu: '📄 Document', heure: 'Hier'),
      const ConversationVue(id: 'leo2', nom: 'Léo Dubois', initiales: 'LD', apercu: '📍 Localisation', heure: 'Lun.'),
      ConversationVue(id: 'claire2', nom: 'Claire Martin', avatar: _f('claire40', c), apercu: 'Publication partagée', heure: 'Dim.'),
      ConversationVue(id: 'ines2', nom: 'Inès Moreau', avatar: _f('ines40', c), apercu: 'Reel partagé', heure: 'Sam.'),
    ];

List<ConversationVue> _compactes(bool c) => [
      const ConversationVue(id: 'leo', nom: 'Léo Dubois', initiales: 'LD', apercu: 'Vous : À tout à l’heure', statut: 'Lu', heure: '14:32'),
      ConversationVue(id: 'claire', nom: 'Claire Martin', avatar: _f('claire44', c), apercu: '📷 Photo', heure: '14:32', nonLus: 3),
      ConversationVue(id: 'ines', nom: 'Inès Moreau', avatar: _f('ines44', c), apercu: '🎥 Vidéo', heure: 'Hier'),
      const ConversationVue(id: 'afi', nom: 'Afi', initiales: 'AF', apercu: '🎤 Message vocal · 0:24', heure: 'Hier', sourdine: true),
      const ConversationVue(id: 'koffi', nom: 'Koffi', initiales: 'KO', apercu: '📄 Document', heure: 'Hier'),
      const ConversationVue(id: 'ama', nom: 'Ama', initiales: 'AM', apercu: '📍 Localisation', heure: 'Hier'),
      const ConversationVue(id: 'marion', nom: 'Marion Petit', initiales: 'MP', apercu: 'Publication partagée', heure: 'Hier'),
      const ConversationVue(id: 'leo2', nom: 'Léo Dubois', initiales: 'LD', apercu: 'Reel partagé', heure: 'Hier'),
    ];

/// Section 38 — Conversations.
final Map<(String, String), Widget Function(bool)> conversations = {
  ('173-46664', '265-62732'): (c) => ConversationsScreen(conversations: _liste(c)),
  ('173-47013', '265-62491'): (c) => ConversationsScreen(
        recherche: 'Léo',
        rechercheActive: true,
        conversations: [
          const ConversationVue(id: 'leo', nom: 'Léo Dubois', pseudo: '@leo.vagabond', initiales: 'LD', apercu: 'On se retrouve à 18 h ?', heure: '14:32', nonLus: 2),
          const ConversationVue(id: 'leo2', nom: 'Léo Dubois', initiales: 'LD', apercu: '📍 Localisation', heure: 'Lun.'),
        ],
        clavier: Image(image: _f('clavier', c), width: 390, height: 268),
      ),
  ('173-47314', '265-62340'): (_) => const ConversationsScreen(etat: EtatConversations.vide),
  ('173-47490', '265-62200'): (_) => const ConversationsScreen(etat: EtatConversations.erreur),
  ('206-39721', '265-62132'): (c) => ConversationsScreen(style: StyleConversations.compact, recherche: 'Claire', conversations: _compactes(c).take(2).toList()),
  ('206-39811', '265-62077'): (_) => const ConversationsScreen(style: StyleConversations.compact, recherche: 'Marina', etat: EtatConversations.aucunResultat),
  ('206-39887', '265-62001'): (_) => const ConversationsScreen(style: StyleConversations.compact, etat: EtatConversations.chargement),
  ('206-39985', '265-61887'): (c) => ConversationsScreen(style: StyleConversations.compact, conversations: _compactes(c), actionsPour: _compactes(c).first),
};

List<PersonneVue> _recents(bool c) => [
      const PersonneVue(id: 'leo', nom: 'Léo Dubois', pseudo: '@leo.vagabond', initiales: 'LD'),
      PersonneVue(id: 'claire', nom: 'Claire Martin', pseudo: '@claire.photo', avatar: _f('claire40', c)),
      PersonneVue(id: 'ines', nom: 'Inès Moreau', pseudo: '@ines.cree', avatar: _f('ines40', c)),
    ];
const _afi = PersonneVue(id: 'afi', nom: 'Afi', pseudo: '@afi.cree', initiales: 'AF', mention: 'Vous suit');
const _suivis = [
  _afi,
  PersonneVue(id: 'koffi', nom: 'Koffi', pseudo: '@koffi.photo', initiales: 'KO'),
  PersonneVue(id: 'ama', nom: 'Ama', pseudo: '@ama.cree', initiales: 'AM'),
  PersonneVue(id: 'marion', nom: 'Marion Petit', pseudo: '@marion.atelier', initiales: 'MP'),
];

/// Section 39 — Nouveau message.
final Map<(String, String), Widget Function(bool)> nouveau = {
  ('206-40095', '265-61769'): (c) => NouveauMessage(recents: _recents(c), suivis: _suivis),
  ('206-40249', '265-61643'): (c) => NouveauMessage(recents: _recents(c), suivis: _suivis, choisi: 'leo'),
  ('206-40410', '265-61537'): (c) => NouveauMessage(
        etat: EtatNouveau.recherche,
        recherche: 'Afi',
        resultats: const [PersonneVue(id: 'afi', nom: 'Afi', pseudo: '@afi.cree', initiales: 'AF')],
        clavier: Image(image: _f('clavier276', c), width: 390, height: 276),
      ),
  ('206-40525', '265-61506'): (_) => const NouveauMessage(etat: EtatNouveau.aucunResultat, recherche: 'Marina'),
  ('224-41602', '265-61475'): (_) => const NouveauMessage(etat: EtatNouveau.indisponible),
  ('224-41633', '265-61423'): (_) => const NouveauMessage(etat: EtatNouveau.chargement),
  ('224-41686', '265-61392'): (_) => const NouveauMessage(etat: EtatNouveau.erreur),
};

const _hier = MessageVue.date('Hier');
const _detour = MessageVue.texte('J’ai trouvé un beau détour près de la Ribeira. Tu viens demain ?', heure: '18:42');
const _plaisir = MessageVue.texte('Avec plaisir ! On se retrouve sur les quais 😊', heure: '18:45 · Lu', moi: true, droite: false);
const _auj = MessageVue.date('Aujourd’hui');
const _17h = MessageVue.texte('On se retrouve à 17 h ? La lumière sera parfaite.', heure: '14:30');
MessageVue _oui([String etat = 'Distribué']) => MessageVue.texte('Oui, à tout à l’heure !', heure: '14:32 · $etat', moi: true);
List<MessageVue> _echange(bool c, [String etat = 'Distribué']) =>
    [_hier, _detour, _plaisir, _auj, _17h, MessageVue.photo(_f('chemin', c), texte: 'Le chemin de ce matin.', heure: '14:31'), _oui(etat)];
final _court = [_hier, _detour, _plaisir, _auj, _17h, _oui()];

ConversationScreen _leo(List<MessageVue> m, {EtatConversation etat = EtatConversation.echanges, Composeur composeur = Composeur.normal, String saisie = '', bool echec = false, bool anciens = false, Widget? clavier, SurcoucheConversation surcouche = SurcoucheConversation.aucune}) =>
    ConversationScreen(
      nom: 'Léo Dubois',
      prenom: 'Léo',
      sousTitre: '@leo.vagabond · Actif récemment',
      messages: m,
      etat: etat,
      composeur: composeur,
      saisie: saisie,
      reponseA: ('Léo Dubois', 'On se retrouve sur les quais ?'),
      echec: echec,
      chargementAnciens: anciens,
      clavier: clavier,
      surcouche: surcouche,
    );

/// Section 40 — Conversation privée.
final Map<(String, String), Widget Function(bool)> conversation = {
  ('224-41718', '265-61241'): (c) => _leo(_echange(c)),
  ('224-41861', '265-61108'): (c) => _leo(_court, composeur: Composeur.saisie, saisie: 'À tout à l’heure !', clavier: Image(image: _f('clavierRetour', c), width: 390, height: 276)),
  ('224-41989', '265-60957'): (c) => _leo(_echange(c, 'Envoi en cours…')),
  ('224-42132', '265-60800'): (c) => _leo(_echange(c, 'Échec'), echec: true),
  ('224-42281', '265-60731'): (_) => _leo(_court, composeur: Composeur.reponse),
  ('224-42467', '265-60678'): (_) => _leo(const [], etat: EtatConversation.vide),
  ('224-42514', '265-60538'): (c) => _leo(_echange(c), composeur: Composeur.bloque),
  ('224-42649', '265-60499'): (_) => _leo(const [], etat: EtatConversation.inaccessible, composeur: Composeur.aucun),
  ('224-42685', '265-60347'): (c) => _leo(_echange(c), anciens: true),
  ('224-42829', '265-60174'): (c) => _leo(_echange(c), surcouche: SurcoucheConversation.menu),
  ('224-42990', '265-60113'): (_) => _leo([_auj, _oui()], surcouche: SurcoucheConversation.annulerEnvoi),
};

/// Section 41 — Pièces jointes.
final Map<(String, String), Widget Function(bool)> pieces = {
  ('224-43046', '265-60042'): (_) => _leo(_court, surcouche: SurcoucheConversation.piecesJointes),
  ('224-43112', '265-59995'): (c) => EcranPieceJointe(titre: 'Envoyer une photo', enfants: [
        PhotoArrondie(_f('photo240', c), hauteur: 240),
        const Column(children: [
          LigneAction('Retirer la photo', BrainetIcons.fermer),
          SizedBox(height: 16),
          LigneAction('Appareil photo', BrainetIcons.appareilPhoto),
          SizedBox(height: 16),
          LigneAction('Galerie', BrainetIcons.images),
        ]),
      ], pied: const PiedEnvoi(action: 'Envoyer', legende: 'La lumière de ce matin.')),
  ('224-43321', '265-59954'): (c) => EcranPieceJointe(titre: 'Photos sélectionnées', enfants: [
        const InfoTexte('3 photos sélectionnées', semi: true),
        PhotoArrondie(_f('photoSel193', c), hauteur: 193),
        PairePhotos(_f('photoSelA', c), _f('photoSelB', c)),
        const LigneAction('Retirer de la sélection', BrainetIcons.fermer),
      ], pied: const PiedEnvoi(action: 'Envoyer 3 photos')),
  ('224-43361', '265-59911'): (c) => EcranPieceJointe(titre: 'Envoyer une vidéo', enfants: [
        PhotoArrondie(_f('atelier268', c), hauteur: 268),
        const LigneAction('À l’atelier', BrainetIcons.lecture, info: 'Vidéo · 0:18 · 8,6 Mo'),
        const LigneAction('Retirer la vidéo', BrainetIcons.fermer),
      ], pied: const PiedEnvoi(action: 'Envoyer')),
  ('224-43402', '265-59868'): (_) => const EcranPieceJointe(titre: 'Envoyer un document', enfants: [
        const ApercuDocument(nom: 'Balade-Porto.pdf', details: 'PDF · 12 pages · 2,4 Mo'),
        InfoTexte('Vérifiez le document avant de l’envoyer à Léo.'),
        LigneAction('Retirer le document', BrainetIcons.fermer),
      ], pied: PiedEnvoi(action: 'Envoyer')),
  ('224-43443', '265-59822'): (c) => EcranPieceJointe(titre: 'Partager une position', enfants: [
        ApercuPosition(carte: _f('carte330', c), lieu: 'Cais da Ribeira, Porto'),
        const EncadreInfo('Seule votre position actuelle sera partagée, pas vos déplacements.'),
      ], pied: const PiedEnvoi(action: 'Envoyer ma position actuelle')),
  ('224-43489', '265-59771'): (_) => const EcranPieceJointe(titre: 'Pièces jointes', enfants: [ChargementPersonnes(marge: 0)]),
  ('224-43540', '265-59737'): (c) => EcranPieceJointe(titre: 'Préparer une vidéo', enfants: [
        PhotoArrondie(_f('atelier268', c), hauteur: 268),
        const Progression(libelle: 'Préparation de la vidéo…', valeur: 0.34, pourcentage: 38),
        const InfoTexte('La qualité est ajustée avant l’envoi.'),
      ], pied: const BoutonContour('Annuler')),
  ('224-43574', '265-59699'): (_) => const EcranPieceJointe(titre: 'Téléversement', enfants: [
        const ApercuDocument(nom: 'Balade-Porto.pdf', details: 'PDF · 12 pages · 2,4 Mo'),
        Progression(libelle: 'Envoi à Léo Dubois…', valeur: 0.553, pourcentage: 62),
      ], pied: BoutonContour('Annuler')),
  ('224-43611', '265-59647'): (_) => _leo(_court, surcouche: SurcoucheConversation.annulerFichier),
  ('224-43705', '265-59610'): (_) => const EcranPieceJointe(titre: 'Envoi de fichier', enfants: [
        const ApercuDocument(nom: 'Balade-Porto.pdf', details: 'PDF · 12 pages · 2,4 Mo'),
        EncadreInfo('Le fichier n’a pas pu être envoyé. Vous pouvez réessayer.', erreur: true),
      ], pied: BoutonInverse('Réessayer')),
  ('224-43741', '265-59574'): (_) => const EcranPieceJointe(titre: 'Document refusé', enfants: [
        const ApercuDocument(nom: 'Balade-Porto.pdf', details: 'PDF · 12 pages · 2,4 Mo'),
        EncadreInfo('Ce fichier dépasse la taille autorisée ou son format n’est pas accepté.', erreur: true),
        BoutonContour('Choisir un autre document'),
      ]),
  ('224-43776', '265-59542'): (_) => const EcranPieceJointe(titre: 'Localisation', enfants: [
        EncadreInfo('Autorisez l’accès à votre position dans les paramètres du téléphone pour la partager.'),
        InfoTexte('Votre localisation n’a pas été envoyée.'),
      ], pied: BoutonInverse('Ouvrir les paramètres')),
  ('224-43808', '265-59509'): (c) => EcranPieceJointe(titre: 'Photos', enfants: [
        const InfoTexte('Choisir une photo'),
        PairePhotos(_f('galerie1', c), _f('galerie2', c)),
        PairePhotos(_f('galerie3', c), _f('galerie4', c)),
        const BoutonContour('Annuler'),
      ]),
};

ConversationScreen _vocal({Widget? pied, Widget? bandeau, Widget? dialogue, List<MessageVue>? m}) =>
    ConversationScreen(nom: 'Léo Dubois', prenom: 'Léo', sousTitre: '@leo.vagabond · Actif récemment', messages: m ?? _court, pied: pied, bandeau: bandeau, dialogue: dialogue);
const _envoyerSupprimer = [BoutonInverse('Envoyer'), BoutonDanger('Supprimer')];

/// Section 42 — Vocal.
final Map<(String, String), Widget Function(bool)> vocal = {
  ('224-43841', '265-59427'): (_) => _vocal(pied: PanneauVocal(titre: 'Enregistrement', commande: BrainetIcons.pause, duree: '0:12', enfants: [Builder(builder: (ctx) => Text('Maintenez le micro pour enregistrer.', style: BrainetText.apercu12.copyWith(color: BrainetColors.of(ctx).texteSecondaire)))])),
  ('224-43922', '265-59336'): (_) => _vocal(pied: const PanneauVocal(titre: 'Enregistrement verrouillé', commande: BrainetIcons.pause, enfants: [
        Row(children: [
          BoutonIcone(BrainetIcons.pause, libelle: 'Pause'),
          SizedBox(width: 8),
          BoutonIcone(BrainetIcons.carre, libelle: 'Arrêter'),
          SizedBox(width: 8),
          BoutonIcone(BrainetIcons.poubelle, libelle: 'Supprimer'),
        ]),
      ])),
  ('224-44009', '265-59253'): (_) => _vocal(pied: const PanneauVocal(titre: 'Enregistrement en pause', commande: BrainetIcons.micro, enfants: [BoutonContour('Reprendre')])),
  ('224-44091', '265-59168'): (_) => _vocal(pied: const PanneauVocal(titre: 'Aperçu du message vocal', commande: BrainetIcons.lecture, enfants: _envoyerSupprimer)),
  ('224-44226', '265-59114'): (_) => _vocal(pied: const PanneauVocal(titre: 'Envoi du message vocal', enfants: [Progression(libelle: 'Envoi en cours…', valeur: 198 / 334, pourcentage: 62), BoutonContour('Annuler')])),
  ('224-44280', '265-59013'): (_) => _vocal(m: [..._court, const MessageVue.vocal(heure: '14:32 · Distribué')]),
  ('224-44377', '265-58924'): (_) => _vocal(
        bandeau: const EncadreInfo('Le message vocal n’a pas pu être envoyé. Votre enregistrement est conservé.', erreur: true),
        pied: const PanneauVocal(titre: 'Vocal non envoyé', commande: BrainetIcons.lecture, enfants: [BoutonInverse('Réessayer'), BoutonDanger('Supprimer')]),
      ),
  ('224-44465', '265-58873'): (_) => _vocal(pied: const Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EncadreInfo('L’accès au microphone est désactivé. Autorisez-le dans les paramètres du téléphone.'),
        SizedBox(height: 8),
        BoutonInverse('Ouvrir les paramètres'),
      ])),
  ('224-44516', '265-58822'): (_) => _vocal(pied: const Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EncadreInfo('Aucun son n’a été détecté. Vérifiez votre microphone et recommencez.'),
        SizedBox(height: 8),
        BoutonInverse('Recommencer'),
      ])),
  ('224-44567', '265-58733'): (_) => _vocal(bandeau: const EncadreInfo('La durée maximale de cet enregistrement est atteinte. Écoutez-le avant de l’envoyer.'), pied: const PanneauVocal(titre: 'Enregistrement terminé', commande: BrainetIcons.lecture, enfants: _envoyerSupprimer)),
  ('224-44655', '265-58644'): (_) => _vocal(bandeau: const EncadreInfo('Un appel entrant a interrompu l’enregistrement. Votre aperçu est conservé.'), pied: const PanneauVocal(titre: 'Enregistrement interrompu', commande: BrainetIcons.lecture, enfants: _envoyerSupprimer)),
  ('224-44743', '265-58575'): (_) => _vocal(dialogue: const DialogueBas(titre: 'Enregistrement supprimé', texte: 'Votre message vocal n’a pas été envoyé.', principal: 'Fermer')),
};

MessageVue _vocalRecu(String vitesse, String ecoute) => MessageVue.vocal(heure: '14:34', moi: false, auteur: 'Léo Dubois', vitesse: vitesse, ecoute: ecoute);

/// Section 43 — Médias reçus.
final Map<(String, String), Widget Function(bool)> medias = {
  ('224-44863', '265-58540'): (c) => EcranPieceJointe(titre: 'Léo Dubois', sousTitre: '4 octobre · 14:31', immersif: true, enfants: [Visionneuse(image: _f('immersive', c))], pied: const CommandesMedia()),
  ('224-44896', '265-58497'): (c) => EcranPieceJointe(titre: 'Léo Dubois', sousTitre: '4 octobre · 14:31', immersif: true, enfants: [Visionneuse(image: _f('video268', c), hauteur: 530, hauteurMedia: 268, arrondi: 8)], pied: const CommandesVideo(temps: '0:08 / 0:18', valeur: 141 / 366, pourcentage: 44)),
  ('224-44936', '265-58459'): (_) => const EcranPieceJointe(titre: 'Document', sousTitre: '4 octobre · 14:31', enfants: [
        ApercuDocument(nom: 'Balade-Porto.pdf', details: 'PDF · 12 pages · 2,4 Mo'),
        InfoTexte('Reçu de Léo Dubois · Aujourd’hui à 14:34'),
        InfoTexte('Le parcours et les adresses de notre prochaine balade.', fort: true),
      ], pied: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [BoutonInverse('Ouvrir'), SizedBox(height: 8), BoutonContour('Télécharger')])),
  ('224-44973', '265-58357'): (_) => _vocal(m: [..._court, _vocalRecu('1×', 'Non écouté')]),
  ('224-45071', '265-58318'): (c) => EcranPieceJointe(titre: 'Localisation', sousTitre: '4 octobre · 14:31', enfants: [ApercuPosition(carte: _f('carte330', c), lieu: 'Cais da Ribeira, Porto')], pied: const BoutonInverse('Ouvrir dans Plans')),
  ('224-45110', '265-58266'): (_) => const EcranPieceJointe(titre: 'Léo Dubois', sousTitre: '4 octobre · 14:31', enfants: [ChargementPersonnes(marge: 0)]),
  ('224-45162', '265-58227'): (_) => const EcranPieceJointe(titre: 'Léo Dubois', sousTitre: '4 octobre · 14:31', enfants: [
        ApercuDocument(nom: 'Balade-Porto.pdf', details: 'PDF · 12 pages · 2,4 Mo'),
        Progression(libelle: 'Téléchargement du document…', valeur: 198 / 358, pourcentage: 62),
      ], pied: BoutonContour('Annuler')),
  ('224-45200', '265-58196'): (_) => const EcranPieceJointe(titre: 'Léo Dubois', sousTitre: '4 octobre · 14:31', enfants: [
        VideCompact(icone: BrainetIcons.fichierBarre, titre: 'Fichier indisponible', texte: 'Ce fichier n’est plus accessible.'),
      ]),
  ('224-45761', '265-58158'): (_) => const EcranPieceJointe(titre: 'Léo Dubois', sousTitre: '4 octobre · 14:31', enfants: [
        ApercuDocument(nom: 'Balade-Porto.pdf', details: 'PDF · 12 pages · 2,4 Mo'),
        EncadreInfo('Le fichier n’a pas pu être ouvert. Réessayez.', erreur: true),
      ], pied: BoutonInverse('Réessayer')),
  ('224-45798', '265-58123'): (c) => EcranPieceJointe(titre: 'Léo Dubois', sousTitre: '4 octobre · 14:31', immersif: true, enfants: [Visionneuse(image: _f('zoom', c), plein: true)], pied: const CommandesMedia()),
  ('224-45831', '265-58085'): (_) => const EcranPieceJointe(titre: 'Document', sousTitre: '4 octobre · 14:31', enfants: [
        ApercuDocument(nom: 'Carnet de Porto.pages', details: 'PAGES · 3,2 Mo'),
        EncadreInfo('L’aperçu de ce format n’est pas disponible. Vous pouvez télécharger le document.'),
      ], pied: BoutonInverse('Télécharger')),
  ('224-45868', '265-57983'): (_) => _vocal(m: [..._court, _vocalRecu('1,5×', 'Non écouté')]),
  ('224-45966', '265-57881'): (_) => _vocal(m: [..._court, _vocalRecu('2×', 'Écouté')]),
  ('224-46064', '265-57841'): (c) => EcranPieceJointe(titre: 'Localisation', sousTitre: '4 octobre · 14:31', enfants: [
        ApercuPosition(carte: _f('carte330', c), lieu: 'Partage terminé', mention: 'Cette position en direct n’est plus disponible.'),
        const EncadreInfo('Le partage de position en direct est terminé.'),
      ]),
};

const _leoMembre = SelecteurPersonne(
  PersonneVue(id: 'leo', nom: 'Léo Dubois', pseudo: '@leo.vagabond', initiales: 'LD', mention: 'Conversation privée'),
  fin: BoutonIcone(BrainetIcons.options, libelle: 'Options du membre'),
);

List<Widget> _menuConv({bool muet = false, bool bloque = false}) => [
      _leoMembre,
      const LigneAction('Voir le profil', BrainetIcons.profil),
      const LigneAction('Rechercher dans la conversation', BrainetIcons.recherche),
      muet ? const LigneAction('Réactiver les notifications', BrainetIcons.cloche) : const LigneAction('Mettre en sourdine', BrainetIcons.clocheBarree),
      const LigneAction('Médias, liens et documents', BrainetIcons.images),
      bloque ? const LigneAction('Débloquer @leo.vagabond', BrainetIcons.bouclierBarre) : const LigneAction('Bloquer @leo.vagabond', BrainetIcons.bouclierBarre, danger: true),
      const LigneAction('Supprimer la conversation', BrainetIcons.poubelle, danger: true),
    ];

EcranPieceJointe _conv(List<Widget> enfants, {Widget? dialogue}) => EcranPieceJointe(titre: 'Conversation', fermer: false, enfants: enfants, dialogue: dialogue);

/// Section 44 — Menu conversation.
final Map<(String, String), Widget Function(bool)> menuConv = {
  ('224-46104', '265-57776'): (_) => _conv(_menuConv()),
  ('224-46168', '265-57711'): (_) => _conv(_menuConv(muet: true)),
  ('224-46328', '265-57646'): (_) => _conv(_menuConv(bloque: true)),
  ('224-46392', '265-57572'): (_) => _conv(_menuConv(), dialogue: const DialogueBas(titre: 'Bloquer @leo.vagabond ?', texte: 'Cette personne ne pourra plus vous contacter directement.', principal: 'Bloquer', danger: true)),
  ('224-46465', '265-57498'): (_) => _conv(_menuConv(bloque: true), dialogue: const DialogueBas(titre: 'Débloquer @leo.vagabond ?', texte: 'Cette personne pourra de nouveau vous envoyer des messages selon vos paramètres.', principal: 'Débloquer')),
  ('224-46538', '265-57424'): (_) => _conv(_menuConv(), dialogue: const DialogueBas(titre: 'Supprimer cette conversation ?', texte: 'Elle sera supprimée de votre liste. Cette action ne supprime pas nécessairement les messages chez l’autre personne.', principal: 'Supprimer', danger: true)),
  ('224-46611', '265-57383'): (_) => _conv(const [_leoMembre, Progression(libelle: 'Suppression de la conversation…', valeur: 198 / 358, pourcentage: 62), InfoTexte('Veuillez patienter.')]),
  ('224-46657', '265-57342'): (_) => _conv(const [_leoMembre, EncadreInfo('La conversation a été supprimée de votre liste.'), BoutonInverse('Retour aux conversations')]),
  ('224-46703', '265-57301'): (_) => _conv(const [_leoMembre, EncadreInfo('La conversation n’a pas pu être supprimée. Elle reste dans votre liste.', erreur: true), BoutonInverse('Réessayer')]),
};

List<GroupeVue> _groupes(bool c) => [
      GroupeVue(nom: 'Amis de Porto', apercu: 'Claire : J’ai trouvé un joli café.', membres: '8 membres', heure: '14:32', image: _f('groupe1', c), nonLus: 4),
      GroupeVue(nom: 'Carnets partagés', apercu: 'Inès : Mon dernier croquis 🌿', membres: '5 membres', heure: '12:18', image: _f('groupe2', c)),
      GroupeVue(nom: 'Balades du dimanche', apercu: 'Vous : On se retrouve au pont ?', membres: '6 membres', heure: 'Hier', image: _f('groupe3', c), sourdine: true),
      GroupeVue(nom: 'Atelier céramique', apercu: 'Marion : Merci pour cet après-midi !', membres: '4 membres', heure: 'Ven.', image: _f('groupe4', c)),
    ];

/// Section 45 — Groupes privés.
final Map<(String, String), Widget Function(bool)> groupes = {
  ('224-46749', '265-57215'): (c) => GroupesScreen(groupes: _groupes(c)),
  ('224-46955', '265-57109'): (c) => GroupesScreen(groupes: _groupes(c).take(1).toList(), recherche: 'Porto', rechercheActive: true, clavier: Image(image: _f('clavierGroupe', c), width: 390, height: 276)),
  ('224-47064', '265-57054'): (_) => const GroupesScreen(etat: EtatGroupes.aucunResultat, recherche: 'Marina'),
  ('224-47140', '265-56997'): (_) => const GroupesScreen(etat: EtatGroupes.vide),
  ('224-47218', '265-56921'): (_) => const GroupesScreen(etat: EtatGroupes.chargement),
  ('224-47316', '265-56866'): (_) => const GroupesScreen(etat: EtatGroupes.erreur),
};

const _afiP = PersonneVue(id: 'afi', nom: 'Afi', pseudo: '@afi.cree', initiales: 'AF');
const _koffiP = PersonneVue(id: 'koffi', nom: 'Koffi', pseudo: '@koffi.photo', initiales: 'KO');
const _amaP = PersonneVue(id: 'ama', nom: 'Ama', pseudo: '@ama.cree', initiales: 'AM');
const _trio = [_afiP, _koffiP, _amaP];
const _champPersonne = ChampLibelle(libelle: 'Rechercher une personne', texte: 'Nom ou pseudo');
const _selection = [PucesPersonnes(_trio), InfoTexte('3 personnes sélectionnées · 4 membres avec vous')];
List<Widget> _suivisChoisis(bool choisis) => [
      const TitreBloc('Comptes suivis'),
      Column(children: [
        for (final (i, p) in _trio.indexed) ...[if (i > 0) const SizedBox(height: 16), SelecteurPersonne(p, choisi: choisis)],
      ]),
    ];
EcranPieceJointe _membres(List<Widget> e, {bool actif = true, String action = 'Créer le groupe'}) => EcranPieceJointe(
      titre: 'Ajouter des membres',
      sousTitre: 'Créateurs du week-end',
      fermer: false,
      enfants: e,
      pied: BoutonInverse(action, actif: actif),
    );

/// Section 46 — Créer un groupe.
final Map<(String, String), Widget Function(bool)> creerGroupe = {
  ('224-47393', '265-56825'): (c) => EcranPieceJointe(titre: 'Créer un groupe', sousTitre: 'Créateurs du week-end', fermer: false, enfants: [
        PhotoArrondie(_f('groupe156', c), hauteur: 156),
        const LigneAction('Modifier l’image', BrainetIcons.appareilPhoto, info: 'Facultatif'),
        const ChampLibelle(libelle: 'Nom du groupe', texte: 'Créateurs du week-end'),
        const ChampLibelle(libelle: 'Description (facultatif)', texte: 'Des idées et des ateliers pour nos week-ends.', lignes: 2),
        const InfoTexte('Vous serez responsable du groupe.'),
      ], pied: const BoutonInverse('Suivant')),
  ('224-47434', '265-56739'): (_) => _membres([_champPersonne, ..._selection, ..._suivisChoisis(true)]),
  ('224-47533', '265-56669'): (_) => _membres([_champPersonne, ..._suivisChoisis(false), const InfoTexte('Sélectionnez au moins une personne pour créer votre groupe.')], actif: false),
  ('224-47652', '265-56579'): (_) => _membres([
        const EncadreInfo('Vous avez atteint la limite de membres pour ce groupe. Retirez une personne pour continuer.'),
        _champPersonne, ..._selection, ..._suivisChoisis(true),
      ], actif: false),
  ('224-47755', '265-56530'): (_) => _membres([
        const ChampLibelle(libelle: 'Rechercher une personne', texte: 'Marina'), ..._selection,
        const VideCompact(icone: BrainetIcons.recherche, titre: 'Aucun résultat', texte: 'Essayez un autre nom ou pseudo.'),
      ], actif: false),
  ('224-47804', '265-56439'): (_) => _membres([
        const Progression(libelle: 'Création du groupe…', valeur: 198 / 358, pourcentage: 62),
        _champPersonne, ..._selection, ..._suivisChoisis(true),
      ], action: 'Chargement…'),
  ('224-47909', '265-56347'): (c) => EcranPieceJointe(titre: 'Groupe créé', sousTitre: 'Créateurs du week-end', fermer: false, enfants: [
        PhotoArrondie(_f('groupe156', c), hauteur: 156),
        const TitreBloc('Créateurs du week-end'),
        const InfoTexte('4 membres · Groupe privé'),
        const EncadreInfo('Votre groupe a été créé. Afi, Koffi et Ama en font partie.'),
        const Column(children: [
          SelecteurPersonne(PersonneVue(id: 'cm', nom: 'Camille Martin', pseudo: '@camille.martin', initiales: 'CM'), fin: RoleMembre('Responsable')),
          SizedBox(height: 16),
          SelecteurPersonne(_afiP, fin: RoleMembre('Membre')),
          SizedBox(height: 16),
          SelecteurPersonne(_koffiP, fin: RoleMembre('Membre')),
          SizedBox(height: 16),
          SelecteurPersonne(_amaP, fin: RoleMembre('Membre')),
        ]),
      ], pied: const BoutonInverse('Ouvrir le groupe')),
  ('224-48018', '265-56257'): (_) => _membres([
        const EncadreInfo('Le groupe n’a pas pu être créé. Vos informations et votre sélection sont conservées.', erreur: true),
        _champPersonne, ..._selection, ..._suivisChoisis(true),
      ]),
};

List<MessageVue> _filGroupe(bool c) => [
      const MessageVue.date('Vendredi 2 octobre'),
      const MessageVue.date('Afi a rejoint le groupe.'),
      const MessageVue.date('Koffi a modifié le nom du groupe.'),
      const MessageVue.date('Ama a quitté le groupe.'),
      const MessageVue.date('Samedi 3 octobre'),
      const MessageVue.date('Ama a rejoint le groupe.'),
      const MessageVue.date('Aujourd’hui'),
      const MessageVue.date('Nouveaux messages'),
      MessageVue.serie([
        const MessageVue.texte('J’ai trouvé un joli café près des quais. On s’y retrouve ?', heure: '14:28', auteur: 'Claire Martin'),
        MessageVue.photo(_f('vue128', c), texte: 'La vue est magnifique !', heure: '14:29', hauteur: 128),
      ], avatar: _f('claire28', c), reactions: '♡ 3'),
      const MessageVue.serie([MessageVue.texte('Bonne idée ! Je termine à l’atelier et j’arrive.', heure: '14:30', auteur: 'Afi')], initiales: 'AF'),
      const MessageVue.texte('À tout à l’heure !', heure: '14:32 · Lu par 5', moi: true, contexte: 'En réponse à Claire · On s’y retrouve ?'),
    ];

ConversationScreen _amis(bool c, {EtatConversation etat = EtatConversation.echanges, Composeur composeur = Composeur.normal, String saisie = '', bool echec = false, Widget? clavier, bool sousTitre = true}) => ConversationScreen(
      nom: 'Amis de Porto',
      sousTitre: sousTitre ? '8 membres · Groupe privé' : null,
      groupe: true,
      messages: _filGroupe(c),
      etat: etat,
      composeur: composeur,
      saisie: saisie,
      echec: echec,
      clavier: clavier,
      reponseA: ('Léo Dubois', 'On se retrouve sur les quais ?'),
      consigne: 'Seuls les administrateurs peuvent envoyer des messages.',
      vide: (BrainetIcons.personnes, 'Bienvenue dans Amis de Porto', 'Partagez votre premier message avec les membres du groupe.'),
      inaccessible: ('Groupe inaccessible', 'Ce groupe a été supprimé ou vous n’y avez plus accès.', 'Retour aux groupes'),
    );

/// Section 47 — Fil du groupe.
final Map<(String, String), Widget Function(bool)> filGroupe = {
  ('224-48121', '265-56181'): (c) => _amis(c),
  ('224-48194', '265-56038'): (c) => _amis(c, composeur: Composeur.saisie, saisie: 'Je vous rejoins !', clavier: Image(image: _f('clavierRetour', c), width: 390, height: 276)),
  ('224-48334', '265-55959'): (c) => _amis(c, composeur: Composeur.reponse),
  ('224-48488', '265-55912'): (c) => _amis(c, etat: EtatConversation.vide),
  ('224-48531', '265-55830'): (c) => _amis(c, echec: true),
  ('224-48610', '265-55764'): (c) => _amis(c, composeur: Composeur.consigne),
  ('224-48676', '265-55732'): (c) => _amis(c, etat: EtatConversation.inaccessible, composeur: Composeur.aucun, sousTitre: false),
};

List<Widget> _membresGroupe(bool c, {String? filtre}) {
  final tous = [
    (const PersonneVue(id: 'cm', nom: 'Camille Martin', pseudo: '@camille.martin', initiales: 'CM'), 'Responsable'),
    (const PersonneVue(id: 'leo', nom: 'Léo Dubois', pseudo: '@leo.vagabond', initiales: 'LD'), 'Membre'),
    (PersonneVue(id: 'claire', nom: 'Claire Martin', pseudo: '@claire.photo', avatar: _f('claire40', c)), 'Administrateur'),
    (PersonneVue(id: 'ines', nom: 'Inès Moreau', pseudo: '@ines.cree', avatar: _f('ines40', c)), 'Membre'),
    (_afiP, 'Membre'),
    (_koffiP, 'Membre'),
    (_amaP, 'Membre'),
    (const PersonneVue(id: 'marion', nom: 'Marion Petit', pseudo: '@marion.atelier', initiales: 'MP'), 'Membre'),
  ].where((e) => filtre == null || e.$1.nom == filtre);
  return [for (final (p, r) in tous) SelecteurPersonne(p, fin: RoleMembre(r))];
}

List<Widget> _infosGroupe(bool c, {bool responsable = true, String? recherche, bool aucun = false}) => [
      PhotoArrondie(_f('amis156', c), hauteur: 156),
      const TitreBloc('Amis de Porto'),
      const InfoTexte('8 membres · Groupe privé'),
      const InfoTexte('Nos balades, nos bonnes adresses et les petits moments de Porto.', fort: true),
      const LigneAction('Responsable et administrateurs', BrainetIcons.bouclierSimple, info: 'Camille Martin · Claire Martin'),
      const LigneAction('Médias, liens et documents', BrainetIcons.images),
      const LigneAction('Notifications', BrainetIcons.cloche, info: 'Activées'),
      const LigneAction('Rechercher dans le groupe', BrainetIcons.recherche),
      if (responsable) ...const [
        LigneAction('Ajouter des membres', BrainetIcons.ajouterPersonne),
        LigneAction('Inviter par e-mail', BrainetIcons.courrier),
        LigneAction('Paramètres du groupe', BrainetIcons.reglages),
      ],
      const TitreBloc('Membres · 8'),
      ChampMessages(texte: recherche ?? 'Nom ou pseudo', actif: recherche == 'Afi'),
      if (aucun) const VideCompact(icone: BrainetIcons.recherche, titre: 'Aucun membre correspondant', texte: 'Essayez un autre nom ou pseudo.')
      else ..._membresGroupe(c, filtre: recherche),
    ];

EcranPieceJointe _infos(List<Widget> e, {bool responsable = true, double defilement = 0}) => EcranPieceJointe(
      titre: 'Informations du groupe',
      fermer: false,
      commande: responsable ? const BoutonIcone(BrainetIcons.crayonSimple, libelle: 'Modifier le groupe') : null,
      defilement: defilement,
      enfants: e,
      pied: const BoutonDanger('Quitter le groupe'),
    );

/// Section 48 — Informations du groupe.
final Map<(String, String), Widget Function(bool)> infosGroupe = {
  ('224-48707', '265-55539'): (c) => _infos(_infosGroupe(c)),
  ('224-48925', '265-55364'): (c) => _infos(_infosGroupe(c, responsable: false), responsable: false),
  ('224-49129', '265-55276'): (c) => _infos(_infosGroupe(c, recherche: 'Afi')),
  ('224-49217', '265-55197'): (c) => _infos(_infosGroupe(c, recherche: 'Marina', aucun: true)),
  ('224-49462', '265-55146'): (_) => _infos(const [ChargementPersonnes(marge: 0)]),
  ('224-49513', '265-55116'): (_) => _infos(const [EncadreInfo('Les informations du groupe n’ont pas pu être chargées.', erreur: true), BoutonInverse('Réessayer')]),
  ('278-63692', '278-63769'): (c) => _infos(_infosGroupe(c), defilement: 811),
};

const _noemie = PersonneVue(id: 'noemie', nom: 'Noémie Laurent', pseudo: '@noemie.carnets', initiales: 'NL');
const _yao = PersonneVue(id: 'yao', nom: 'Yao', pseudo: '@yao.regards', initiales: 'YA');
const _adele = PersonneVue(id: 'adele', nom: 'Adèle Roussel', pseudo: '@adele.atelier', initiales: 'AR');
const _nora = PersonneVue(id: 'nora', nom: 'Nora', pseudo: '@nora.balades', initiales: 'NO');
const _dispo = [_noemie, _yao, _adele, _nora];
const _dejaMembres = InfoTexte('Les personnes déjà membres n’apparaissent pas dans cette liste.', petit: true);

List<Widget> _disponibles({int choisis = 0, List<PersonneVue> liste = _dispo}) => [
      const TitreBloc('Personnes disponibles'),
      Column(children: [
        for (final (i, p) in liste.indexed) ...[if (i > 0) const SizedBox(height: 16), SelecteurPersonne(p, choisi: i < choisis)],
      ]),
      _dejaMembres,
    ];

EcranPieceJointe _ajout(List<Widget> e, {String action = 'Ajouter', bool actif = true, Widget? clavier}) => EcranPieceJointe(
      titre: 'Ajouter des membres',
      sousTitre: 'Amis de Porto',
      fermer: false,
      enfants: e,
      clavier: clavier,
      pied: BoutonInverse(action, actif: actif),
    );

/// Section 49 — Ajouter des membres.
final Map<(String, String), Widget Function(bool)> ajoutMembres = {
  ('224-49543', '265-55033'): (_) => _ajout([_champPersonne, ..._disponibles()], actif: false),
  ('224-49647', '265-54922'): (c) => _ajout([
        const ChampLibelle(libelle: 'Rechercher une personne', texte: 'Noémie', actif: true),
        ..._disponibles(liste: const [_noemie]),
      ], actif: false, clavier: Image(image: _f('clavierAjout', c), width: 390, height: 276)),
  ('224-49767', '265-54887'): (_) => _ajout(const [
        ChampLibelle(libelle: 'Rechercher une personne', texte: 'Marina'),
        VideCompact(icone: BrainetIcons.recherche, titre: 'Aucun résultat', texte: 'Essayez un autre nom ou pseudo.'),
      ], actif: false),
  ('224-49802', '265-54793'): (_) => _ajout([_champPersonne, const PucesPersonnes([_noemie, _yao]), ..._disponibles(choisis: 2)], action: 'Ajouter 2 personnes'),
  ('224-49915', '265-54695'): (_) => _ajout([
        _champPersonne,
        const EncadreInfo('La limite de membres est atteinte. Vous ne pouvez pas ajouter ces personnes pour le moment.'),
        const PucesPersonnes([_noemie, _yao]),
        ..._disponibles(choisis: 2),
      ], action: 'Ajouter 2 personnes', actif: false),
  ('224-50032', '265-54596'): (_) => _ajout([
        _champPersonne,
        const Progression(libelle: 'Ajout des membres…', valeur: 198 / 358, pourcentage: 62),
        const PucesPersonnes([_noemie, _yao]),
        ..._disponibles(choisis: 2),
      ], action: 'Chargement…'),
  ('224-50178', '265-54532'): (_) => _ajout([
        _champPersonne,
        const EncadreInfo('Noémie Laurent et Yao ont été ajoutés à Amis de Porto.'),
        const InfoTexte('10 membres dans le groupe', semi: true),
        const Column(children: [SelecteurPersonne(_noemie, fin: RoleMembre('Membre')), SizedBox(height: 16), SelecteurPersonne(_yao, fin: RoleMembre('Membre'))]),
      ], action: 'Retour au groupe'),
  ('224-50251', '265-54482'): (_) => _ajout([
        _champPersonne,
        const EncadreInfo('Yao a été ajouté. Noémie Laurent n’a pas pu être ajoutée.', erreur: true),
        const TitreBloc('À réessayer'),
        const SelecteurPersonne(_noemie, choisi: true),
        const BoutonContour('Réessayer pour Noémie'),
      ], action: 'Ajouter 2 personnes'),
};

const _invitationPrivee = LigneAction('Invitation à un groupe privé', BrainetIcons.cadenas, info: 'Seule la personne invitée reçoit ce message.');
EcranPieceJointe _invite(List<Widget> milieu, {String action = 'Envoyer l’invitation', bool actif = true}) => EcranPieceJointe(
      titre: 'Inviter par e-mail',
      fermer: false,
      enfants: [
        const TitreBloc('Amis de Porto'),
        const InfoTexte('Envoyez une invitation à rejoindre ce groupe privé.'),
        ...milieu,
        _invitationPrivee,
      ],
      pied: BoutonInverse(action, actif: actif),
    );
const _champMail = ChampLibelle(libelle: 'Adresse e-mail', texte: 'ami@exemple.fr');

/// Section 50 — Invitation e-mail.
final Map<(String, String), Widget Function(bool)> inviteMail = {
  ('224-50306', '265-54442'): (_) => _invite(const [_champMail, EncadreInfo('La personne pourra rejoindre le groupe en acceptant votre invitation.')]),
  ('224-50346', '265-54401'): (_) => _invite(const [
        ChampLibelle(libelle: 'Adresse e-mail', texte: 'ami@', erreur: 'Saisissez une adresse e-mail valide.'),
        EncadreInfo('La personne pourra rejoindre le groupe en acceptant votre invitation.'),
      ], actif: false),
  ('224-50390', '265-54364'): (_) => _invite(const [ChampLibelle(libelle: 'Adresse e-mail', texte: 'Vérification…', inactif: true), InfoTexte('Envoi de l’invitation…')], action: 'Chargement…'),
  ('224-50431', '265-54324'): (_) => _invite(const [_champMail, EncadreInfo('Invitation envoyée à ami@exemple.fr.')], action: 'Terminer'),
  ('224-50471', '265-54284'): (_) => _invite(const [_champMail, EncadreInfo('Ce destinataire ne peut pas être invité de nouveau.')], actif: false),
  ('224-50511', '265-54244'): (_) => _invite(const [_champMail, EncadreInfo('Une invitation a déjà été envoyée à cette adresse. Aucune nouvelle invitation n’a été envoyée.')], actif: false),
  ('224-50578', '265-54204'): (_) => _invite(const [_champMail, EncadreInfo('L’invitation n’a pas pu être envoyée. L’adresse saisie est conservée.', erreur: true)], action: 'Réessayer'),
};

List<Widget> _parametres(bool c, {Widget? bandeau, bool responsable = true}) => [
      if (bandeau != null) bandeau,
      const TitreBloc('Informations'),
      PhotoArrondie(_f('amis120', c), hauteur: 120),
      const LigneAction('Modifier l’image', BrainetIcons.appareilPhoto),
      const ChampLibelle(libelle: 'Nom du groupe', texte: 'Amis de Porto'),
      const ChampLibelle(libelle: 'Description', texte: 'Nos balades et bonnes adresses à Porto.'),
      const TitreBloc('Permissions'),
      const ChampLibelle(libelle: 'Qui peut envoyer des messages', texte: 'Tous les membres', accessoire: BrainetIcons.chevronBas),
      const ChampLibelle(libelle: 'Qui peut ajouter des membres', texte: 'Administrateurs uniquement', accessoire: BrainetIcons.chevronBas),
      const ChampLibelle(libelle: 'Qui peut modifier les informations', texte: 'Administrateurs uniquement', accessoire: BrainetIcons.chevronBas),
      const ChampLibelle(libelle: 'Qui peut inviter par e-mail', texte: 'Administrateurs uniquement', accessoire: BrainetIcons.chevronBas),
      const InfoTexte('Choix : Tous les membres ou Administrateurs uniquement.', petit: true),
      const TitreBloc('Gestion du groupe'),
      const LigneAction('Approbation des nouveaux membres', BrainetIcons.chevronDroite, info: 'Désactivée'),
      const LigneAction('Historique des invitations', BrainetIcons.chevronDroite, info: '2 invitations en attente'),
      if (responsable) ...const [
        LigneAction('Transférer la responsabilité', BrainetIcons.echanger, info: 'Responsable uniquement'),
        LigneAction('Supprimer le groupe', BrainetIcons.poubelle, danger: true),
      ],
    ];

EcranPieceJointe _param(List<Widget> e, {String action = 'Enregistrer', bool actif = true, double defilement = 0, Widget? dialogue}) => EcranPieceJointe(
      titre: 'Paramètres du groupe',
      sousTitre: 'Amis de Porto',
      fermer: false,
      enfants: e,
      defilement: defilement,
      dialogue: dialogue,
      pied: BoutonInverse(action, actif: actif),
    );

/// Section 51 — Paramètres du groupe.
final Map<(String, String), Widget Function(bool)> parametresGroupe = {
  ('224-50618', '265-54110'): (c) => _param(_parametres(c)),
  ('224-50708', '265-54027'): (c) => _param(_parametres(c, responsable: false)),
  ('224-50789', '265-53929'): (c) => _param(_parametres(c, bandeau: const EncadreInfo('Vous avez des modifications non enregistrées.'))),
  ('224-50883', '265-53835'): (c) => _param(_parametres(c), action: 'Chargement…'),
  ('224-50974', '265-53737'): (c) => _param(_parametres(c, bandeau: const EncadreInfo('Les paramètres du groupe ont été enregistrés.'))),
  ('224-51068', '265-53639'): (c) => _param(_parametres(c, bandeau: const EncadreInfo('Les paramètres n’ont pas pu être enregistrés. Vos modifications sont conservées.', erreur: true))),
  ('224-51162', '265-53536'): (c) => _param(_parametres(c), actif: false, dialogue: const DialogueBas(titre: 'Abandonner les modifications ?', texte: 'Les changements non enregistrés seront perdus.', principal: 'Abandonner', danger: true)),
  ('224-51363', '265-53498'): (_) => const EcranPieceJointe(titre: 'Paramètres du groupe', sousTitre: 'Amis de Porto', fermer: false, enfants: [
        EncadreInfo('Seuls les administrateurs peuvent modifier les paramètres de ce groupe.'),
        LigneAction('Nom du groupe', BrainetIcons.cadenas, info: 'Amis de Porto'),
        LigneAction('Votre rôle', BrainetIcons.profil, info: 'Membre'),
      ]),
  ('224-51400', '265-53395'): (c) => _param(_parametres(c), actif: false, dialogue: const DialogueBas(titre: 'Transférer la responsabilité ?', texte: 'Claire Martin deviendra responsable d’Amis de Porto. Vous resterez membre du groupe.', principal: 'Transférer')),
  ('224-51499', '265-53292'): (c) => _param(_parametres(c), actif: false, dialogue: const DialogueBas(titre: 'Supprimer ce groupe ?', texte: 'Les membres ne pourront plus accéder à ce groupe. Cette action est définitive.', principal: 'Supprimer le groupe', danger: true)),
  ('278-63835', '278-63904'): (c) => _param(_parametres(c), defilement: 426),
  ('278-63956', '278-64049'): (c) => _param([..._parametres(c), const SizedBox(height: 260)], defilement: 861),
};

List<Widget> _quitter(bool c, List<Widget> fin) => [
      PhotoArrondie(_f('amis156', c), hauteur: 156),
      const TitreBloc('Amis de Porto', grand: true),
      const InfoTexte('Groupe privé · 8 membres'),
      ...fin,
    ];
const _afiMembre = SelecteurPersonne(_afiP, fin: RoleMembre('Membre'));
const _gestion = [
  LigneAction('Voir le profil', BrainetIcons.profil),
  LigneAction('Nommer administrateur', BrainetIcons.bouclierSimple),
  LigneAction('Retirer du groupe', BrainetIcons.retirerPersonne, danger: true),
];
EcranPieceJointe _gest(List<Widget> e, {Widget? pied, Widget? dialogue}) =>
    EcranPieceJointe(titre: 'Gestion des membres', fermer: false, enfants: e, pied: pied, dialogue: dialogue);

/// Section 52 — Quitter ou retirer.
final Map<(String, String), Widget Function(bool)> quitterGroupe = {
  ('224-51598', '265-53258'): (c) => EcranPieceJointe(titre: 'Quitter le groupe', fermer: false, enfants: _quitter(c, const [InfoTexte('Vos autres groupes ne seront pas affectés.')]),
        dialogue: const DialogueBas(titre: 'Quitter ce groupe ?', texte: 'Vous ne pourrez plus lire ni envoyer de messages, sauf si vous êtes invité de nouveau.', principal: 'Quitter', danger: true)),
  ('224-51633', '265-53222'): (c) => EcranPieceJointe(titre: 'Quitter le groupe', fermer: false, enfants: _quitter(c, const [
        EncadreInfo('Transférez d’abord la responsabilité du groupe ou supprimez-le.'),
        LigneAction('Supprimer le groupe', BrainetIcons.poubelle, danger: true),
      ]), pied: const BoutonInverse('Transférer la responsabilité')),
  ('224-51669', '265-53171'): (_) => _gest(const [_afiMembre, ..._gestion]),
  ('224-51722', '265-53120'): (_) => _gest(const [
        SelecteurPersonne(_afiP, fin: RoleMembre('Administrateur')),
        LigneAction('Voir le profil', BrainetIcons.profil),
        LigneAction('Retirer le rôle d’administrateur', BrainetIcons.bouclierSimple),
        LigneAction('Retirer du groupe', BrainetIcons.retirerPersonne, danger: true),
      ]),
  ('224-51775', '265-53060'): (_) => _gest(const [_afiMembre, ..._gestion], dialogue: const DialogueBas(titre: 'Retirer @afi.cree du groupe ?', texte: 'Cette personne perdra l’accès aux nouveaux messages du groupe.', principal: 'Retirer', danger: true)),
  ('224-51912', '265-53031'): (_) => _gest(const [EncadreInfo('Afi a été retirée du groupe.'), InfoTexte('7 membres · Amis de Porto')], pied: const BoutonInverse('Retour aux membres')),
  ('224-51942', '265-52973'): (_) => _gest(const [_afiMembre, EncadreInfo('Afi n’a pas pu être retirée du groupe. Son accès est inchangé.', erreur: true), ..._gestion], pied: const BoutonInverse('Réessayer')),
  ('224-52002', '265-52944'): (c) => EcranPieceJointe(titre: 'Quitter le groupe', fermer: false, enfants: _quitter(c, const [Progression(libelle: 'Départ du groupe…', valeur: 198 / 358, pourcentage: 62)])),
  ('224-52032', '265-52904'): (_) => const EcranPieceJointe(titre: 'Groupes privés', fermer: false, enfants: [
        EncadreInfo('Vous avez quitté Amis de Porto.'),
        LigneAction('Carnets partagés', BrainetIcons.chevronDroite, info: 'Inès : Mon dernier croquis · 5 membres'),
        LigneAction('Balades du dimanche', BrainetIcons.chevronDroite, info: 'Vous : On se retrouve au pont ? · 6 membres'),
      ], pied: BoutonContour('Créer un groupe')),
  ('224-52071', '265-52873'): (c) => EcranPieceJointe(titre: 'Quitter le groupe', fermer: false, enfants: _quitter(c, const [EncadreInfo('Vous n’avez pas pu quitter le groupe. Vous en êtes toujours membre.', erreur: true)]),
        pied: const BoutonInverse('Réessayer')),
};

CommunauteVue _photographes(bool c, {String type = 'Membre', String action = 'Voir'}) => CommunauteVue(
      nom: 'Photographes de Porto', type: type, description: 'Partager un regard, une lumière et des adresses à photographier.', membres: 'Photographie · 1 248 membres', avatar: _f('commu1', c), action: action);
CommunauteVue _createurs(bool c, {String type = 'Membre', String action = 'Voir'}) => CommunauteVue(
      nom: 'Créateurs du Douro', type: type, description: 'Ateliers, idées et rencontres pour créer ensemble au bord du Douro.', membres: 'Création · 386 membres', avatar: _f('commu2', c), action: action);

/// Section 53 — Communautés.
final Map<(String, String), Widget Function(bool)> communautes = {
  ('224-52103', '265-52802'): (c) => CommunautesScreen(communautes: [_photographes(c), _createurs(c)]),
  ('224-52196', '265-52731'): (c) => CommunautesScreen(onglet: 1, communautes: [_photographes(c, type: 'Publique', action: 'Rejoindre'), _createurs(c, type: 'Publique', action: 'Rejoindre')]),
  ('224-52289', '265-52623'): (c) => CommunautesScreen(recherche: 'Porto', rechercheActive: true, communautes: [_photographes(c)], clavier: Image(image: _f('clavierCommu', c), width: 390, height: 276)),
  ('224-53283', '265-52565'): (_) => const CommunautesScreen(etat: EtatCommunautes.aucunResultat, recherche: 'Marina'),
  ('224-53362', '265-52485'): (c) => CommunautesScreen(etat: EtatCommunautes.aucune, decouvrir: [_photographes(c, type: 'Publique', action: 'Rejoindre'), _createurs(c, type: 'Publique', action: 'Rejoindre')]),
  ('224-53463', '265-52406'): (_) => const CommunautesScreen(etat: EtatCommunautes.chargement),
  ('224-53564', '265-52348'): (_) => const CommunautesScreen(etat: EtatCommunautes.erreur),
  ('224-53644', '265-52281'): (c) => CommunautesScreen(
        onglets: const ['Mes communautés', 'Découvrir', 'Invitations'],
        onglet: 2,
        bandeau: const EncadreInfo('Vous avez reçu une invitation à rejoindre Créateurs du Douro.'),
        communautes: [_createurs(c, type: 'Invitation reçue')],
      ),
};

List<Widget> _identite(bool c, {String? erreurNom, String? erreurId}) => [
      PhotoArrondie(_f('fabrique120', c), hauteur: 120),
      const LigneAction('Modifier l’image', BrainetIcons.appareilPhoto, info: 'Image et couverture'),
      ChampLibelle(libelle: 'Nom de la communauté', texte: 'La Fabrique des idées', erreur: erreurNom),
      ChampLibelle(libelle: 'Identifiant unique', texte: '@la.fabrique.des.idees', erreur: erreurId),
      const ChampLibelle(libelle: 'Description', texte: 'Un lieu pour partager nos essais, nos inspirations et nos projets du week-end.', lignes: 2),
      const ChampLibelle(libelle: 'Catégorie', texte: 'Création', accessoire: BrainetIcons.chevronBas),
    ];
EcranPieceJointe _creerCommu(String etape, List<Widget> e, {String action = 'Suivant', bool actif = true}) => EcranPieceJointe(
      titre: 'Créer une communauté',
      fermer: false,
      enfants: [InfoTexte(etape, petit: true), ...e],
      pied: BoutonInverse(action, actif: actif),
    );
const _etape1 = 'Étape 1 sur 4 · Identité';

/// Section 54 — Créer une communauté.
final Map<(String, String), Widget Function(bool)> creerCommu = {
  ('224-53733', '265-52230'): (c) => _creerCommu(_etape1, _identite(c)),
  ('224-53784', '265-52188'): (_) => _creerCommu('Étape 2 sur 4 · Visibilité', const [
        TitreBloc('Qui peut rejoindre ?'),
        LigneAction('Publique', BrainetIcons.cercleCoche, info: 'Visible à tous. Tout le monde peut la rejoindre.'),
        LigneAction('Sur demande', BrainetIcons.cercle, info: 'Visible à tous. L’adhésion doit être approuvée.'),
        EncadreInfo('Vous pourrez modifier ce choix dans les paramètres de la communauté.'),
      ]),
  ('224-53825', '265-52127'): (_) => _creerCommu('Étape 3 sur 4 · Règles', const [
        TitreBloc('Un cadre pour créer ensemble'),
        Column(children: [
          CarteRegle(titre: 'Respecter chaque regard', description: 'Échangez avec bienveillance, sans attaques personnelles.', edition: true),
          SizedBox(height: 12),
          CarteRegle(titre: 'Partager vos propres créations', description: 'Créditez les sources et respectez les droits des auteurs.', edition: true),
        ]),
        BoutonContour('Ajouter une règle'),
      ]),
  ('224-53925', '265-52079'): (c) => _creerCommu('Étape 4 sur 4 · Revue', [
        PhotoArrondie(_f('fabrique156', c), hauteur: 156),
        const TitreBloc('La Fabrique des idées'),
        const InfoTexte('@la.fabrique.des.idees · Création'),
        const InfoTexte('Un lieu pour partager nos essais, nos inspirations et nos projets du week-end.', fort: true),
        const LigneAction('Visibilité', BrainetIcons.globe, info: 'Publique'),
        const LigneAction('Responsable', BrainetIcons.bouclierSimple, info: 'Camille Martin'),
        const Column(children: [
          CarteRegle(titre: 'Respecter chaque regard', description: 'Échangez avec bienveillance, sans attaques personnelles.'),
          SizedBox(height: 12),
          CarteRegle(titre: 'Partager vos propres créations', description: 'Créditez les sources et respectez les droits des auteurs.'),
        ]),
      ], action: 'Créer la communauté'),
  ('224-53972', '265-52027'): (c) => _creerCommu(_etape1, _identite(c, erreurNom: 'Vérifiez le nom de la communauté.'), actif: false),
  ('224-54027', '265-51975'): (c) => _creerCommu(_etape1, _identite(c, erreurId: 'Cet identifiant n’est pas disponible. Choisissez-en un autre.'), actif: false),
  ('224-54082', '265-51919'): (c) => _creerCommu(_etape1, [const Progression(libelle: 'Création de votre communauté…', valeur: 198 / 358, pourcentage: 62), ..._identite(c)], action: 'Chargement…'),
  ('224-54139', '265-51873'): (c) => EcranPieceJointe(titre: 'Communauté créée', fermer: false, enfants: [
        PhotoArrondie(_f('fabrique156', c), hauteur: 156),
        const TitreBloc('La Fabrique des idées'),
        const EncadreInfo('Votre communauté a été créée. Vous en êtes responsable.'),
        const InfoTexte('@la.fabrique.des.idees · Création · 1 membre'),
        const SelecteurPersonne(PersonneVue(id: 'cm', nom: 'Camille Martin', pseudo: '@camille.martin', initiales: 'CM'), fin: RoleMembre('Responsable')),
      ], pied: const BoutonInverse('Ouvrir la communauté')),
  ('224-54190', '265-51805'): (c) => _creerCommu(_etape1, [
        const EncadreInfo('La communauté n’a pas pu être créée. Vos informations et vos règles sont conservées.', erreur: true),
        ..._identite(c),
      ], action: 'Créer la communauté'),
};

List<Widget> _presentation(bool c, {bool publique = false, Widget? bandeau}) => [
      PhotoArrondie(_f('pp156', c), hauteur: 156),
      const TitreBloc('Photographes de Porto'),
      const InfoTexte('@photographes.porto'),
      const InfoTexte('Partager un regard, une lumière et des adresses à photographier. Un espace pour explorer Porto ensemble, montrer vos images et échanger sur vos pratiques, du premier cadrage au dernier tirage.', fort: true),
      const InfoTexte('Photographie · 1 248 membres'),
      publique
          ? const LigneAction('Communauté publique', BrainetIcons.globe, info: 'Rejoignez librement la communauté.')
          : const LigneAction('Adhésion sur demande', BrainetIcons.personneValidee, info: 'Les demandes sont examinées par les responsables.'),
      if (bandeau != null) bandeau,
      const TitreBloc('Les regards derrière les images'),
      ApercuMembres([
        const PersonneVue(id: 'leo', nom: 'Léo', pseudo: '', initiales: 'LD'),
        PersonneVue(id: 'claire', nom: 'Claire', pseudo: '', avatar: _f('claire32', c)),
        PersonneVue(id: 'ines', nom: 'Inès', pseudo: '', avatar: _f('ines32', c)),
        _afiP,
        _koffiP,
      ]),
      const TitreBloc('Règles de la communauté'),
      const Column(children: [
        CarteRegle(titre: 'Respecter chaque regard', description: 'Échangez avec bienveillance, sans attaques personnelles.'),
        SizedBox(height: 12),
        CarteRegle(titre: 'Partager vos propres créations', description: 'Créditez les sources et respectez les droits des auteurs.'),
      ]),
    ];
EcranPieceJointe _pres(List<Widget> e, {String? action, bool actif = true}) => EcranPieceJointe(
      titre: 'Présentation',
      fermer: false,
      commande: const BoutonIcone(BrainetIcons.options, libelle: 'Options de la communauté'),
      enfants: e,
      pied: action == null ? null : BoutonInverse(action, actif: actif),
    );

/// Section 55 — Présentation d'une communauté.
final Map<(String, String), Widget Function(bool)> presentation = {
  ('224-54257', '265-51698'): (c) => _pres(_presentation(c, publique: true), action: 'Rejoindre'),
  ('224-54363', '265-51642'): (c) => _pres(_presentation(c), action: 'Demander à rejoindre'),
  ('224-54457', '265-51582'): (c) => _pres(_presentation(c, bandeau: const EncadreInfo('Votre demande a été envoyée. Vous recevrez une notification après son examen.')), action: 'Demande envoyée', actif: false),
  ('224-54516', '265-51522'): (c) => _pres(_presentation(c, bandeau: const EncadreInfo('Votre demande n’a pas été acceptée pour le moment.')), action: 'Fermer'),
  ('224-54575', '265-51492'): (_) => const EcranPieceJointe(titre: 'Présentation', fermer: false, enfants: [
        VideCompact(icone: BrainetIcons.cadenas, titre: 'Communauté inaccessible', texte: 'Cette communauté n’est plus disponible ou vous n’y avez pas accès.'),
      ], pied: BoutonInverse('Retour aux communautés')),
  ('224-54605', '265-51441'): (_) => _pres(const [ChargementPersonnes(marge: 0)]),
  ('224-54656', '265-51381'): (c) => _pres(_presentation(c, bandeau: const EncadreInfo('Claire Martin vous invite à rejoindre cette communauté.')), action: 'Accepter l’invitation'),
};

List<PublicationVue> _postsCommu(bool c) => [
      PublicationVue(
        id: 'p1',
        nom: 'Claire Martin',
        pseudo: 'claire.photo',
        date: 'Modératrice · Il y a 2 h',
        dateLongue: '3 octobre',
        avatar: _f('claire40', c),
        texte: 'claire.photo Ce matin, j’ai suivi la lumière dans les ruelles de Porto. Et vous, quel détour vous a surpris ?',
        media: _f('commuPost', c),
        jaime: 128,
        commentaires: 12,
        republications: 24,
        introGras: true,
      ),
      PublicationVue(id: 'p2', nom: 'Inès Moreau', pseudo: 'ines.cree', date: 'Il y a 3 h', avatar: _f('ines40', c), texte: 'Atelier du jour.', media: _f('commuPost', c)),
    ];
FilCommunaute _fil(bool c, {EtatFilCommunaute etat = EtatFilCommunaute.publications, bool peutPublier = true, List<Widget> avant = const []}) => FilCommunaute(
      nom: 'Photographes de Porto',
      details: 'Photographie · 1 248 membres',
      image: _f('commuCarre', c),
      publications: _postsCommu(c),
      etat: etat,
      peutPublier: peutPublier,
      avantPublications: avant,
    );

/// Section 56 — Fil de communauté.
final Map<(String, String), Widget Function(bool)> filCommu = {
  ('224-54715', '265-51242'): (c) => _fil(c),
  ('224-54858', '265-51097'): (c) => _fil(c, avant: const [LigneAction('Publication épinglée', BrainetIcons.epingle, info: 'La balade photo du samedi · Camille Martin')]),
  ('224-55006', '265-51050'): (c) => _fil(c, etat: EtatFilCommunaute.vide),
  ('224-55107', '265-50910'): (c) => _fil(c, peutPublier: false, avant: const [EncadreInfo('Vous pouvez lire et réagir aux publications. Seuls les membres autorisés peuvent publier.')]),
  ('224-55252', '265-50844'): (c) => _fil(c, etat: EtatFilCommunaute.chargement),
  ('224-55316', '265-50799'): (c) => _fil(c, etat: EtatFilCommunaute.erreur),
  ('224-55359', '265-50659'): (c) => _fil(c, peutPublier: false, avant: const [EncadreInfo('Cette communauté est en lecture seule. La publication et les commentaires sont désactivés.')]),
};

const _regles = Column(children: [
  CarteRegle(titre: 'Respecter chaque regard', description: 'Échangez avec bienveillance, sans attaques personnelles.'),
  SizedBox(height: 12),
  CarteRegle(titre: 'Partager vos propres créations', description: 'Créditez les sources et respectez les droits des auteurs.'),
]);
List<Widget> _membresCommu(bool c, {String? filtre}) {
  final tous = [
    (const PersonneVue(id: 'cm', nom: 'Camille Martin', pseudo: '@camille.martin', initiales: 'CM'), 'Responsable'),
    (const PersonneVue(id: 'leo', nom: 'Léo Dubois', pseudo: '@leo.vagabond', initiales: 'LD'), 'Membre'),
    (PersonneVue(id: 'claire', nom: 'Claire Martin', pseudo: '@claire.photo', avatar: _f('claire40', c)), 'Modérateur'),
    (PersonneVue(id: 'ines', nom: 'Inès Moreau', pseudo: '@ines.cree', avatar: _f('ines40', c)), 'Membre'),
    (_afiP, 'Membre'),
    (_koffiP, 'Membre'),
    (_amaP, 'Membre'),
    (const PersonneVue(id: 'marion', nom: 'Marion Petit', pseudo: '@marion.atelier', initiales: 'MP'), 'Membre'),
  ].where((e) => filtre == null || e.$1.nom.startsWith(filtre));
  return [for (final (p, r) in tous) SelecteurPersonne(p, fin: RoleMembre(r))];
}
List<Widget> _infosCommu(bool c, {bool responsable = true, String? recherche}) => [
      PhotoArrondie(_f('pp140', c), hauteur: 140),
      const TitreBloc('Photographes de Porto'),
      const InfoTexte('@photographes.porto · Photographie'),
      const InfoTexte('Partager un regard, une lumière et des adresses à photographier. Balades et échanges autour de nos images de Porto.', fort: true),
      const InfoTexte('1 248 membres · Créée le 12 septembre 2026'),
      const LigneAction('Responsable et modérateurs', BrainetIcons.bouclierSimple, info: 'Camille Martin · Claire Martin'),
      if (responsable) const LigneAction('Demandes d’adhésion', BrainetIcons.personneValidee, info: '3 demandes en attente'),
      const LigneAction('Inviter des personnes', BrainetIcons.ajouterPersonne),
      const LigneAction('Notifications', BrainetIcons.cloche, info: 'Activées'),
      const LigneAction('Contenus enregistrés', BrainetIcons.favori),
      if (responsable) const LigneAction('Paramètres de la communauté', BrainetIcons.reglages),
      const TitreBloc('Règles'),
      _regles,
      const TitreBloc('Membres'),
      ChampMessages(texte: recherche ?? 'Nom ou pseudo'),
      ..._membresCommu(c, filtre: recherche),
    ];
EcranPieceJointe _infosC(List<Widget> e, {double defilement = 0, Widget? pied = const BoutonDanger('Quitter la communauté')}) =>
    EcranPieceJointe(titre: 'Informations', sousTitre: 'Photographes de Porto', fermer: false, enfants: e, defilement: defilement, pied: pied);
EcranPieceJointe _demandes(List<Widget> e) => EcranPieceJointe(titre: 'Demandes d’adhésion', sousTitre: 'Photographes de Porto', fermer: false, enfants: e);
PersonneVue _demandeur(PersonneVue p) => PersonneVue(id: p.id, nom: p.nom, pseudo: p.pseudo, initiales: p.initiales, mention: 'Demande reçue aujourd’hui');

/// Section 57 — Informations communauté.
final Map<(String, String), Widget Function(bool)> infosCommu = {
  ('224-55504', '265-50463'): (c) => _infosC(_infosCommu(c)),
  ('224-55727', '265-50278'): (c) => _infosC(_infosCommu(c, responsable: false)),
  ('224-55941', '265-50187'): (c) => _infosC(_infosCommu(c, recherche: 'Claire')),
  ('224-56031', '265-50104'): (_) => _demandes([
        const TitreBloc('3 demandes à examiner'),
        for (final p in const [_noemie, _yao, _nora]) CarteDemande(_demandeur(p)),
      ]),
  ('224-56265', '265-50025'): (_) => _demandes([
        const TitreBloc('1 demande à examiner'),
        const EncadreInfo('Noémie Laurent a été acceptée. La demande de Yao a été refusée.'),
        CarteDemande(_demandeur(_noemie), statut: 'Acceptée · Membre'),
        CarteDemande(_demandeur(_yao), statut: 'Refusée'),
        CarteDemande(_demandeur(_nora)),
      ]),
  ('224-56357', '265-49976'): (_) => _infosC(const [ChargementPersonnes(marge: 0)], pied: null),
  ('224-56407', '265-49948'): (_) => _infosC(const [EncadreInfo('Les informations de la communauté n’ont pas pu être chargées.', erreur: true), BoutonInverse('Réessayer')], pied: null),
  ('278-64101', '278-64181'): (c) => _infosC(_infosCommu(c), defilement: 1041),
};

List<Widget> _paramCommu(bool c, {Widget? bandeau}) => [
      if (bandeau != null) bandeau,
      const TitreBloc('Identité'),
      PhotoArrondie(_f('pp120', c), hauteur: 120),
      const LigneAction('Modifier l’image et la couverture', BrainetIcons.appareilPhoto),
      const ChampLibelle(libelle: 'Nom', texte: 'Photographes de Porto'),
      const ChampLibelle(libelle: 'Identifiant', texte: '@photographes.porto'),
      const ChampLibelle(libelle: 'Description', texte: 'Partager un regard, une lumière et des adresses à photographier.', lignes: 2),
      const ChampLibelle(libelle: 'Catégorie', texte: 'Photographie', accessoire: BrainetIcons.chevronBas),
      const TitreBloc('Accès'),
      const ChampLibelle(libelle: 'Visibilité', texte: 'Publique', accessoire: BrainetIcons.chevronBas),
      const InfoTexte('Publique ou Sur demande', petit: true),
      const TitreBloc('Publication'),
      const ChampLibelle(libelle: 'Qui peut publier', texte: 'Tous les membres', accessoire: BrainetIcons.chevronBas),
      const InfoTexte('Tous les membres · Membres approuvés · Modérateurs uniquement', petit: true),
      const TitreBloc('Modération'),
      ..._moderation,
      const TitreBloc('Rôles'),
      const LigneAction('Responsable', BrainetIcons.bouclierSimple, info: 'Camille Martin'),
      const LigneAction('Modérateurs', BrainetIcons.bouclier, info: 'Claire Martin'),
      const LigneAction('Membres', BrainetIcons.personnes, info: '1 248 membres'),
      const TitreBloc('Règles'),
      const Column(children: [
        CarteRegle(titre: 'Respecter chaque regard', description: 'Échangez avec bienveillance, sans attaques personnelles.', edition: true),
        SizedBox(height: 12),
        CarteRegle(titre: 'Partager vos propres créations', description: 'Créditez les sources et respectez les droits des auteurs.', edition: true),
      ]),
      const BoutonContour('Ajouter une règle'),
      const TitreBloc('Zone dangereuse'),
      const LigneAction('Transférer la responsabilité', BrainetIcons.echanger),
      const LigneAction('Archiver la communauté', BrainetIcons.archive, danger: true),
      const LigneAction('Supprimer la communauté', BrainetIcons.poubelle, danger: true),
    ];
const _moderation = [
  LigneAction('Approbation des publications', BrainetIcons.chevronDroite, info: 'Désactivée'),
  LigneAction('Signalements', BrainetIcons.drapeau, info: '2 à examiner'),
  LigneAction('Membres bloqués ou exclus', BrainetIcons.utilisateurBloque),
  LigneAction('Demandes d’adhésion', BrainetIcons.personneValidee, info: '3 demandes en attente'),
];
EcranPieceJointe _paramC(List<Widget> e, {String? action = 'Enregistrer', bool actif = true, double defilement = 0, Widget? dialogue}) => EcranPieceJointe(
      titre: 'Paramètres communauté',
      sousTitre: 'Photographes de Porto',
      fermer: false,
      enfants: e,
      defilement: defilement,
      dialogue: dialogue,
      pied: action == null ? null : BoutonInverse(action, actif: actif),
    );

/// Section 58 — Paramètres communauté.
final Map<(String, String), Widget Function(bool)> paramCommu = {
  ('224-56436', '265-49784'): (c) => _paramC(_paramCommu(c)),
  ('224-56586', '265-49616'): (c) => _paramC(_paramCommu(c, bandeau: const EncadreInfo('Vous avez des modifications non enregistrées.'))),
  ('224-56740', '265-49452'): (c) => _paramC(_paramCommu(c), action: 'Chargement…'),
  ('224-56891', '265-49284'): (c) => _paramC(_paramCommu(c, bandeau: const EncadreInfo('Les paramètres de la communauté ont été enregistrés.'))),
  ('224-57045', '265-49116'): (c) => _paramC(_paramCommu(c, bandeau: const EncadreInfo('Les paramètres n’ont pas pu être enregistrés. Vos modifications sont conservées.', erreur: true))),
  ('224-57436', '265-49082'): (_) => _paramC(const [
        EncadreInfo('Vous n’avez pas l’autorisation de modifier les paramètres de cette communauté.'),
        LigneAction('Votre rôle', BrainetIcons.profil, info: 'Membre'),
        BoutonContour('Retour à la communauté'),
      ], action: null),
  ('224-57470', '265-48909'): (c) => _paramC(_paramCommu(c), actif: false, dialogue: const DialogueBas(
        titre: 'Archiver cette communauté ?',
        texte: 'Les membres pourront consulter les publications existantes, mais la publication de nouveaux contenus sera arrêtée.',
        principal: 'Archiver',
        danger: true,
      )),
  ('224-57629', '265-48856'): (_) => _paramC(const [
        EncadreInfo('Votre rôle de modérateur vous donne accès aux outils de modération.'),
        TitreBloc('Modération'),
        ..._moderation,
      ]),
  ('278-64250', '278-64388'): (c) => _paramC(_paramCommu(c), defilement: 610),
  ('278-64500', '278-64650'): (c) => _paramC(_paramCommu(c), defilement: 1553),
  ('279-64576', '279-64739'): (c) => _paramC([..._paramCommu(c), const SizedBox(height: 380)], defilement: 2167),
};

List<Widget> _quitterC(bool c, List<Widget> fin) => [
      PhotoArrondie(_f('pp156', c), hauteur: 156),
      const TitreBloc('Photographes de Porto'),
      const InfoTexte('Photographie · 1 248 membres'),
      ...fin,
    ];
EcranPieceJointe _quitC(List<Widget> e, {Widget? pied, Widget? dialogue}) =>
    EcranPieceJointe(titre: 'Quitter la communauté', fermer: false, enfants: e, pied: pied, dialogue: dialogue);
DialogueBas _dialogueQuitter(String suite) => DialogueBas(
      titre: 'Quitter cette communauté ?',
      texte: 'Vous ne verrez plus son contenu réservé aux membres et vous ne pourrez plus y publier.',
      texteSuite: suite,
      principal: 'Quitter',
      danger: true,
    );

/// Section 59 — Quitter une communauté.
final Map<(String, String), Widget Function(bool)> quitterCommu = {
  ('224-57679', '265-48821'): (c) => _quitC(_quitterC(c, const [InfoTexte('Communauté publique')]), dialogue: _dialogueQuitter('Vous pourrez la rejoindre de nouveau plus tard.')),
  ('224-57715', '265-48786'): (c) => _quitC(_quitterC(c, const [InfoTexte('Adhésion sur demande')]), dialogue: _dialogueQuitter('Une nouvelle demande d’adhésion pourra être nécessaire.')),
  ('224-57751', '265-48755'): (c) => _quitC(_quitterC(c, const [EncadreInfo('Transférez d’abord la responsabilité de la communauté.')]), pied: const BoutonInverse('Transférer la responsabilité')),
  ('224-57783', '265-48726'): (c) => _quitC(_quitterC(c, const [Progression(libelle: 'Départ de la communauté…', valeur: 198 / 358, pourcentage: 62)])),
  ('224-57813', '265-48685'): (_) => const EcranPieceJointe(titre: 'Communautés', fermer: false, enfants: [
        EncadreInfo('Vous avez quitté Photographes de Porto.'),
        TitreBloc('Mes communautés'),
        LigneAction('Créateurs du Douro', BrainetIcons.chevronDroite, info: 'Création · 386 membres · Membre'),
        LigneAction('Balades et découvertes à Porto', BrainetIcons.chevronDroite, info: 'Voyage · 892 membres · Membre'),
      ], pied: BoutonInverse('Découvrir les communautés')),
  ('224-57919', '265-48654'): (c) => _quitC(_quitterC(c, const [EncadreInfo('Vous n’avez pas pu quitter la communauté. Votre adhésion est inchangée.', erreur: true)]), pied: const BoutonInverse('Réessayer')),
};

/// Écrans sans barre de navigation.
final Set<(String, String)> _sansBarre = {('206-39985', '265-61887'), ...nouveau.keys, ...conversation.keys, ...pieces.keys, ...vocal.keys, ...medias.keys, ...menuConv.keys, ...creerGroupe.keys, ...filGroupe.keys, ...infosGroupe.keys, ...ajoutMembres.keys, ...inviteMail.keys, ...parametresGroupe.keys, ...quitterGroupe.keys, ...creerCommu.keys, ...presentation.keys, ...filCommu.keys, ...infosCommu.keys, ...paramCommu.keys, ...quitterCommu.keys, ('224-52289', '265-52623'), ('224-46955', '265-57109')};

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    await (FontLoader('Inter')..addFont(rootBundle.load('assets/fonts/Inter.ttf'))).load();
  });
  setUp(() => SharedPreferences.setMockInitialValues({}));

  for (final e in {...hub, ...conversations, ...nouveau, ...conversation, ...pieces, ...vocal, ...medias, ...menuConv, ...groupes, ...creerGroupe, ...filGroupe, ...infosGroupe, ...ajoutMembres, ...inviteMail, ...parametresGroupe, ...quitterGroupe, ...communautes, ...creerCommu, ...presentation, ...filCommu, ...infosCommu, ...paramCommu, ...quitterCommu}.entries) {
    for (final (id, clair) in [(e.key.$1, false), (e.key.$2, true)]) {
      testWidgets('Figma 05 · $id', (tester) async {
        tester.view.physicalSize = const Size(390, 844);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        final session = Session(
          BrainetApi(client: MockClient((r) async => http.Response(jsonEncode([]), 200))),
          tokenStore: JetonsTest(),
        )..loading = false;
        await tester.pumpWidget(RepaintBoundary(
          key: const ValueKey('ecran'),
          child: cadreFil(session, e.value(clair), clair: clair, actif: Destination.messages, navigation: !_sansBarre.contains(e.key)),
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
        await expectLater(find.byKey(const ValueKey('ecran')), matchesGoldenFile('goldens/05/$id.png'));
      });
    }
  }
}
