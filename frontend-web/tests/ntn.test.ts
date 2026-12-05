import { describe, expect, it } from 'vitest'
import { decoderBlurhash, imageDiffusion, largeurPour, variable, videoDiffusion } from '../src/lib/ntn'

const B83 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~'
const enc = (v: number, n: number) => Array.from({ length: n }, (_, i) => B83[Math.floor(v / 83 ** (n - 1 - i)) % 83]).join('')

describe('NTN web', () => {
  it('décode un BlurHash uni (4×3, composantes AC nulles) en sa couleur DC', () => {
    // taille : (4-1) + (3-1)*9 = 21 ; AC nulle = 9*19*19 + 9*19 + 9 = 3429
    const hash = enc(21, 1) + enc(0, 1) + enc((200 << 16) | (100 << 8) | 50, 4) + enc(3429, 2).repeat(11)
    const px = decoderBlurhash(hash, 8, 8)
    expect([px[0], px[1], px[2], px[3]]).toEqual([200, 100, 50, 255])
    expect([px[4 * 63], px[4 * 63 + 1], px[4 * 63 + 2]]).toEqual([200, 100, 50])
  })

  it('décode un BlurHash réel produit par le service média', () => {
    const px = decoderBlurhash('L~KUvI,$k7*ZxafgaynTbIWUW;ay', 4, 3)
    expect(px.length).toBe(48)
    expect(Array.from(px).every((v) => v >= 0 && v <= 255)).toBe(true)
  })

  it('refuse un BlurHash mal formé', () => {
    expect(() => decoderBlurhash('xx')).toThrow()
    expect(() => decoderBlurhash('L~KUvI,$k7*Z')).toThrow()
  })

  it('variantes : nos médias seulement, à la largeur la plus proche', () => {
    expect(variable('https://pub-x.r2.dev/images/a.webp')).toBe(true)
    expect(variable('https://exemple.com/a.webp')).toBe(false)
    expect(largeurPour(650, 1)).toBe(720)
    expect(largeurPour(600, 3)).toBe(1080)
    const src = 'https://pub-x.r2.dev/images/a.webp'
    expect(imageDiffusion(src, null, 600)).toContain('/api/media/v?src=' + encodeURIComponent(src))
    expect(imageDiffusion(src, { ntn_media: { [src]: { w: { [String(largeurPour(600))]: 'https://pub-x.r2.dev/images/b.webp' } } } }, 600)).toBe('https://pub-x.r2.dev/images/b.webp')
    expect(imageDiffusion('https://exemple.com/a.webp')).toBe('https://exemple.com/a.webp')
    // Connexion normale : la vidéo d'origine.
    expect(videoDiffusion('https://pub-x.r2.dev/videos/v.mp4')).toBe('https://pub-x.r2.dev/videos/v.mp4')
  })
})
