import type { ComponentType } from 'react'
import { HomeFeed } from './home/HomeFeed'

/**
 * Registre des écrans du Figma (W-001 → W-125).
 * Chaque écran porte son propre composant ; aucun écran ne retombe sur un autre.
 * Les écrans non encore livrés sont absents du registre (la page d’aperçu l’indique).
 */
export const screens: Record<number, { title: string; component: ComponentType }> = {
  13: { title: 'Fil d’actualité', component: HomeFeed },
}
