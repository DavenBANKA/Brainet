import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { ExploreTile as Tile, TileFormat } from '../../data/explore'
import { CarouselGlyph, CombineGlyph, MemoGlyph, PhotoGlyph, PlayGlyph, ReelGlyph } from './ExploreIcons'

const formatGlyph: Record<TileFormat, ReactNode> = {
  MÉMO: null,
  TEXTE: null,
  PHOTO: <PhotoGlyph />,
  VIDEO: <PlayGlyph />,
  REEL: <ReelGlyph />,
  CARROUSEL: <CarouselGlyph />,
  COMBINÉ: <CombineGlyph />,
}

/** Durée accessible : chaque chiffre dans une case fixe (8 px, « : » 4 px), comme le Figma. */
function Duration({ value }: { value: string }) {
  const [min, sec] = value.split(':')
  return (
    <span className="bn-tile__duration" aria-label={`Durée ${min} min ${sec} s`}>
      {value.split('').map((c, i) => (
        <span key={i} className={c === ':' ? 'is-sep' : undefined} aria-hidden="true">
          {c}
        </span>
      ))}
    </span>
  )
}

type ExploreTileProps = {
  tile: Tile
  /** aside : tuile de 256 px de la colonne « Combinés populaires » ;
   *  results : rangées de 243 px des résultats (W-027), cadrage « r » à 1440. */
  variant?: 'grid' | 'results' | 'aside'
  /** États « Loading » / « Unavailable » de la tuile (W-026 → W-027). */
  state?: 'loading' | 'unavailable'
  /** Image source entière (object-fit: cover) quand la hauteur de rangée change (états). */
  fullSource?: boolean
}

/** Tuile éditoriale « Brainet Explorer / Tuile » (photo, vidéo, reel, carrousel, mémo, combiné). */
export function ExploreTile({ tile, variant = 'grid', state, fullSource }: ExploreTileProps) {
  if (state) {
    const loading = state === 'loading'
    return (
      <span className={'bn-tile bn-tile--' + state} aria-busy={loading || undefined}>
        <span className="bn-tile__preview">
          <span className="bn-tile__state">{loading ? 'Chargement…' : 'Contenu indisponible'}</span>
        </span>
        <span className="bn-tile__title">{loading ? 'Chargement…' : 'Contenu indisponible'}</span>
        <span className="bn-tile__details">{loading ? 'Le contenu arrive…' : 'Ce contenu n’est plus accessible.'}</span>
      </span>
    )
  }
  return (
    <Link to={`/p/${tile.id}`} className={'bn-tile' + (variant === 'aside' ? ' bn-tile--aside' : '')}>
      {tile.memo ? (
        <span className="bn-tile__preview bn-tile__preview--memo">
          <span className="bn-tile__memo-label">{tile.format === 'TEXTE' ? 'PUBLICATION TEXTE' : 'MÉMO'}</span>
          <MemoGlyph />
          <span className="bn-tile__memo-text">
            {tile.memo.lines.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </span>
          <span className="bn-tile__memo-reading">{tile.memo.reading}</span>
        </span>
      ) : (
        <span className="bn-tile__preview">
          {fullSource ? (
            <img src={`/media/explore/${tile.media}-src.webp`} alt="" loading="lazy" decoding="async" />
          ) : variant === 'aside' ? (
            <img src={`/media/explore/${tile.media}-aside.webp`} alt="" loading="lazy" decoding="async" />
          ) : (
            <picture>
              <source media="(max-width: 819px)" srcSet={`/media/explore/${tile.media}-p.webp`} />
              <source media="(min-width: 1440px)" srcSet={`/media/explore/${tile.media}-${variant === 'results' ? 'r' : 'p'}.webp`} />
              <source media="(min-width: 1148px)" srcSet={`/media/explore/${tile.media}-l.webp`} />
              <img src={`/media/explore/${tile.media}-m.webp`} alt="" loading="lazy" decoding="async" />
            </picture>
          )}
          <span className="bn-tile__format">
            {formatGlyph[tile.format]}
            <span>{tile.format}</span>
          </span>
          {tile.duration ? <Duration value={tile.duration} /> : null}
        </span>
      )}
      <span className="bn-tile__title">{tile.title}</span>
      <span className="bn-tile__details">{tile.details}</span>
    </Link>
  )
}
