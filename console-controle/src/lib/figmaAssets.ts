/**
 * Icônes et logo du Figma intégrés au paquet JS (data URI) : aucune requête réseau,
 * donc aucun chargement visible un à un des icônes ou du logo.
 */
const files = import.meta.glob('../assets/figma/*', { eager: true, import: 'default', query: '?inline' }) as Record<string, string>

export function figmaAsset(file: string): string {
  return files[`../assets/figma/${file}`] ?? ''
}

export const LOGO = figmaAsset('logo-officiel.png')
