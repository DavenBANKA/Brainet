/**
 * NTN côté web : médias à la bonne taille et aperçus BlurHash.
 *
 * - Images : variante de largeur adaptée (320/480/720/1080) au lieu de l'original
 *   1600 px. Si le serveur l'a déjà produite, son URL arrive dans `ntn_media` ;
 *   sinon `/api/media/v` la produit une fois et redirige vers R2.
 * - Vidéos : rendu 360p quand le navigateur signale une connexion lente ou
 *   l'économie de données (Network Information API), l'original sinon.
 * - BlurHash : ≈ 28 caractères décodés localement en fond flou pendant le chargement.
 */
import { API_URL } from './api'

export type MediaNtn = { b?: string; w?: Record<string, string>; h?: Record<string, string> }
type AvecMedias = { ntn_media?: Record<string, MediaNtn> | null }

const LARGEURS = [320, 480, 720, 1080]

type Connexion = { saveData?: boolean; effectiveType?: string }
function connexion(): Connexion | undefined {
  return typeof navigator === 'undefined' ? undefined : (navigator as Navigator & { connection?: Connexion }).connection
}

/** Le navigateur demande d'économiser les données, ou la connexion est lente. */
export function donneesEconomes(): boolean {
  const c = connexion()
  return Boolean(c?.saveData) || ['slow-2g', '2g', '3g'].includes(c?.effectiveType || '')
}

/** Seuls nos médias publics (R2, /uploads) ont des variantes. */
export function variable(url: string): boolean {
  return /^\/uploads\//.test(url) || (/^https:\/\//.test(url) && (url.includes('.r2.dev/') || url.includes('/uploads/')))
}

function baseApi(): string {
  return API_URL.replace(/\/api\/?$/, '')
}

/** Largeur permise la plus proche d'une cible en pixels (densité plafonnée à 2). */
export function largeurPour(cssPx: number, dpr = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1): number {
  const cible = donneesEconomes() ? Math.min(cssPx * Math.min(dpr, 2), 480) : cssPx * Math.min(dpr, 2)
  return LARGEURS.reduce((m, w) => (Math.abs(w - cible) < Math.abs(m - cible) ? w : m), LARGEURS[0])
}

export function imageDiffusion(url: string | undefined, post?: AvecMedias | null, cssPx = 600): string | undefined {
  if (!url || !variable(url)) return url
  const w = largeurPour(cssPx)
  const connue = post?.ntn_media?.[url]?.w?.[String(w)]
  if (connue) return connue
  return `${baseApi()}/api/media/v?src=${encodeURIComponent(url)}&w=${w}`
}

export function videoDiffusion(url: string | undefined, post?: AvecMedias | null): string | undefined {
  if (!url || !variable(url) || !donneesEconomes()) return url
  return post?.ntn_media?.[url]?.h?.['360'] || `${baseApi()}/api/media/v?src=${encodeURIComponent(url)}&h=360`
}

export function blurhashDe(url: string | undefined, post?: AvecMedias | null): string | undefined {
  return url ? post?.ntn_media?.[url]?.b || undefined : undefined
}

// ─── Décodage BlurHash (algorithme de référence, sans dépendance) ───────────

const CARACTERES = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~'

function base83(s: string): number {
  let v = 0
  for (const c of s) {
    const i = CARACTERES.indexOf(c)
    if (i < 0) throw new Error('BlurHash invalide')
    v = v * 83 + i
  }
  return v
}

const versLineaire = (v: number) => {
  const x = v / 255
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
}
const versSrgb = (v: number) => {
  const x = Math.max(0, Math.min(1, v))
  return Math.trunc(x <= 0.0031308 ? x * 12.92 * 255 + 0.5 : (1.055 * x ** (1 / 2.4) - 0.055) * 255 + 0.5)
}
const puissanceSignee = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e

/** Pixels RGBA (largeur × hauteur) d'un BlurHash. */
export function decoderBlurhash(hash: string, largeur = 32, hauteur = 32): Uint8ClampedArray<ArrayBuffer> {
  if (!hash || hash.length < 6) throw new Error('BlurHash invalide')
  const taille = base83(hash[0])
  const nx = (taille % 9) + 1
  const ny = Math.floor(taille / 9) + 1
  if (hash.length !== 4 + 2 * nx * ny) throw new Error('BlurHash invalide')
  const maxAc = (base83(hash[1]) + 1) / 166
  const couleurs: [number, number, number][] = []
  const dc = base83(hash.slice(2, 6))
  couleurs.push([versLineaire(dc >> 16), versLineaire((dc >> 8) & 255), versLineaire(dc & 255)])
  for (let i = 1; i < nx * ny; i++) {
    const v = base83(hash.slice(4 + i * 2, 6 + i * 2))
    const q = (n: number) => puissanceSignee((n - 9) / 9, 2) * maxAc
    couleurs.push([q(Math.floor(v / (19 * 19))), q(Math.floor(v / 19) % 19), q(v % 19)])
  }
  const pixels = new Uint8ClampedArray(new ArrayBuffer(largeur * hauteur * 4))
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      let r = 0, g = 0, b = 0
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          const base = Math.cos((Math.PI * x * i) / largeur) * Math.cos((Math.PI * y * j) / hauteur)
          const c = couleurs[i + j * nx]
          r += c[0] * base
          g += c[1] * base
          b += c[2] * base
        }
      }
      const k = 4 * (x + y * largeur)
      pixels[k] = versSrgb(r)
      pixels[k + 1] = versSrgb(g)
      pixels[k + 2] = versSrgb(b)
      pixels[k + 3] = 255
    }
  }
  return pixels
}

const memo = new Map<string, string>()

/** Image data: URL (32×32) d'un BlurHash, mémorisée ; undefined si le navigateur ne peut pas la produire. */
export function blurhashEnImage(hash?: string): string | undefined {
  if (!hash) return undefined
  if (memo.has(hash)) return memo.get(hash)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = 32
    canvas.height = 32
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined
    ctx.putImageData(new ImageData(decoderBlurhash(hash), 32, 32), 0, 0)
    const url = canvas.toDataURL('image/png')
    memo.set(hash, url)
    return url
  } catch {
    return undefined
  }
}
