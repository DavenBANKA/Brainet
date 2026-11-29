/** États (chargement, erreur, vide, hors ligne) du module Messages — `?etat=<slug>`. */
export type MsgBlock = { kind: 'plain' | 'alert'; title: string; text: string }

export type MsgState = {
  /** Bloc « État vide / Chargement / Erreur » à la place du contenu. */
  block?: MsgBlock
  /** Bouton « Réessayer » sous le bloc. */
  retry?: boolean
  /** Texte remplaçant les rangées de la colonne Conversations. */
  listNote?: string
  /** Valeur saisie dans la recherche. */
  query?: string
  /** Rangées squelettes (W-038). */
  skeleton?: boolean
  /** Ligne d’état au-dessus de la zone de rédaction (W-040). */
  notice?: { text: string; error?: boolean }
  /** Brouillon conservé avec photo jointe (W-040). */
  draft?: boolean
  /** Pièce jointe (W-041). */
  attach?: { note?: string; error?: boolean; progress?: number; send?: boolean; side?: string; location?: boolean; video?: boolean }
  /** Message vocal (W-042) : envoi en cours / échoué. */
  sending?: { error?: boolean }
  /** Dialogue dangereux (W-044). */
  dialog?: { title: string; text: string; confirm: string; error?: boolean; danger?: boolean }
  /** Média reçu ouvert dans Messages (W-043 document, vocal, localisation). */
  received?: { title: string; subtitle: string; progress?: boolean; back?: boolean; unsupported?: boolean }
}

const wait = 'Votre contenu sera disponible une fois l’opération terminée.'
const MIC = 'Aucun message n’a été envoyé. Vérifiez l’accès au microphone ou recommencez.'
const BLOCK = 'Cette personne ne pourra plus vous contacter directement.'
const UNBLOCK = 'Cette personne pourra de nouveau vous contacter selon vos paramètres de confidentialité.'
const DELETE = 'Elle sera retirée de votre liste. Cette action ne supprime pas nécessairement les messages chez l’autre personne.'
const retrySearch = 'Essayez à nouveau ou modifiez votre recherche.'

export const msgStates: Record<string, Record<string, MsgState>> = {
  hub: {
    'etat-vide-aucun-message': { block: { kind: 'plain', title: 'Aucun message pour le moment', text: 'Choisissez un espace ou commencez une conversation.' } },
    chargement: { block: { kind: 'plain', title: 'Chargement…', text: wait } },
    erreur: { block: { kind: 'plain', title: 'Impossible de charger vos messages', text: 'La connexion a échoué. Vos messages restent conservés.' }, retry: true },
    'hors-ligne': { block: { kind: 'plain', title: 'Vous êtes hors ligne', text: 'Vos échanges restent conservés. Reconnectez-vous pour continuer.' }, retry: true },
  },
  list: {
    'etat-vide-aucun-resultat': { listNote: 'Aucune conversation affichée', query: 'Ama', block: { kind: 'plain', title: 'Aucun résultat', text: 'Essayez un autre nom ou pseudo.' } },
    'etat-vide-aucune-conversation': { listNote: 'Aucune conversation affichée', block: { kind: 'plain', title: 'Aucune conversation', text: 'Échangez directement avec vos contacts.' } },
    chargement: { listNote: 'Chargement…', skeleton: true },
    erreur: { listNote: 'Aucune conversation affichée', block: { kind: 'alert', title: 'Impossible de charger les conversations', text: 'Réessayez sans perdre vos échanges.' }, retry: true },
  },
  new: {
    'etat-vide-aucun-resultat': { query: 'Ama', block: { kind: 'plain', title: 'Aucune personne trouvée', text: retrySearch } },
    chargement: { block: { kind: 'plain', title: 'Recherche en cours…', text: retrySearch } },
    'erreur-inaccessible': { block: { kind: 'plain', title: 'Personne inaccessible', text: 'Vous ne pouvez pas sélectionner cette personne.' } },
    erreur: { block: { kind: 'alert', title: 'La recherche a échoué', text: retrySearch }, retry: true },
  },
  chat: {
    'etat-vide-vide': { block: { kind: 'plain', title: 'Commencez la conversation', text: 'Envoyez un premier message à Ama Mensah.' } },
    'chargement-en-attente': { notice: { text: '◷ Message en attente · brouillon conservé' }, draft: true },
    'erreur-echec': { notice: { text: '! Échec de l’envoi · photo et texte conservés', error: true }, draft: true, retry: true },
    'chargement-ancien': { notice: { text: '◷ Chargement des messages précédents…' } },
    'erreur-inaccessible': { listNote: 'Aucun aperçu accessible', block: { kind: 'alert', title: 'Accès indisponible', text: 'Cette conversation n’est pas accessible. Aucun historique ni média n’est affiché.' } },
    'hors-ligne': { notice: { text: '! Hors ligne · votre brouillon est conservé' }, draft: true },
  },
  attachment: {
    'erreur-localisation-permission-refusee': { attach: { location: true }, block: { kind: 'alert', title: 'Localisation refusée', text: 'Recherchez un lieu sans accéder à votre position.' } },
    'erreur-image-trop-volumineux': { attach: { note: '! Fichier trop volumineux. Choisissez un autre fichier.', error: true, send: false } },
    'erreur-image-format-non-pris-en-charge': { attach: { note: '! Format non pris en charge', error: true, send: false } },
    'chargement-image-preparation': { attach: { note: 'Préparation du fichier…', progress: 226, send: false, side: 'Annuler' } },
    'chargement-image-televersement': { attach: { note: 'Téléversement en cours · 42 %', progress: 226, send: false, side: 'Annuler' } },
    'etat-vide-image-annule': { attach: { note: 'Envoi annulé · sélection conservée' } },
    'erreur-image-echec': { attach: { note: '! Échec de l’envoi · fichier conservé', error: true, side: 'Réessayer' } },
    'chargement-video-preparation-video': { attach: { video: true } },
  },
  voice: {
    'chargement-envoi': { sending: {} },
    'erreur-autorisation-du-microphone-refuse': { block: { kind: 'alert', title: 'Accès au microphone refusé', text: MIC } },
    'erreur-autorisation-du-microphone-microphone-indisponible': { block: { kind: 'alert', title: 'Microphone indisponible', text: MIC } },
    'etat-vide-autorisation-du-microphone-aucun-son': { block: { kind: 'alert', title: 'Aucun son détecté', text: MIC } },
    'etat-vide-autorisation-du-microphone-annule': { block: { kind: 'alert', title: 'Enregistrement annulé', text: MIC } },
    'erreur-envoi-echec': { sending: { error: true } },
  },
  menu: {
    'chargement-bloquer-en-attente': { dialog: { title: 'Bloquer @amam ?', text: BLOCK, confirm: 'Bloquer' } },
    'erreur-bloquer-echec': { dialog: { title: 'Bloquer @amam ?', text: BLOCK, confirm: 'Bloquer', error: true } },
    'chargement-debloquer-en-attente': { dialog: { title: 'Débloquer @amam ?', text: UNBLOCK, confirm: 'Débloquer' } },
    'erreur-debloquer-echec': { dialog: { title: 'Débloquer @amam ?', text: UNBLOCK, confirm: 'Débloquer', error: true } },
    'chargement-supprimer-en-attente': { dialog: { title: 'Supprimer cette conversation ?', text: DELETE, confirm: 'Supprimer', danger: true } },
    'erreur-supprimer-echec': { dialog: { title: 'Supprimer cette conversation ?', text: DELETE, confirm: 'Supprimer', danger: true, error: true } },
  },
}

const receivedTitles: Record<string, string> = { document: 'Document reçu', vocal: 'Message vocal reçu', localisation: 'Localisation reçue' }
const PRIVATE = 'Le contenu privé n’est pas affiché. Revenez à la conversation ou réessayez.'

/** W-043 : états d’un média reçu (`chargement-document-chargement`, `erreur-vocal-indisponible`…). */
function receivedStates(): Record<string, MsgState> {
  const out: Record<string, MsgState> = {}
  for (const kind of Object.keys(receivedTitles)) {
    const title = receivedTitles[kind]
    const subtitle = 'Ama Mensah · 5 octobre 2026'
    out[`chargement-${kind}-chargement`] = { received: { title, subtitle, progress: true }, block: { kind: 'plain', title: 'Chargement…', text: wait } }
    out[`chargement-${kind}-telechargement`] = { received: { title, subtitle, progress: true }, block: { kind: 'plain', title: 'Téléchargement en cours…', text: wait } }
    out[`erreur-${kind}-indisponible`] = { received: { title, subtitle: 'Contenu indisponible · retour à la conversation', back: true }, block: { kind: 'alert', title: 'Contenu indisponible', text: PRIVATE } }
    out[`erreur-${kind}-erreur`] = { received: { title, subtitle, back: true }, block: { kind: 'alert', title: 'Lecture impossible', text: PRIVATE } }
  }
  out['erreur-document-format-non-pris-en-charge'] = { received: { title: receivedTitles.document, subtitle: 'Ama Mensah · 5 octobre 2026', unsupported: true } }
  return out
}

msgStates.received = receivedStates()

/** W-043 : états de la visionneuse plein écran (image, vidéo). */
export const viewerStates: Record<string, { title: string; progress?: boolean; retry?: boolean }> = {}
for (const kind of ['image', 'video']) {
  viewerStates[`chargement-${kind}-chargement`] = { title: 'Chargement du média…' }
  viewerStates[`chargement-${kind}-telechargement`] = { title: 'Téléchargement en cours…', progress: true }
  viewerStates[`erreur-${kind}-indisponible`] = { title: 'Média indisponible' }
  viewerStates[`erreur-${kind}-erreur`] = { title: '! Impossible de lire ce média', retry: true }
}
