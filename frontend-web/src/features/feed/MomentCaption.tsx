/**
 * Texte posé sur un Moment, façon Instagram : pas de cadre, police très grasse avec ombre,
 * coupé à 3 lignes avec « voir plus » quand il est long.
 */
import { useLayoutEffect, useRef, useState } from 'react'
import './moment-caption.css'

export function MomentCaption({ text, className = '', onToggle }: { text: string; className?: string; onToggle?: (open: boolean) => void }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const [open, setOpen] = useState(false)
  const [long, setLong] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || open) return
    setLong(el.scrollHeight > el.clientHeight + 2)
  }, [text, open])
  const toggle = (next: boolean) => { setOpen(next); onToggle?.(next) }
  return (
    <div className={'bn-mcap' + (open ? ' is-open' : '') + (className ? ' ' + className : '')} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
      <p ref={ref} className="bn-mcap__text">{text}</p>
      {long || open ? (
        <button type="button" className="bn-mcap__more" onClick={(e) => { e.stopPropagation(); toggle(!open) }}>{open ? 'voir moins' : 'voir plus'}</button>
      ) : null}
    </div>
  )
}
