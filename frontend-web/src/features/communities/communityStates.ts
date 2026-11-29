/** États (chargement, erreur, vide) des Communautés — `?etat=<slug>`. */
export type ComMessage = { text: string; action?: string; w?: number }

export type ComState = {
  /** Remplace tout le corps : ligne d’état + action, ou squelette (4 rangées). */
  only?: ComMessage | 'loading'
  /** Ligne d’état « État vide / Erreur » + action à la place des résultats. */
  message?: ComMessage
  /** Squelette à la place des résultats (nombre de rangées). */
  skeleton?: number
  /** Onglet sélectionné et recherche (W-053). */
  tab?: 'Mes communautés' | 'Découvrir'
  query?: string
  /** W-054 : identifiant indisponible, aperçu (étape 4) en création / en échec. */
  idTaken?: boolean
  preview?: 'loading' | 'error'
  /** W-056 : rôle sans droit de publier. */
  noPublish?: boolean
  /** W-057 : demande d’adhésion en traitement / en échec. */
  request?: 'loading' | 'error'
  /** W-058 : enregistrement ; dialogue sensible. */
  save?: 'idle' | 'loading' | 'error'
  danger?: { kind: 'transfer' | 'archive' | 'delete'; status: 'loading' | 'error' }
  /** W-059 : départ en cours / en échec, adhésion sur demande. */
  leave?: 'loading' | 'error'
  onRequest?: boolean
  /** Variantes G (planches Figma W-053 → W-059). W-054 : étape, identifiant vérifié, validation, création réussie, abandon. */
  step?: 0 | 1 | 2 | 3
  idOk?: boolean
  validate?: boolean
  created?: boolean
  discard?: boolean
  /** W-055 / W-059 : mode d’adhésion affiché sur la présentation publique. */
  access?: 'open' | 'request' | 'pending' | 'invite'
  /** W-056 : publication épinglée, lecture seule. */
  pinned?: boolean
  readOnly?: boolean
  /** W-057 : rôle de la personne connectée et panneau ouvert. */
  role?: 'Responsable' | 'Modérateur' | 'Membre'
  panel?: 'moderators' | 'requests' | 'accepted' | 'refused' | 'reports' | 'exclude'
  /** W-058 : enregistré, page Règles / Rôles, confirmation ouverte, action terminée. */
  saved?: boolean
  page?: 'rules' | 'roles'
  confirm?: 'transfer' | 'archive' | 'delete'
  done?: 'transfer' | 'archive' | 'delete'
  /** W-059 : le responsable ne peut pas partir ; départ confirmé. */
  ownerBlocked?: boolean
  left?: boolean
}

const back = (text: string, action = 'Retour aux communautés'): ComState => ({ only: { text, action, w: 240 } })

export const comStates: Record<string, Record<string, ComState>> = {
  mine: {
    'etat-vide-decouverte-aucun-resultat': { tab: 'Découvrir', query: 'Noémie', message: { text: 'Aucun résultat pour « Noémie ».', action: 'Effacer la recherche', w: 210 } },
    'etat-vide-mes-communautes-aucune-communaute-rejointe': { message: { text: 'Vous n’avez pas encore rejoint de communauté.', action: 'Découvrir les communautés', w: 260 } },
    'chargement-decouverte': { tab: 'Découvrir', skeleton: 4 },
    'erreur-decouverte': { tab: 'Découvrir', message: { text: 'Impossible de charger les communautés.', action: 'Réessayer', w: 180 } },
    decouverte: { tab: 'Découvrir' },
    'g-mes-communautes': {},
    'g-decouverte': { tab: 'Découvrir' },
    'decouverte-recherche': { tab: 'Découvrir', query: 'océan' },
  },
  create: {
    'identite-identifiant-indisponible': { idTaken: true },
    'chargement-apercu-creation-en-cours': { preview: 'loading' },
    'erreur-apercu-echec': { preview: 'error' },
    visibilite: { step: 1 },
    regles: { step: 2 },
    apercu: { step: 3 },
    'identite-identifiant-disponible': { idOk: true },
    'identite-validation': { validate: true },
    'apercu-succes': { step: 3, created: true },
    'identite-modifications-non-enregistrees': { discard: true },
  },
  discover: {
    'chargement-ouverte': { only: 'loading' },
    'erreur-ouverte-indisponible': back('Cette communauté n’est pas disponible. Aucun contenu membre n’est affiché.'),
    'sur-demande': { access: 'request' },
    'demande-en-attente': { access: 'pending' },
    invitation: { access: 'invite' },
  },
  feed: {
    'etat-vide-fil': { message: { text: 'Aucune publication pour le moment.', action: 'Publier la première contribution', w: 280 } },
    'fil-aucun-droit-de-publier': { noPublish: true },
    'chargement-fil': { skeleton: 3 },
    'erreur-fil': { message: { text: 'Impossible de charger les publications.', action: 'Réessayer', w: 160 } },
    'fil-publication-epinglee': { pinned: true },
    'fil-lecture-seule': { readOnly: true },
  },
  info: {
    'chargement-responsable-acceptation-en-cours': { request: 'loading' },
    'erreur-responsable-echec-de-lacceptation': { request: 'error' },
    'chargement-responsable-refus-en-cours': { request: 'loading' },
    'erreur-responsable-echec-du-refus': { request: 'error' },
    'etat-vide-responsable-aucun-resultat': { query: 'Noémie', message: { text: 'Aucun membre trouvé pour « Noémie ».', action: 'Effacer la recherche', w: 210 } },
    'chargement-responsable': { only: 'loading' },
    'erreur-responsable-inaccessible': back('Vous n’avez plus accès à cette communauté.'),
    'responsable-moderateur': { role: 'Modérateur' },
    'responsable-moderateurs': { panel: 'moderators' },
    'responsable-membre': { role: 'Membre' },
    'responsable-demandes-dadhesion': { panel: 'requests' },
    'responsable-adhesion-acceptee': { panel: 'accepted' },
    'responsable-demande-refusee': { panel: 'refused' },
    'responsable-recherche-de-membres': { query: 'Léa' },
    'responsable-signalements': { panel: 'reports' },
    'responsable-confirmation-de-lexclusion': { panel: 'exclude' },
  },
  settings: {
    'modifications-aucun-changement': { save: 'idle' },
    'chargement-modifications-enregistrement': { save: 'loading' },
    'erreur-modifications-echec': { save: 'error' },
    'erreur-modifications-permissions-insuffisantes': back('Accès refusé aux paramètres de cette communauté.', 'Retour à la communauté'),
    'chargement-modifications-transfert-en-cours': { danger: { kind: 'transfer', status: 'loading' } },
    'erreur-modifications-echec-du-transfert': { danger: { kind: 'transfer', status: 'error' } },
    'chargement-modifications-archivage-en-cours': { danger: { kind: 'archive', status: 'loading' } },
    'erreur-modifications-echec-de-larchivage': { danger: { kind: 'archive', status: 'error' } },
    'chargement-modifications-suppression-en-cours': { danger: { kind: 'delete', status: 'loading' } },
    'erreur-modifications-echec-de-la-suppression': { danger: { kind: 'delete', status: 'error' } },
    'modifications-succes': { saved: true },
    'modifications-modifications-non-enregistrees': { discard: true },
    'modifications-regles': { page: 'rules' },
    'modifications-roles': { page: 'roles' },
    'modifications-confirmer-le-transfert': { confirm: 'transfer' },
    'modifications-responsabilite-transferee': { done: 'transfer' },
    'modifications-confirmer-larchivage': { confirm: 'archive' },
    'modifications-communaute-archivee': { done: 'archive' },
    'modifications-confirmer-la-suppression': { confirm: 'delete' },
    'modifications-communaute-supprimee': { done: 'delete' },
  },
  leave: {
    'chargement-ouverte-action-en-cours': { leave: 'loading' },
    'erreur-ouverte-echec': { leave: 'error' },
    'chargement-sur-demande-action-en-cours': { leave: 'loading', onRequest: true },
    'erreur-sur-demande-echec': { leave: 'error', onRequest: true },
    'sur-demande': { onRequest: true },
    'ouverte-depart-du-responsable-impossible': { ownerBlocked: true },
    'ouverte-succes': { left: true },
    'sur-demande-depart-du-responsable-impossible': { ownerBlocked: true, onRequest: true },
    'sur-demande-succes': { left: true, onRequest: true },
  },
}
