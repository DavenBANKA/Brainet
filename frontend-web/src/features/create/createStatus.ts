import type { CreateStatus } from './CreateShell'

const E = (title: string, text: string, size: 'sm' | 'md' = 'sm'): CreateStatus => ({ kind: 'error', title, text, size })
const C = (title: string, text: string, size: 'sm' | 'md' = 'sm'): CreateStatus => ({ kind: 'loading', title, text, size })
const I = (title: string, text: string, size: 'sm' | 'md' = 'sm'): CreateStatus => ({ kind: 'info', title, text, size })

/** Bandeaux d’état du Figma (W-060 → W-071), par écran puis par état (`?etat=`). */
export const statusOf: Record<string, Record<string, CreateStatus>> = {
  format: { chargement: C('Chargement des formats…', 'Vos brouillons restent conservés.'), erreur: E('Les formats sont indisponibles', 'Réessayez sans quitter votre création.') },
  gallery: { 'aucun-media': I('Choisissez vos médias', 'Déposez vos fichiers ou parcourez votre appareil.'), chargement: C('Importation des médias…', 'Préparation des miniatures ; sélection conservée.'), 'galerie-vide': I('Aucun média récent', 'Parcourez les fichiers de votre appareil.') },
  crop: { 'erreur-de-lecture': E('Cette vidéo ne peut pas être lue', 'Réessayez ou remplacez le fichier.') },
  compose: { 'legende-vide': I('Ajoutez une légende', 'La publication peut aussi être partagée sans légende.'), 'erreur-de-sauvegarde': E('Sauvegarde impossible', 'Le texte et les médias restent dans l’éditeur.') },
  mentions: { 'aucun-resultat': I('Aucune personne trouvée', 'Essayez un autre nom ou @pseudo.'), chargement: C('Recherche des personnes…', 'Sélections conservées.'), erreur: E('Recherche indisponible', 'Vos mentions restent conservées.') },
  hashtags: { 'aucun-resultat': I('Aucun hashtag trouvé', 'Créez un hashtag valide ou essayez un autre mot.'), chargement: C('Recherche des suggestions…', 'Sélections conservées.') },
  location: { 'aucun-resultat': I('Aucun lieu trouvé', 'Essayez une ville, région ou un autre nom.'), chargement: C('Recherche des lieux…', 'Localisation précédente conservée.'), erreur: E('Les lieux sont indisponibles', 'Réessayez ou continuez sans localisation.') },
  collaborators: { 'aucun-collaborateur': I('Aucun collaborateur sélectionné', 'Recherchez une personne à inviter.', 'md'), chargement: C('Recherche des collaborateurs…', 'Vos sélections restent conservées.', 'md'), erreur: E('Recherche indisponible', 'Réessayez sans perdre vos sélections.', 'md') },
  assist: { 'aucun-texte': I('Ajoutez du texte pour commencer', 'L’aide à la rédaction s’applique à votre texte.', 'md'), erreur: E('Génération impossible', 'Votre texte original reste inchangé.', 'md'), 'service-indisponible': E('L’aide à la rédaction est indisponible', 'Continuez à écrire sans assistance.', 'md') },
  memo: { erreur: E('Sauvegarde impossible', 'Votre texte reste conservé.', 'md'), chargement: C('Enregistrement du Mémo…', 'Votre texte reste conservé.', 'md') },
  reel: { erreur: E('Préparation du Reel impossible', 'Votre vidéo et votre légende restent conservées.', 'md') },
  moment: { erreur: E('Préparation du Moment impossible', 'Votre contenu reste conservé. Réessayez.', 'md') },
}

/** États disponibles par vue (pour le registre des écrans). */
export const createStates: Record<string, string[]> = {
  ...Object.fromEntries(Object.entries(statusOf).map(([k, v]) => [k, Object.keys(v)])),
  compose: [...Object.keys(statusOf.compose), 'chargement-enregistrement'],
  sending: ['72d-echec', '72e-echec-partiel-du-carrousel', '72f-hors-connexion', 'chargement'],
  abandon: ['echec-de-sauvegarde', 'aucun-changement', 'chargement'],
}

