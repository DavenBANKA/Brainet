import type { ComponentType, ReactElement } from 'react'
import { FeedStateContext } from '../features/feed/feedState'
import { HomeFeed } from './home/HomeFeed'
import { PostDetail } from './home/PostDetail'
import { Explore } from './explore/Explore'
import { ExploreProfile } from './explore/ExploreProfile'
import { ExploreResults } from './explore/ExploreResults'
import { Reels } from './reels/Reels'
import { Messages, type MessagesView } from './messages/Messages'
import { msgStates, viewerStates } from '../features/messages/messageStates'
import { MessageViewer } from './messages/MessageViewer'
import { Groups, type GroupsView } from './groups/Groups'
import { grpStates } from '../features/groups/groupStates'
import { Communities, type CommunitiesView } from './communities/Communities'
import { comStates } from '../features/communities/communityStates'
import { Combine, type CombineView } from './combine/Combine'
import { profileStates } from '../data/profile'
import { variants } from '../data/variants'
import { Favorites } from './favorites/Favorites'
import { Referral } from './referral/Referral'
import { Help } from './help/Help'
import { Account } from './account/Account'
import { Badge } from './badge/Badge'
import { figStates } from '../data/figStates'
import { refStates, type ReferralView } from '../data/referral'
import { favStates, type FavoritesView } from '../data/favorites'
import { Profile, type ProfileView } from './profile/Profile'
import { Settings } from './settings/Settings'
import type { SettingsView } from '../data/settings'
import { combineStates } from '../features/combine/combineStates'
import { Create, type CreateView } from './create/Create'
import { createStates } from '../features/create/createStatus'

/**
 * Registre des écrans du Figma (W-001 → W-125).
 * Chaque écran porte son propre composant ; aucun écran ne retombe sur un autre.
 * Les écrans non encore livrés sont absents du registre (la page d’aperçu l’indique).
 */
export type ScreenEntry = {
  title: string
  component: ComponentType
  /** États supplémentaires du même écran (/screen/26?etat=saisie). */
  states?: Record<string, ComponentType>
}

export const screens: Record<number, ScreenEntry> = {
  13: { title: 'Fil d’actualité', component: HomeFeed, states: feedStates(["chargement", "vide", "erreur", "hors-connexion", "publication-indisponible"], HomeFeed) },
  14: { title: 'Menu du logo', component: () => <HomeFeed overlay="logo-menu" /> },
  15: { title: 'Lecture du fil', component: () => <HomeFeed variant="reading" />, states: feedStates(["video-chargement", "video-indisponible"], () => <HomeFeed variant="reading" />) },
  16: { title: 'Visionneuse photo et vidéo', component: () => <HomeFeed overlay="viewer" />, states: feedStates(["chargement", "erreur", "indisponible"], () => <HomeFeed overlay="viewer" />) },
  17: { title: 'Détail d’une publication', component: PostDetail, states: feedStates(["chargement", "erreur"], PostDetail) },
  18: { title: 'Commentaires', component: () => <HomeFeed overlay="comments" />, states: feedStates(["echec", "aucun-commentaire", "chargement"], () => <HomeFeed overlay="comments" />) },
  19: { title: 'Réponses aux commentaires', component: () => <HomeFeed overlay="thread" />, states: feedStates(["chargement", "aucune-reponse", "echec"], () => <HomeFeed overlay="thread" />) },
  20: { title: 'Partager une publication', component: () => <HomeFeed overlay="share" />, states: feedStates(["aucun-resultat", "echec"], () => <HomeFeed overlay="share" />) },
  21: { title: 'Menu d’une publication', component: () => <HomeFeed overlay="post-menu" /> },
  22: { title: 'Modifier une publication', component: () => <HomeFeed overlay="edit" />, states: feedStates(["echec", "media-indisponible"], () => <HomeFeed overlay="edit" />) },
  23: { title: 'Supprimer une publication', component: () => <HomeFeed overlay="delete" />, states: feedStates(["echec"], () => <HomeFeed overlay="delete" />) },
  24: { title: 'Signaler un contenu', component: () => <HomeFeed overlay="report" />, states: feedStates(["echec"], () => <HomeFeed overlay="report" />) },
  25: { title: 'Moments', component: () => <HomeFeed overlay="moments" />, states: feedStates(["photo-chargement", "photo-indisponible", "photo-erreur", "photo-echec-reponse"], () => <HomeFeed overlay="moments" />) },
  26: {
    title: 'Explorer',
    component: Explore,
    states: {
      saisie: () => <Explore initialMode="typing" initialQuery="océan" />,
      'chargement-chargement-progressif': () => <Explore state="chargement" />,
      'erreur-erreur': () => <Explore state="erreur" />,
      'erreur-hors-connexion': () => <Explore state="hors-connexion" />,
      'explorer-contenu-devenu-indisponible': () => <Explore state="indisponible" />,
      'recherche-active-recherche-vide': () => <Explore initialMode="typing" state="recherche-vide" />,
      'recherche-active-chargement': () => <Explore initialMode="typing" initialQuery="océan" state="chargement-recherche" />,
      'recherche-active-historique-vide': () => <Explore initialMode="typing" state="historique-vide" />,
      'recherche-active-erreur': () => <Explore initialMode="typing" initialQuery="océan" state="erreur-recherche" />,
    },
  },
  27: { title: 'Résultats · Publications', component: () => <ExploreResults query="océan" tab="publications" />, states: exploreStates({ 'chargement-chargement-initial': 'chargement', 'chargement-chargement-supplementaire': 'plus', 'erreur-erreur': 'erreur', 'resultats-publications-contenu-devenu-indisponible': 'indisponible' }, (st) => <ExploreResults query="océan" tab="publications" state={st} />) },
  28: { title: 'Résultats · Personnes', component: () => <ExploreResults query="océan" tab="personnes" />, states: exploreStates({ 'chargement-chargement': 'chargement', 'erreur-echec-du-suivi': 'echec-suivi' }, (st) => <ExploreResults query="océan" tab="personnes" state={st} />) },
  29: { title: 'Résultats · Communautés publiques', component: () => <ExploreResults query="océan" tab="communautes" />, states: exploreStates({ chargement: 'chargement', erreur: 'erreur', indisponible: 'indisponible' }, (st) => <ExploreResults query="océan" tab="communautes" state={st} />) },
  30: { title: 'Recherche sans résultat', component: () => <ExploreResults query="océan" tab="publications" empty />, states: {
      'personnes-vide': () => <ExploreResults query="océan" tab="personnes" empty />,
      'communautes-vide': () => <ExploreResults query="océan" tab="communautes" empty />,
      'publications-erreur-reseau': () => <ExploreResults query="océan" tab="publications" empty state="erreur-reseau" />,
      'personnes-erreur-reseau': () => <ExploreResults query="océan" tab="personnes" empty state="erreur-reseau" />,
      'communautes-erreur-reseau': () => <ExploreResults query="océan" tab="communautes" empty state="erreur-reseau" />,
    } },
  31: { title: 'Accès à un profil depuis la recherche', component: ExploreProfile },
  32: {
    title: 'Lecteur vertical de Reels',
    component: Reels,
    states: {
      suivi: () => <Reels initial={{ following: true }} />,
      pause: () => <Reels initial={{ playing: false }} />,
      muet: () => <Reels initial={{ muted: true }} />,
      legende: () => <Reels initial={{ expanded: true }} />,
      aime: () => <Reels initial={{ liked: true }} />,
      republie: () => <Reels initial={{ reposted: true }} />,
      favori: () => <Reels initial={{ saved: true }} />,
    },
  },
  33: {
    title: 'Commentaires du Reel',
    component: () => <Reels overlay="comments" />,
    states: {
      'echec-etat': () => <Reels overlay="comments" panelState="echec" />,
      'aucun-commentaire-etat': () => <Reels overlay="comments" panelState="vide" />,
      'chargement-etat': () => <Reels overlay="comments" panelState="chargement" />,
    },
  },
  34: {
    title: 'Partage du Reel',
    component: () => <Reels overlay="share" />,
    states: {
      'aucun-resultat-etat': () => <Reels overlay="share" panelState="aucun-resultat" />,
      'echec-etat': () => <Reels overlay="share" panelState="echec" />,
    },
  },
  35: {
    title: 'Menu du Reel',
    component: () => <Reels overlay="menu" initial={{ following: true }} />,
    states: {
      propre: () => <Reels overlay="menu" own />,
      motif: () => <Reels overlay="report" />,
      'edition-echec-etat': () => <Reels overlay="edit" own panelState="echec" initial={{ playing: false }} />,
      'suppression-echec-etat': () => <Reels overlay="delete" own panelState="echec" initial={{ playing: false }} />,
      'echec-etat': () => <Reels overlay="report" panelState="echec" />,
    },
  },
  36: {
    title: 'Chargement, liste vide et erreurs',
    component: () => <Reels status="loading" />,
    states: {
      tampon: () => <Reels buffering />,
      vide: () => <Reels status="empty" />,
      ajour: () => <Reels status="uptodate" />,
      erreur: () => <Reels status="error" />,
      indisponible: () => <Reels status="unavailable" />,
      horsligne: () => <Reels status="offline" />,
    },
  },
  37: { title: 'Messages · accueil', component: () => <Messages />, states: msgScreenStates('hub') },
  38: { title: 'Conversations', component: () => <Messages view="list" />, states: msgScreenStates('list') },
  39: { title: 'Nouvelle conversation', component: () => <Messages view="new" />, states: msgScreenStates('new') },
  40: { title: 'Conversation privée', component: () => <Messages view="chat" />, states: msgScreenStates('chat') },
  41: { title: 'Pièce jointe', component: () => <Messages view="attachment" />, states: msgScreenStates('attachment') },
  42: { title: 'Message vocal', component: () => <Messages view="voice" />, states: msgScreenStates('voice') },
  43: {
    title: 'Visionneuse de médias',
    component: MessageViewer,
    states: {
      ...Object.fromEntries(Object.keys(viewerStates).map((s) => [s, () => <MessageViewer state={s} />])),
      ...msgScreenStates('received'),
    },
  },
  44: { title: 'Menu de conversation', component: () => <Messages view="menu" />, states: msgScreenStates('menu') },
  45: { title: 'Groupes privés', component: () => <Groups />, states: grpScreenStates('empty') },
  46: { title: 'Créer un groupe', component: () => <Groups view="create" />, states: grpScreenStates('create') },
  47: { title: 'Discussion de groupe', component: () => <Groups view="chat" />, states: grpScreenStates('chat') },
  48: { title: 'Informations du groupe', component: () => <Groups view="info" />, states: grpScreenStates('info') },
  49: { title: 'Ajouter des membres', component: () => <Groups view="add" />, states: grpScreenStates('add') },
  50: { title: 'Inviter par e-mail', component: () => <Groups view="invite" />, states: grpScreenStates('invite') },
  51: { title: 'Paramètres du groupe', component: () => <Groups view="settings" />, states: grpScreenStates('settings') },
  52: { title: 'Quitter le groupe', component: () => <Groups view="leave" />, states: grpScreenStates('leave') },
  53: { title: 'Communautés', component: () => <Communities />, states: comScreenStates('mine') },
  54: { title: 'Créer une communauté', component: () => <Communities view="create" />, states: comScreenStates('create') },
  55: { title: 'Découvrir la communauté', component: () => <Communities view="discover" />, states: comScreenStates('discover') },
  56: { title: 'Fil de communauté', component: () => <Communities view="feed" />, states: comScreenStates('feed') },
  57: { title: 'Informations et membres', component: () => <Communities view="info" />, states: comScreenStates('info') },
  58: { title: 'Paramètres de communauté', component: () => <Communities view="settings" />, states: comScreenStates('settings') },
  59: { title: 'Quitter la communauté', component: () => <Communities view="leave" />, states: comScreenStates('leave') },
  60: { title: 'Sélecteur de format', component: () => <Create view="format" />, states: createScreenStates('format') },
  61: { title: 'Galerie', component: () => <Create view="gallery" />, states: createScreenStates('gallery') },
  62: { title: 'Aperçu et cadrage', component: () => <Create view="crop" />, states: createScreenStates('crop') },
  63: { title: 'Rédaction', component: () => <Create view="compose" />, states: createScreenStates('compose') },
  64: { title: 'Mentionner', component: () => <Create view="mentions" />, states: createScreenStates('mentions') },
  65: { title: 'Hashtags', component: () => <Create view="hashtags" />, states: createScreenStates('hashtags') },
  66: { title: 'Localisation', component: () => <Create view="location" />, states: createScreenStates('location') },
  67: { title: 'Collaborateurs', component: () => <Create view="collaborators" />, states: createScreenStates('collaborators') },
  68: { title: 'Aide à la rédaction', component: () => <Create view="assist" />, states: createScreenStates('assist') },
  69: { title: 'Mémo sans média', component: () => <Create view="memo" />, states: createScreenStates('memo') },
  70: { title: 'Reel', component: () => <Create view="reel" />, states: createScreenStates('reel') },
  71: { title: 'Moment', component: () => <Create view="moment" />, states: createScreenStates('moment') },
  72: { title: 'Envoi et résultat commun', component: () => <Create view="sending" />, states: createScreenStates('sending') },
  73: { title: 'Abandon', component: () => <Create view="abandon" />, states: createScreenStates('abandon') },
  74: { title: 'Découverte du Combiné', component: () => <Combine view="intro" />, states: combineScreenStates('intro') },
  75: { title: 'Ajouter une partie', component: () => <Combine view="add" />, states: combineScreenStates('add') },
  76: { title: 'Nouvelle partie · Post', component: () => <Combine view="post" />, states: combineScreenStates('post') },
  77: { title: 'Nouvelle partie · Mémo', component: () => <Combine view="memo" />, states: combineScreenStates('memo') },
  78: { title: 'Partie ajoutée', component: () => <Combine view="added" />, states: combineScreenStates('added') },
  79: { title: 'Organiser le Combiné', component: () => <Combine view="organize" />, states: combineScreenStates('organize') },
  80: { title: 'Modifier une partie', component: () => <Combine view="edit" />, states: combineScreenStates('edit') },
  81: { title: 'Réordonner les parties', component: () => <Combine view="reorder" />, states: combineScreenStates('reorder') },
  82: { title: 'Retirer une partie', component: () => <Combine view="remove" />, states: combineScreenStates('remove') },
  83: { title: 'Couverture et présentation', component: () => <Combine view="cover" />, states: combineScreenStates('cover') },
  84: { title: 'Aperçu final', component: () => <Combine view="preview" />, states: combineScreenStates('preview') },
  85: { title: 'Publication du Combiné', component: () => <Combine view="publish" />, states: combineScreenStates('publish') },
  86: { title: 'Lecture du Combiné', component: () => <Combine view="read" />, states: combineScreenStates('read') },
  87: { title: 'Partie consultée seule', component: () => <Combine view="part" />, states: combineScreenStates('part') },
  88: { title: 'Mon profil', component: () => <Profile view="me" />, states: proStates('me') },
  89: { title: 'Profil d’une autre personne', component: () => <Profile view="other" />, states: proStates('other') },
  90: { title: 'Contenus du profil', component: () => <Profile view="contents" />, states: proStates('contents') },
  91: { title: 'Abonnés', component: () => <Profile view="followers" />, states: proStates('followers') },
  92: { title: 'Abonnements', component: () => <Profile view="following" />, states: proStates('following') },
  93: { title: 'Modifier le profil', component: () => <Profile view="edit" />, states: proStates('edit') },
  94: { title: 'Options du profil', component: () => <Profile view="options" />, states: proStates('options') },
  95: { title: 'Accès aux paramètres', component: () => <Profile view="hint" />, states: proStates('hint') },
  97: { title: 'Paramètres', component: () => <Settings view="home" />, states: setStates('home') },
  98: { title: 'Informations personnelles', component: () => <Settings view="personal" />, states: setStates('personal') },
  99: { title: 'Sécurité', component: () => <Settings view="security" />, states: setStates('security') },
  100: { title: 'Notifications', component: () => <Settings view="notifications" />, states: setStates('notifications') },
  101: { title: 'Confidentialité', component: () => <Settings view="privacy" />, states: setStates('privacy') },
  102: { title: 'Comptes bloqués', component: () => <Settings view="blocked" />, states: setStates('blocked') },
  103: { title: 'Apparence', component: () => <Settings view="appearance" theme="dark" />, states: setStates('appearance') },
  104: { title: 'Langue', component: () => <Settings view="language" />, states: setStates('language') },
  105: { title: 'Favoris', component: () => <Favorites view="all" />, states: favScreenStates('all') },
  106: { title: 'Favoris vidéo', component: () => <Favorites view="video" />, states: favScreenStates('video') },
  107: { title: 'Détail favori', component: () => <Favorites view="detail" />, states: favScreenStates('detail') },
  108: { title: 'Parrainage', component: () => <Referral view="invite" />, states: refScreenStates('invite') },
  109: { title: 'Vos filleuls', component: () => <Referral view="referrals" />, states: refScreenStates('referrals') },
  110: { title: 'Vos remises', component: () => <Referral view="rewards" />, states: refScreenStates('rewards') },
  111: { title: 'Badge Brainet', component: () => <Badge view="home" />, states: figScreenStates(111, (st) => <Badge view="home" state={st} />) },
  112: { title: 'Choisir une offre', component: () => <Badge view="offers" />, states: figScreenStates(112, (st) => <Badge view="offers" state={st} />) },
  113: { title: 'Utiliser une remise', component: () => <Badge view="discount" />, states: figScreenStates(113, (st) => <Badge view="discount" state={st} />) },
  114: { title: 'Paiement', component: () => <Badge view="payment" />, states: figScreenStates(114, (st) => <Badge view="payment" state={st} />) },
  115: { title: 'Résultat du paiement', component: () => <Badge view="result" />, states: figScreenStates(115, (st) => <Badge view="result" state={st} />) },
  116: { title: 'Gérer le badge', component: () => <Badge view="manage" />, states: figScreenStates(116, (st) => <Badge view="manage" state={st} />) },
  117: { title: 'Centre d’aide', component: () => <Help />, states: figScreenStates(117, (st) => <Help view="home" state={st} />) },
  118: { title: 'Envoyer un feedback', component: () => <Help view="feedback" />, states: figScreenStates(118, (st) => <Help view="feedback" state={st} />) },
  119: { title: 'Contacter l’assistance', component: () => <Help view="assist" />, states: figScreenStates(119, (st) => <Help view="assist" state={st} />) },
  120: { title: 'À propos de Brainet', component: () => <Help view="about" />, states: figScreenStates(120, (st) => <Help view="about" state={st} />) },
  121: { title: 'Conditions d’utilisation', component: () => <Help view="terms" />, states: figScreenStates(121, (st) => <Help view="terms" state={st} />) },
  122: { title: 'Politique de confidentialité', component: () => <Help view="privacy" />, states: figScreenStates(122, (st) => <Help view="privacy" state={st} />) },
  123: { title: 'Déconnexion', component: () => <Account view="logout" />, states: figScreenStates(123, (st) => <Account view="logout" state={st} />) },
  124: { title: 'Avant de supprimer votre compte', component: () => <Account view="before-delete" />, states: figScreenStates(124, (st) => <Account view="before-delete" state={st} />) },
  125: { title: 'Suppression du compte', component: () => <Account view="delete" />, states: figScreenStates(125, (st) => <Account view="delete" state={st} />) },
  96: { title: 'Activité', component: () => <Profile view="activity" />, states: proStates('activity') },
}

/** États `?etat=` des écrans de création (W-060 → W-073). */
function createScreenStates(view: CreateView): Record<string, ComponentType> {
  return Object.fromEntries((createStates[view] ?? []).map((s) => [s, () => <Create view={view} state={s} />]))
}

function msgScreenStates(view: MessagesView) {
  return Object.fromEntries(Object.keys(msgStates[view] ?? {}).map((s) => [s, () => <Messages view={view} state={s} />]))
}

function grpScreenStates(view: GroupsView) {
  return Object.fromEntries(Object.keys(grpStates[view] ?? {}).map((s) => [s, () => <Groups view={view} state={s} />]))
}

function comScreenStates(view: CommunitiesView) {
  return Object.fromEntries(Object.keys(comStates[view] ?? {}).map((s) => [s, () => <Communities view={view} state={s} />]))
}

function feedStates(slugs: string[], Screen: ComponentType) {
  return Object.fromEntries(
    slugs.map((s) => [
      s,
      () => (
        <FeedStateContext.Provider value={s}>
          <Screen />
        </FeedStateContext.Provider>
      ),
    ]),
  )
}

function exploreStates(map: Record<string, string>, render: (state: string) => ReactElement) {
  return Object.fromEntries(Object.entries(map).map(([slug, st]) => [slug, () => render(st)]))
}

function combineScreenStates(view: CombineView) {
  return Object.fromEntries((combineStates[view] ?? []).map((st) => [st, () => <Combine view={view} state={st} />]))
}

/** États Favoris ; H01 → H04 = écrans de lecture d’origine (17, 32, 86, 87). */
function favScreenStates(view: FavoritesView) {
  return Object.fromEntries(
    Object.entries(favStates[view]).map(([k, st]) => [
      k,
      st.screen
        ? () => {
            const C = screens[st.screen as number].component
            return <C />
          }
        : () => <Favorites view={view} state={k} />,
    ]),
  )
}

function refScreenStates(view: ReferralView) {
  return Object.fromEntries(Object.keys(refStates[view]).map((k) => [k, () => <Referral view={view} state={k} />]))
}

function proN(v: ProfileView) {
  return ({ me: 88, other: 89, contents: 90, followers: 91, following: 92, edit: 93, options: 94, hint: 95, activity: 96 } as Record<ProfileView, number>)[v]
}
function setN(v: SettingsView) {
  return ({ home: 97, personal: 98, security: 99, notifications: 100, privacy: 101, blocked: 102, appearance: 103, language: 104 } as Record<SettingsView, number>)[v]
}

function proStates(view: ProfileView) {
  return {
    ...Object.fromEntries(profileStates.map((s) => [s, () => <Profile view={view} state={s} />])),
    ...Object.fromEntries(Object.keys(variants[proN(view)] ?? {}).map((v) => [v, () => <Profile view={view} variant={v} />])),
  }
}

function setStates(view: SettingsView) {
  return {
    ...Object.fromEntries(profileStates.map((s) => [s, () => <Settings view={view} state={s} theme="dark" />])),
    ...Object.fromEntries(Object.keys(variants[setN(view)] ?? {}).map((v) => [v, () => <Settings view={view} variant={v} theme="dark" />])),
  }
}

function figScreenStates(n: number, render: (st: string) => ReactElement) {
  return Object.fromEntries(Object.keys(figStates[n] ?? {}).map((k) => [k, () => render(k)]))
}
