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
}

const back = (text: string, action = 'Retour aux communautés'): ComState => ({ only: { text, action, w: 240 } })

export const comStates: Record<string, Record<string, ComState>> = {
  mine: {
    'etat-vide-decouverte-aucun-resultat': { tab: 'Découvrir', query: 'Noémie', message: { text: 'Aucun résultat pour « Noémie ».', action: 'Effacer la recherche', w: 210 } },
    'etat-vide-mes-communautes-aucune-communaute-rejointe': { message: { text: 'Vous n’avez pas encore rejoint de communauté.', action: 'Découvrir les communautés', w: 260 } },
    'chargement-decouverte': { tab: 'Découvrir', skeleton: 4 },
    'erreur-decouverte': { tab: 'Découvrir', message: { text: 'Impossible de charger les communautés.', action: 'Réessayer', w: 180 } },
  },
  create: {
    'identite-identifiant-indisponible': { idTaken: true },
    'chargement-apercu-creation-en-cours': { preview: 'loading' },
    'erreur-apercu-echec': { preview: 'error' },
  },
  discover: {
    'chargement-ouverte': { only: 'loading' },
    'erreur-ouverte-indisponible': back('Cette communauté n’est pas disponible. Aucun contenu membre n’est affiché.'),
  },
  feed: {
    'etat-vide-fil': { message: { text: 'Aucune publication pour le moment.', action: 'Publier la première contribution', w: 280 } },
    'fil-aucun-droit-de-publier': { noPublish: true },
    'chargement-fil': { skeleton: 3 },
    'erreur-fil': { message: { text: 'Impossible de charger les publications.', action: 'Réessayer', w: 160 } },
  },
  info: {
    'chargement-responsable-acceptation-en-cours': { request: 'loading' },
    'erreur-responsable-echec-de-lacceptation': { request: 'error' },
    'chargement-responsable-refus-en-cours': { request: 'loading' },
    'erreur-responsable-echec-du-refus': { request: 'error' },
    'etat-vide-responsable-aucun-resultat': { query: 'Noémie', message: { text: 'Aucun membre trouvé pour « Noémie ».', action: 'Effacer la recherche', w: 210 } },
    'chargement-responsable': { only: 'loading' },
    'erreur-responsable-inaccessible': back('Vous n’avez plus accès à cette communauté.'),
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
  },
  leave: {
    'chargement-ouverte-action-en-cours': { leave: 'loading' },
    'erreur-ouverte-echec': { leave: 'error' },
    'chargement-sur-demande-action-en-cours': { leave: 'loading', onRequest: true },
    'erreur-sur-demande-echec': { leave: 'error', onRequest: true },
  },
}
