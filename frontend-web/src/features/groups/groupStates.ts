/** États (chargement, erreur, vide) des Groupes privés — `?etat=<slug>`. */
export type GrpIcon = 'lock' | 'info' | 'error'
export type GrpBlock = { icon: GrpIcon; title: string; text: string }

export type GrpState = {
  block?: GrpBlock
  /** Bouton principal sous le bloc (Réessayer, Retour aux groupes). */
  action?: string
  /** Valeur saisie dans la recherche. */
  query?: string
  /** Accès refusé : zone de contenu seule (sans liste). */
  denied?: boolean
  /** W-046 étape 2 (membres) : sélection, chargement, erreur. */
  members?: 'none' | 'loading' | 'error'
  /** W-047 : rôle sans droit d’écriture. */
  readOnly?: boolean
  /** W-049 : ajout en cours / échec partiel. */
  adding?: 'loading' | 'partial'
  /** Modale en cours (loading) ou en échec (error). */
  pending?: 'loading' | 'error'
  /** W-052 : variante « Retirer un membre ». */
  remove?: boolean
}

const denied = (text: string): GrpState => ({ denied: true, block: { icon: 'lock', title: 'Accès indisponible', text }, action: 'Retour aux groupes' })

export const grpStates: Record<string, Record<string, GrpState>> = {
  empty: {
    'etat-vide-aucun-resultat': { query: 'Montagne', block: { icon: 'lock', title: 'Aucun résultat', text: 'Essayez un autre nom.' } },
    'etat-vide-aucun-groupe': { block: { icon: 'lock', title: 'Aucun groupe privé', text: 'Créez votre premier groupe privé.' } },
    chargement: { block: { icon: 'info', title: 'Chargement des groupes…', text: 'Vos groupes vont bientôt apparaître.' } },
    erreur: { block: { icon: 'error', title: 'Impossible de charger les groupes', text: 'Vos données restent disponibles.' }, action: 'Réessayer' },
  },
  create: {
    'etat-vide-aucun-membre': { members: 'none' },
    'chargement-creation-en-cours': { members: 'loading' },
    'erreur-echec': { members: 'error' },
  },
  chat: {
    'etat-vide-aucun-message': { block: { icon: 'lock', title: 'La discussion commence ici', text: 'Envoyez le premier message au groupe.' } },
    'etat-vide-aucun-droit-decriture': { readOnly: true },
    'erreur-groupe-inaccessible': denied('Ce groupe n’est plus accessible.'),
  },
  info: {
    'etat-vide-aucun-resultat': { query: 'Zoé', block: { icon: 'lock', title: 'Aucun membre trouvé', text: 'Essayez un autre nom ou pseudo.' } },
    chargement: { block: { icon: 'info', title: 'Chargement des membres…', text: 'Veuillez patienter.' } },
    'erreur-groupe-inaccessible': denied('Ce groupe n’est plus accessible.'),
  },
  add: {
    'etat-vide-aucun-resultat': { query: 'Zoé', block: { icon: 'lock', title: 'Aucun résultat', text: 'Essayez un autre nom ou pseudo.' } },
    'chargement-ajout-en-cours': { adding: 'loading' },
    'erreur-echec-partiel': { adding: 'partial' },
  },
  invite: {
    'chargement-envoi': { pending: 'loading' },
    'erreur-echec': { pending: 'error' },
  },
  settings: {
    'chargement-enregistrement': { pending: 'loading' },
    'erreur-echec': { pending: 'error' },
    'erreur-permissions-insuffisantes': denied('Vous n’avez plus l’autorisation d’ouvrir ces paramètres.'),
  },
  leave: {
    'chargement-action-en-cours-quitter': { pending: 'loading' },
    'chargement-action-en-cours-retirer': { pending: 'loading', remove: true },
    'erreur-quitter': { pending: 'error' },
    'erreur-retirer': { pending: 'error', remove: true },
  },
}
