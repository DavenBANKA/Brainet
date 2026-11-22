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

/** Panneaux centrés qui remplacent l’écran (W-078, W-082, W-085, W-086). */
export const combinePanels: Record<string, Record<string, Panel>> = {
  added: {
    sauvegarde: { kind: 'loading', title: 'Enregistrement de la partie…', text: 'Médias et texte conservés.', bar: true, actions: [{ label: 'Ajouter une autre partie', primary: true }, { label: 'Organiser le Combiné' }, { label: 'Terminer plus tard' }] },
    echec: { kind: 'error', title: 'La partie n’a pas pu être ajoutée', text: 'Son texte et ses médias restent dans l’éditeur.', actions: [{ label: 'Réessayer', primary: true }, { label: 'Revenir à la partie' }, { label: 'Enregistrer comme brouillon' }] },
  },
  remove: {
    'action-en-cours': { kind: 'loading', title: 'Retrait de la partie…', text: 'Le brouillon reste conservé.', progress: true, bordered: true, actions: [{ label: 'Annuler si encore possible', primary: true }] },
    echec: { kind: 'error', title: 'La partie n’a pas pu être retirée', text: 'Elle est toujours présente dans votre Combiné.', bordered: true, actions: [{ label: 'Réessayer', primary: true }, { label: 'Modifier' }, { label: 'Enregistrer comme brouillon' }] },
  },
  publish: {
    preparation: { kind: 'loading', title: 'Préparation du Combiné…', text: 'Vérification des parties · Préparation des médias · Création de la couverture · Assemblage · Publication', progress: true, actions: [{ label: 'Annuler si encore possible', primary: true }] },
    televersement: { kind: 'loading', title: 'Téléversement · 64 %', text: 'Partie 3 sur 6 · Vidéo · 64 %\nPhoto de la partie 1 · Terminée\nCouverture · En attente', progress: true, fill: 358, actions: [{ label: 'Annuler si encore possible', primary: true }] },
    echec: { kind: 'error', title: 'Le Combiné n’a pas pu être publié', text: 'Préparation des médias · Partie 3 sur 6 · Vidéo incompatible\nAucune partie n’a été publiée. Tout reste en brouillon.', actions: [{ label: 'Réessayer', primary: true }, { label: 'Modifier' }, { label: 'Enregistrer comme brouillon' }] },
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
  const kind = combineStatus[view]?.[state]?.kind ?? combinePanels[view]?.[state]?.kind
  if (kind === 'loading') return 'Sauvegarde en cours…'
  if (kind === 'error') return 'Brouillon conservé · Action requise'
  return undefined
}

/** États où l’action principale de l’en-tête est désactivée. */
export const combineDisabled = new Set(['post:limite-atteinte', 'memo:limite-atteinte', 'organize:limite-atteinte', 'preview:media-en-preparation'])

export const combineStates: Record<string, string[]> = Object.fromEntries(
  ['intro', 'add', 'post', 'memo', 'added', 'organize', 'edit', 'reorder', 'remove', 'cover', 'preview', 'publish', 'read', 'part'].map((v) => [
    v,
    [...Object.keys(combineStatus[v] ?? {}), ...Object.keys(combinePanels[v] ?? {})],
  ]),
)
