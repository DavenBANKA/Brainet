/**
 * Cœurs du live : un tapotage (double-clic) fait éclater un grand cœur dégradé à
 * l'endroit touché, avec onde et éclats ; chaque j'aime (le sien ou celui des
 * autres) envoie un cœur qui monte en ondulant au-dessus du bouton ; les tapes
 * rapides affichent un compteur de combo.
 */
import { useCallback, useRef, useState } from 'react'

const PALETTES = [['#ff7aa8', '#ff1f5a'], ['#ffc56e', '#ff5e62'], ['#d7a2ff', '#ff5fcb'], ['#ffe98a', '#ffaa3b'], ['#8be9ff', '#3d8bff'], ['#9effc9', '#18c99b']]
const HEART = 'M12 21.6c-.3 0-.6-.1-.8-.3C6.6 17.4 2 13.6 2 8.9 2 5.6 4.5 3 7.6 3c1.8 0 3.4.9 4.4 2.3C13 3.9 14.6 3 16.4 3 19.5 3 22 5.6 22 8.9c0 4.7-4.6 8.5-9.2 12.4-.2.2-.5.3-.8.3z'

type Burst = { id: number; x: number; y: number; r: number; p: number; dots: { a: number; d: number; s: number; p: number }[] }
type Float = { id: number; p: number; s: number; sway: number; dur: number; drift: number }

export type LikeLayerApi = {
  burst: (at?: { x: number; y: number }) => void
  float: () => void
  bursts: Burst[]
  floats: Float[]
  combo: { n: number; id: number } | null
  host: React.RefObject<HTMLDivElement | null>
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a)

export function useLikes(): LikeLayerApi {
  const [bursts, setBursts] = useState<Burst[]>([])
  const [floats, setFloats] = useState<Float[]>([])
  const [combo, setCombo] = useState<{ n: number; id: number } | null>(null)
  const host = useRef<HTMLDivElement | null>(null)
  const comboRef = useRef({ n: 0, at: 0, timer: 0 })

  const float = useCallback(() => {
    const id = Date.now() + Math.random()
    const f: Float = { id, p: Math.floor(Math.random() * PALETTES.length), s: rnd(22, 36), sway: rnd(10, 26) * (Math.random() < 0.5 ? -1 : 1), dur: rnd(2.2, 3.2), drift: rnd(-26, 10) }
    setFloats((l) => [...l.slice(-28), f])
    window.setTimeout(() => setFloats((l) => l.filter((x) => x.id !== id)), f.dur * 1000 + 100)
  }, [])

  const burst = useCallback((at?: { x: number; y: number }) => {
    const c = comboRef.current
    const now = Date.now()
    c.n = now - c.at < 700 ? c.n + 1 : 1
    c.at = now
    window.clearTimeout(c.timer)
    if (c.n >= 2) setCombo({ n: c.n, id: now })
    c.timer = window.setTimeout(() => setCombo(null), 900)
    float()
    if (!at || !host.current) return
    const rect = host.current.getBoundingClientRect()
    const id = now + Math.random()
    const b: Burst = {
      id, x: at.x - rect.left, y: at.y - rect.top, r: rnd(-18, 18), p: Math.floor(Math.random() * PALETTES.length),
      dots: Array.from({ length: 8 }, (_, i) => ({ a: (i / 8) * Math.PI * 2 + rnd(-0.25, 0.25), d: rnd(54, 92), s: rnd(8, 16), p: Math.floor(Math.random() * PALETTES.length) })),
    }
    setBursts((l) => [...l.slice(-6), b])
    window.setTimeout(() => setBursts((l) => l.filter((x) => x.id !== id)), 1100)
  }, [float])

  return { burst, float, bursts, floats, combo, host }
}

function Heart({ size, p, className, style }: { size: number; p: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={className} style={style} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={HEART} fill={`url(#bn-lg${p})`} stroke="rgba(255,255,255,.85)" strokeWidth=".6" />
      <path d="M7.3 6.2c-1.4.3-2.4 1.5-2.5 2.9" fill="none" stroke="rgba(255,255,255,.75)" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  )
}

export function LikeLayer({ api }: { api: LikeLayerApi }) {
  return (
    <div className="bn-likes" ref={api.host} aria-hidden="true">
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          {PALETTES.map(([a, b], i) => (
            <linearGradient key={i} id={`bn-lg${i}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
          ))}
        </defs>
      </svg>
      {api.bursts.map((b) => (
        <div key={b.id} className="bn-likes__burst" style={{ left: b.x, top: b.y }}>
          <span className="bn-likes__ring" style={{ borderColor: PALETTES[b.p][1] }} />
          {b.dots.map((d, i) => (
            <Heart key={i} size={d.s} p={d.p} className="bn-likes__dot" style={{ '--dx': `${Math.cos(d.a) * d.d}px`, '--dy': `${Math.sin(d.a) * d.d}px` } as React.CSSProperties} />
          ))}
          <Heart size={96} p={b.p} className="bn-likes__big" style={{ '--r': `${b.r}deg` } as React.CSSProperties} />
        </div>
      ))}
      <div className="bn-likes__stream">
        {api.floats.map((f) => (
          <span key={f.id} className="bn-likes__float" style={{ '--sway': `${f.sway}px`, '--drift': `${f.drift}px`, animationDuration: `${f.dur}s` } as React.CSSProperties}>
            <Heart size={f.s} p={f.p} />
          </span>
        ))}
      </div>
      {api.combo ? <span key={api.combo.id} className="bn-likes__combo">×{api.combo.n}</span> : null}
    </div>
  )
}
