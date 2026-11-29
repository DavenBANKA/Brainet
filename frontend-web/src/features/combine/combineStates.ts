import { coastImage } from '../../data/combine'
import type { CreateStatePanel, CreateStatus } from '../create/CreateShell'

type Panel = Parameters<typeof CreateStatePanel>[0]

const C = (title: string, text: string, bar: 'bar' | 'track' = 'bar'): CreateStatus => ({ kind: 'loading', title, text, size: 'md', bar })
const E = (title: string, text: string, third?: string): CreateStatus => ({ kind: 'error', title, text, size: 'md', third })
const I = (title: string, text: string): CreateStatus => ({ kind: 'info', title, text, size: 'md' })
const back = 'Retour'

/** Bandeaux d’état du Combiné (W-074 → W-087), par vue puis par `?etat=`. */
export const combineStatus: Record<string, Record<string, CreateStatus>> = {
  intro: { chargement: C('Chargement du Combiné…', 'Le brouillon reste conservé.'), erreur: E('Le Combiné n’est pas disponible', 'Réessayez ; le contenu du brouillon est conservé.') },
  add: { chargement: C('Chargement du Combiné…', 'Le brouillon reste conservé.'), erreur: E('Le Combiné n’est pas disponible', 'Réessayez ; le contenu du brouillon est conservé.') },
  post: {
    preparation: C('Préparation du média…', 'Le média et la légende sont conservés.'),
    erreur: E('Le média n’a pas pu être préparé', 'Réessayez ou remplacez-le ; la légende est conservée.'),
    'limite-atteinte': E('Limite de médias atteinte', 'Retirez un média avant d’en ajouter un autre.'),
  },
  memo: {
    'limite-atteinte': E('Le Mémo dépasse la limite autorisée', 'Raccourcissez le texte avant d’ajouter la partie.'),
    erreur: E('Sauvegarde impossible', 'Le texte reste dans l’éditeur.'),
    chargement: C('Chargement du Combiné…', 'Le brouillon reste conservé.'),
  },
  organize: {
    'limite-atteinte': E('Limite de parties atteinte', 'Modifiez ou retirez une partie avant d’en ajouter une autre.'),
    sauvegarde: C('Enregistrement du nouvel ordre…', 'Couverture et parties conservées.'),
    erreur: E('Enregistrement impossible', 'L’ordre précédent et le contenu sont conservés.'),
  },
  edit: {
    enregistrement: C('Enregistrement des modifications…', 'La partie reste à la même position.'),
    echec: E('La partie n’a pas pu être enregistrée', 'Les modifications restent dans l’éditeur.'),
  },
  reorder: {
    sauvegarde: C('Enregistrement de l’ordre…', 'Votre contenu reste conservé.', 'track'),
    'echec-avec-restauration': E('Le nouvel ordre n’a pas pu être enregistré', 'L’ordre précédent a été restauré.', back),
  },
  cover: {
    'titre-trop-long': E('Le titre dépasse la limite autorisée', 'Raccourcissez le titre général, sans modifier les titres de parties.', back),
    'erreur-de-media': E('La couverture ne peut pas être utilisée', 'Choisissez une autre image ; le titre et la présentation sont conservés.', back),
    chargement: C('Chargement en cours…', 'Le contenu reste conservé.', 'track'),
  },
  preview: {
    'media-en-preparation': C('Un média est encore en préparation', 'Partie 4 · Vidéo · Attendez la fin de la préparation.', 'track'),
    'erreur-dans-une-partie': E('La vidéo de la partie 4 doit être préparée de nouveau.', 'Votre Combiné reste en brouillon. Aucune partie n’est publiée.', back),
  },
  read: {
    'partie-indisponible': I('La partie 2 n’est plus disponible', 'Les autres parties du Combiné restent accessibles.'),
    chargement: C('Chargement du Combiné…', 'Préparation du sommaire et des médias.', 'track'),
    erreur: E('Le Combiné n’a pas pu être chargé', 'Réessayez ou revenez à l’accueil.', back),
  },
  part: {
    'partie-indisponible': I('Cette partie n’est pas disponible', 'Vous pouvez revenir au Combiné ou ouvrir une autre partie.'),
    chargement: C('Chargement en cours…', 'Le contenu reste conservé.', 'track'),
    erreur: E('Cette action n’a pas abouti', 'Réessayez sans perdre le contenu.', back),
  },
}


/** Variantes (exemples, contenus, succès) : bandeau d’information md. */
export const combineInfo: Record<string, Record<string, CreateStatus>> = {
  intro: {
    'premiere-creation': I('Créez votre premier Combiné', 'Mélangez Posts et Mémos dans un contenu unique.'),
    'exemple': I('Un récit en trois parties', 'Partie 1 · Post / Partie 2 · Mémo / Partie 3 · Post'),
  },
  add: {
    'premiere-partie': I('Ajouter votre première partie', 'Choisissez Post ou Mémo. Deux parties sont nécessaires avant publication.'),
    'parties-existantes': I('Ajouter une partie', 'Votre Combiné contient 3 parties.'),
  },
  post: {
    'photo': I('Partie Post · Photo', 'Cadrage indépendant · Original conservé'),
    'video': I('Partie Post · Vidéo', 'Lecture / Pause · Couverture · Son activé'),
    'carrousel': I('Partie Post · Carrousel', '3 médias · Réordonner · Retirer · Cadrage indépendant'),
    'sans-legende': I('Votre Post est prêt', 'Vous pouvez ajouter cette partie sans légende.'),
    'avec-legende': I('Légende de la partie', 'Cette légende est distincte de la présentation générale.'),
  },
  memo: {
    'court': I('Mémo court', 'Une idée dans votre Combiné.'),
    'long': I('Mémo long', 'Le texte se poursuit dans l’éditeur.'),
    'avec-titre': I('Titre de partie ajouté', 'Distinct du titre général du Combiné.'),
    'sans-titre': I('Mémo sans titre', 'Le titre de cette partie est facultatif.'),
    'citation': I('Citation dans le Mémo', 'Mise en forme légère.'),
    'liste': I('Liste dans le Mémo', 'Éléments lisibles et ordonnés.'),
    'brouillon': I('Brouillon enregistré', 'Texte, titre et position conservés.'),
  },
  organize: {
    'deux-parties': I('Votre Combiné · 2 parties', 'Le minimum requis pour publication est atteint.'),
    'plusieurs-parties': I('Votre Combiné · 5 parties', 'Réorganisez les parties à tout moment.'),
    'posts-et-memos': I('Posts et Mémos réunis', 'Chaque partie conserve son identité.'),
    'posts-uniquement': I('Votre Combiné · Posts', 'Chaque Post est une partie, distincte d’un carrousel.'),
    'memos-uniquement': I('Votre Combiné · Mémos', 'Un récit composé de parties textuelles distinctes.'),
  },
  edit: {
    'aucun-changement': I('Partie 2 · Aucun changement', 'Sa position dans le Combiné est conservée.'),
    'modification-post': I('Modifier la partie 2 · Post', 'Médias, légende et options de cette partie.'),
    'modification-memo': I('Modifier la partie 2 · Mémo', 'Titre, texte et mise en forme de cette partie.'),
    'succes': I('Partie mise à jour', 'Retour à l’assemblage · Position conservée'),
  },
  reorder: {
    'avant': I('Ordre actuel', 'Déplacez une partie ou utilisez Monter / Descendre.'),
    'deplacement': I('Partie en cours de déplacement', 'Relâchez pour la placer. Défilement automatique à prévoir.'),
    'nouvel-ordre': I('Nouvel ordre prêt', 'Les numéros des parties ont été actualisés.'),
  },
  cover: {
    'sans-couverture': I('Choisissez une couverture', 'La couverture représente l’ensemble du Combiné.'),
    'couverture-choisie': I('Couverture choisie', 'Vérifiez le cadrage et l’aperçu dans le fil.'),
    'titre-vide': I('Ajoutez un titre général', 'Le titre du Combiné est obligatoire.'),
    'presentation': I('Présentation générale', 'Distincte des légendes des Posts et des textes des Mémos.'),
    'collaborateurs': I('Collaborateurs du Combiné', 'Ama Mensah · Confirmé\nNora Legrand · Invitation en attente, non coauteur'),
  },
  preview: {
    'complet': I('Votre Combiné est prêt', 'Toutes les parties sont prêtes. Publication en une seule fois.'),
    'information-manquante': I('Le titre général est manquant', 'Ajoutez un titre avant de publier.'),
    'collaborateur-en-attente': I('Invitation en attente', 'Nora Legrand n’est pas encore coauteur. Ama Mensah est confirmé.'),
  },
  read: {
    'posts-et-memos': I('Un récit de Posts et Mémos', 'Parties ordonnées, reliées dans une publication unique.'),
    'posts-uniquement': I('Combiné de Posts', 'Chaque partie reste distincte d’un carrousel.'),
    'memos-uniquement': I('Combiné de Mémos', 'Trois idées reliées, chacune avec son titre et son texte.'),
    'video': I('Partie 1 · Vidéo', 'Lecture / Pause · Sous-titres disponibles'),
    'long-combine': I('Lecture en cours · Partie 2 sur 3', 'Sommaire et progression suivent la partie active.'),
    'commentaires-desactives': I('Commentaires désactivés', 'Les actions de partage et d’enregistrement restent disponibles.'),
  },
  part: {
    'photo': I('Partie 3 sur 7 · Post', 'Photo et légende complètes.'),
    'video': I('Partie 3 sur 7 · Post', 'Lecture / Pause · Sous-titres · Son activé'),
    'carrousel': I('Partie 3 sur 7 · Post', 'Média 2 sur 5 · Précédent · Suivant'),
    'memo': I('Partie 3 sur 7 · Mémo', 'Texte complet, titre et mise en forme légère.'),
    'commentaires': I('Commentaires de cette partie', 'Nora Legrand · Merci pour ce regard sur le rivage.\nVoir les commentaires généraux'),
    'premiere-partie': I('Partie 1 sur 7', 'Début du Combiné · Partie précédente indisponible'),
    'derniere-partie': I('Partie 7 sur 7', 'Fin du Combiné · Partie suivante indisponible'),
  },
}

const addedPanel = (text: string): Panel => ({ kind: 'info', title: 'Partie ajoutée à votre Combiné', thumb: coastImage, largeThumb: true, text, actions: [{ label: 'Ajouter une autre partie', primary: true }, { label: 'Organiser le Combiné' }, { label: 'Terminer plus tard' }] })

/** Panneaux centrés qui remplacent l’écran (W-078, W-082, W-085, W-086). */
export const combinePanels: Record<string, Record<string, Panel>> = {
  added: {
    'premiere-partie': addedPanel('Partie 1 · Post · Ajoutez une deuxième partie avant publication.'),
    'plusieurs-parties': addedPanel('Partie 3 · Post · Position conservée'),
    succes: addedPanel('Brouillon enregistré · La partie est prête.'),
    sauvegarde: { kind: 'loading', title: 'Enregistrement de la partie…', text: 'Médias et texte conservés.', bar: true, actions: [{ label: 'Ajouter une autre partie', primary: true }, { label: 'Organiser le Combiné' }, { label: 'Terminer plus tard' }] },
    echec: { kind: 'error', title: 'La partie n’a pas pu être ajoutée', text: 'Son texte et ses médias restent dans l’éditeur.', actions: [{ label: 'Réessayer', primary: true }, { label: 'Revenir à la partie' }, { label: 'Enregistrer comme brouillon' }] },
  },
  remove: {
    confirmation: { kind: 'info', title: 'Retirer cette partie ?', thumb: coastImage, largeThumb: true, text: 'Partie 3 · Post · Les voix du rivage\nElle sera retirée de ce Combiné.', bordered: true, actions: [{ label: 'Annuler', primary: true }, { label: 'Retirer', danger: true }] },
    'une-seule-partie-restante': { kind: 'info', title: 'Retirer cette partie ?', thumb: coastImage, largeThumb: true, text: 'Un Combiné doit contenir au moins deux parties avant sa publication.', bordered: true, actions: [{ label: 'Annuler', primary: true }, { label: 'Retirer', danger: true }] },
    succes: { kind: 'info', title: 'Partie retirée', thumb: coastImage, largeThumb: true, text: 'Vous pouvez annuler ce retrait.', bordered: true, actions: [{ label: 'Annuler le retrait', primary: true }, { label: 'Retour au Combiné' }] },
    'action-en-cours': { kind: 'loading', title: 'Retrait de la partie…', text: 'Le brouillon reste conservé.', progress: true, bordered: true, actions: [{ label: 'Annuler si encore possible', primary: true }] },
    echec: { kind: 'error', title: 'La partie n’a pas pu être retirée', text: 'Elle est toujours présente dans votre Combiné.', bordered: true, actions: [{ label: 'Réessayer', primary: true }, { label: 'Modifier' }, { label: 'Enregistrer comme brouillon' }] },
  },
  edit: {
    'quitter-avec-modifications': { kind: 'info', title: 'Quitter sans enregistrer ?', text: 'Les modifications de cette partie ne sont pas encore enregistrées.', actions: [{ label: 'Continuer à modifier', primary: true }, { label: 'Enregistrer' }, { label: 'Quitter sans enregistrer' }] },
  },
  publish: {
    succes: { kind: 'info', title: 'Votre Combiné est publié', text: 'Toutes ses parties sont maintenant réunies dans une seule publication.', actions: [{ label: 'Voir le Combiné', primary: true }, { label: 'Retour à l’accueil' }, { label: 'Partager' }] },
    preparation: { kind: 'loading', title: 'Préparation du Combiné…', text: 'Vérification des parties · Préparation des médias · Création de la couverture · Assemblage · Publication', progress: true, actions: [{ label: 'Annuler si encore possible', primary: true }] },
    televersement: { kind: 'loading', title: 'Téléversement · 64 %', text: 'Partie 3 sur 6 · Vidéo · 64 %\nPhoto de la partie 1 · Terminée\nCouverture · En attente', progress: true, fill: 358, actions: [{ label: 'Annuler si encore possible', primary: true }] },
    echec: { kind: 'error', title: 'Le Combiné n’a pas pu être publié', text: 'Préparation des médias · Partie 3 sur 6 · Vidéo incompatible\nAucune partie n’a été publiée. Tout reste en brouillon.', actions: [{ label: 'Réessayer', primary: true }, { label: 'Modifier' }, { label: 'Enregistrer comme brouillon' }] },
  },
  part: {
    partage: { kind: 'info', title: 'Que souhaitez-vous partager ?', text: 'Choisissez la partie ou l’ensemble du Combiné.', bordered: true, actions: [{ label: 'Partager cette partie', primary: true }, { label: 'Partager le Combiné complet' }, { label: 'Copier le lien' }] },
    favori: { kind: 'info', title: 'Que souhaitez-vous enregistrer ?', text: 'Choisissez la partie ou l’ensemble du Combiné.', bordered: true, actions: [{ label: 'Enregistrer cette partie', primary: true }, { label: 'Enregistrer le Combiné complet' }] },
  },
  read: {
    'combine-indisponible': { kind: 'info', title: 'Ce Combiné n’est pas disponible', text: 'Il a pu être retiré ou sa visibilité modifiée.', actions: [{ label: 'Retour à l’accueil', primary: true }] },
  },
}

/** Libellé d’état de l’en-tête (les vues de lecture gardent la date). */
export function combineSaved(view: string, state?: string): string | undefined {
  if (!state) return undefined
  if (view === 'read' || view === 'part') return '5 octobre 2026'
  if (view === 'publish' && state === 'televersement') return 'Brouillon enregistré · 11:42'
  const kind = combineStatus[view]?.[state]?.kind ?? combineInfo[view]?.[state]?.kind ?? combinePanels[view]?.[state]?.kind
  if (kind === 'loading') return 'Sauvegarde en cours…'
  if (kind === 'error') return 'Brouillon conservé · Action requise'
  return undefined
}

/** États où l’action principale de l’en-tête est désactivée. */
export const combineDisabled = new Set(['cover:titre-vide', 'preview:information-manquante', 'cover:titre-trop-long', 'post:limite-atteinte', 'memo:limite-atteinte', 'organize:limite-atteinte', 'preview:media-en-preparation'])

export const combineStates: Record<string, string[]> = Object.fromEntries(
  ['intro', 'add', 'post', 'memo', 'added', 'organize', 'edit', 'reorder', 'remove', 'cover', 'preview', 'publish', 'read', 'part'].map((v) => [
    v,
    [...Object.keys(combineStatus[v] ?? {}), ...Object.keys(combineInfo[v] ?? {}), ...Object.keys(combinePanels[v] ?? {})],
  ]),
)
