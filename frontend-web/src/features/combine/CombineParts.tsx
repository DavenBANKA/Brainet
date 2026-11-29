import type { ReactNode } from 'react'
import { GripVertical } from 'lucide-react'
import { Glyph } from '../create/CreateShell'
import { CombineSymbol } from './CombineSymbol'
import { coastImage, type CombinePart } from '../../data/combine'
import './combine.css'

/** « Partie compacte » : repère du rail (numéro 13 + rail 1 × 30) et identification (type 11 + titre 13). */
export function CompactPart({ index, part, selected = false, thumb = false, hint, grip = false, children }: { index: number; part: CombinePart; selected?: boolean; thumb?: boolean; hint?: string; grip?: boolean; children?: ReactNode }) {
  return (
    <li className={'bn-combine-part' + (selected ? ' is-selected' : '')} aria-current={selected || undefined}>
      <span className="bn-combine-part__rail" aria-hidden="true">
        <span>{String(index + 1).padStart(2, '0')}</span>
        <span className="bn-combine-part__line" />
      </span>
      {thumb && part.thumb ? <img className="bn-combine-part__thumb" src={coastImage} alt="" width={32} height={40} /> : null}
      <span className="bn-combine-part__id">
        <span className="bn-combine-part__type">{part.type}</span>
        <span className="bn-combine-part__title">{part.title}</span>
        {hint ? <span className="bn-combine-part__type">{hint}</span> : null}
      </span>
      {grip ? <Glyph icon={GripVertical} size={16} /> : null}
      {children}
    </li>
  )
}

/** Composition centrée (720 / 640 px) : symbole, titre, puis contenu. */
export function CombineCentered({ width, symbol = 40, title, titleSize, children }: { width: number; symbol?: number; title: string; titleSize: number; children: ReactNode }) {
  return (
    <div className="bn-combine-centered" style={{ width }}>
      <span className="bn-combine-centered__symbol">
        <CombineSymbol size={symbol} />
      </span>
      <h2 className="bn-combine-centered__title" style={{ fontSize: titleSize, lineHeight: `${titleSize * 1.5}px` }}>
        {title}
      </h2>
      {children}
    </div>
  )
}
