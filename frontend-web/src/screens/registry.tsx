import type { ComponentType } from 'react'
import { HomeFeed } from './home/HomeFeed'
import { PostDetail } from './home/PostDetail'
import { Explore } from './explore/Explore'
import { ExploreProfile } from './explore/ExploreProfile'
import { ExploreResults } from './explore/ExploreResults'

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
  13: { title: 'Fil d’actualité', component: HomeFeed },
  14: { title: 'Menu du logo', component: () => <HomeFeed overlay="logo-menu" /> },
  15: { title: 'Lecture du fil', component: () => <HomeFeed variant="reading" /> },
  16: { title: 'Visionneuse photo et vidéo', component: () => <HomeFeed overlay="viewer" /> },
  17: { title: 'Détail d’une publication', component: PostDetail },
  18: { title: 'Commentaires', component: () => <HomeFeed overlay="comments" /> },
  19: { title: 'Réponses aux commentaires', component: () => <HomeFeed overlay="thread" /> },
  20: { title: 'Partager une publication', component: () => <HomeFeed overlay="share" /> },
  21: { title: 'Menu d’une publication', component: () => <HomeFeed overlay="post-menu" /> },
  22: { title: 'Modifier une publication', component: () => <HomeFeed overlay="edit" /> },
  23: { title: 'Supprimer une publication', component: () => <HomeFeed overlay="delete" /> },
  24: { title: 'Signaler un contenu', component: () => <HomeFeed overlay="report" /> },
  25: { title: 'Moments', component: () => <HomeFeed overlay="moments" /> },
  26: {
    title: 'Explorer',
    component: Explore,
    states: { saisie: () => <Explore initialMode="typing" initialQuery="océan" /> },
  },
  27: { title: 'Résultats · Publications', component: () => <ExploreResults query="océan" tab="publications" /> },
  28: { title: 'Résultats · Personnes', component: () => <ExploreResults query="océan" tab="personnes" /> },
  29: { title: 'Résultats · Communautés publiques', component: () => <ExploreResults query="océan" tab="communautes" /> },
  30: { title: 'Recherche sans résultat', component: () => <ExploreResults query="océan" tab="publications" empty /> },
  31: { title: 'Accès à un profil depuis la recherche', component: ExploreProfile },
}
