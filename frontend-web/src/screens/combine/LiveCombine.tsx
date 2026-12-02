/**
 * Combiné réel : plusieurs parties (texte, photo ou vidéo) réunies sous un titre et une couverture,
 * publiées comme une seule publication (media_type « combined », parties dans `extra`).
 * Studio sur un écran (aperçu à gauche, parties à droite) et lecteur partie par partie.
 */
import { PageLoader } from '../../ui/PageLoader'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ImagePlus, List, Play, Plus, Trash2, Type, Volume2, VolumeX, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { createPost, fetchPost, mediaUrl, uploadFile } from '../../lib/yann'
import { toast } from '../../lib/store'
import { api } from '../../lib/api'
import { invalidate, useApi } from '../../lib/useApi'
import { CreateShell } from '../../features/create/CreateShell'
import { AppLayout } from '../../layout/AppLayout'
import { Author } from '../create/Create'
import './live-combine.css'
import { parseCombined, type CombinedExtra, type CombinedPart } from '../../lib/combined'

type PartKind = 'text' | 'image' | 'video'
type DraftPart = { id: string; kind: PartKind; text: string; file?: File; preview?: string }

const uid = () => Math.random().toString(36).slice(2, 10)


/* ───────── Studio ───────── */

export function LiveCombineStudio() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [cover, setCover] = useState<{ file: File; url: string } | null>(null)
  const [parts, setParts] = useState<DraftPart[]>([{ id: uid(), kind: 'text', text: '' }])
  const [active, setActive] = useState(0)
  const [progress, setProgress] = useState<number | null>(null)
  const coverInput = useRef<HTMLInputElement>(null)
  const mediaInput = useRef<HTMLInputElement>(null)
  const part = parts[Math.min(active, parts.length - 1)]
  useEffect(() => () => { parts.forEach((p) => p.preview && URL.revokeObjectURL(p.preview)); if (cover) URL.revokeObjectURL(cover.url) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const update = (id: string, patch: Partial<DraftPart>) => setParts((l) => l.map((p) => (p.id === id ? { ...p, ...patch } : p)))
  const addPart = (kind: PartKind) => {
    if (parts.length >= 20) return toast('20 parties au maximum')
    if (kind === 'text') { setParts((l) => [...l, { id: uid(), kind, text: '' }]); setActive(parts.length) }
    else mediaInput.current?.click()
  }
  const onMedia = (f?: File) => {
    if (!f) return
    if (!/^(image|video)\//.test(f.type)) return toast('Choisissez une photo ou une vidéo')
    const kind: PartKind = f.type.startsWith('video') ? 'video' : 'image'
    setParts((l) => [...l, { id: uid(), kind, text: '', file: f, preview: URL.createObjectURL(f) }])
    setActive(parts.length)
  }
  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= parts.length) return
    setParts((l) => { const c = [...l]; [c[i], c[j]] = [c[j], c[i]]; return c })
    setActive(j)
  }
  const remove = (i: number) => {
    if (parts.length === 1) return toast('Un Combiné contient au moins une partie')
    setParts((l) => l.filter((_, k) => k !== i))
    setActive((a) => Math.max(0, a >= i ? a - 1 : a))
  }
  const valid = title.trim().length >= 2 && parts.some((p) => p.text.trim() || p.file)
  const publish = async () => {
    if (!valid) return toast('Ajoutez un titre et au moins une partie remplie')
    try {
      const files = parts.filter((p) => p.file).length + (cover ? 1 : 0)
      let done = 0
      setProgress(0)
      const step = () => setProgress(Math.round((++done / Math.max(files + 1, 1)) * 100))
      const coverUrl = cover ? (await uploadFile(cover.file, 'media')).url : null
      if (cover) step()
      const out: CombinedPart[] = []
      for (const p of parts) {
        if (!p.text.trim() && !p.file) continue
        let url: string | undefined
        if (p.file) { url = (await uploadFile(p.file, 'media')).url; step() }
        out.push({ kind: p.kind, text: p.text.trim() || undefined, url })
      }
      const firstVisual = out.find((p) => p.kind === 'image')?.url
      const post = await createPost({
        content: title.trim(),
        mediaType: 'combined',
        mediaUrl: coverUrl || firstVisual || null,
        extra: { combined: true, title: title.trim(), parts: out } satisfies CombinedExtra,
      })
      setProgress(100)
      invalidate('feed:')
      invalidate('profile-posts:')
      toast('Combiné publié')
      navigate(`/combine/lecture?id=${post.id}`, { replace: true })
    } catch (e) {
      setProgress(null)
      toast(e instanceof Error ? e.message : 'Publication impossible')
    }
  }
  return (
    <CreateShell title="Nouveau Combiné" leading="close" action={progress !== null ? `Publication ${progress} %` : 'Publier'} actionDisabled={progress !== null} onAction={() => void publish()}>
      <div className="bn-cb-studio">
        {/* Aperçu de la partie en cours */}
        <section className="bn-cb-stage" aria-label={`Partie ${active + 1}`}>
          <div className="bn-cb-stage__card">
            {part.kind === 'text' ? (
              <textarea className="bn-cb-stage__text" value={part.text} maxLength={3000} placeholder="Écrivez cette partie…" onChange={(e) => update(part.id, { text: e.target.value })} aria-label={`Texte de la partie ${active + 1}`} />
            ) : (
              <>
                {part.kind === 'video' ? <video key={part.id} src={part.preview} controls playsInline /> : <img key={part.id} src={part.preview} alt="" />}
                <input className="bn-cb-stage__caption" value={part.text} maxLength={500} placeholder="Légende (facultatif)" onChange={(e) => update(part.id, { text: e.target.value })} aria-label={`Légende de la partie ${active + 1}`} />
              </>
            )}
          </div>
          <div className="bn-cb-pager">
            <button type="button" aria-label="Partie précédente" title="Partie précédente" disabled={active === 0} onClick={() => setActive((a) => a - 1)}><ChevronLeft size={22} /></button>
            <span>Partie {active + 1} sur {parts.length}</span>
            <button type="button" aria-label="Partie suivante" title="Partie suivante" disabled={active >= parts.length - 1} onClick={() => setActive((a) => a + 1)}><ChevronRight size={22} /></button>
          </div>
        </section>

        {/* Titre, couverture, sommaire */}
        <aside className="bn-cb-side">
          <Author />
          <label className="bn-create-compose">
            <span className="bn-create-compose__label">Titre du Combiné</span>
            <input className="bn-cb-title" value={title} maxLength={120} placeholder="Ex. Carnets du littoral" onChange={(e) => setTitle(e.target.value)} />
          </label>
          <div className="bn-cb-cover">
            {cover ? <img src={cover.url} alt="Couverture" /> : <span className="bn-cb-cover__empty"><ImagePlus size={20} aria-hidden="true" /></span>}
            <div>
              <p className="bn-cb-cover__label">Couverture</p>
              <p className="bn-cb-cover__hint">{cover ? cover.file.name : 'Sinon, la première photo est utilisée.'}</p>
            </div>
            {cover ? <button type="button" className="bn-cb-icon" aria-label="Retirer la couverture" title="Retirer" onClick={() => setCover(null)}><X size={18} /></button> : null}
            <button type="button" className="bn-cb-chip" onClick={() => coverInput.current?.click()}>{cover ? 'Changer' : 'Choisir'}</button>
            <input ref={coverInput} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setCover({ file: f, url: URL.createObjectURL(f) }) }} />
          </div>
          <p className="bn-create-side-title">Parties</p>
          <ol className="bn-cb-parts">
            {parts.map((p, i) => (
              <li key={p.id} className={i === active ? 'is-active' : undefined}>
                <button type="button" className="bn-cb-parts__main" onClick={() => setActive(i)}>
                  <span className="bn-cb-parts__num">{i + 1}</span>
                  {p.kind === 'text' ? <Type size={16} aria-hidden="true" /> : p.kind === 'video' ? <span className="bn-cb-parts__thumb"><video src={p.preview} muted /></span> : <span className="bn-cb-parts__thumb"><img src={p.preview} alt="" /></span>}
                  <span className="bn-cb-parts__label">{p.text.trim() ? p.text.trim().slice(0, 40) : p.kind === 'text' ? 'Texte vide' : p.kind === 'video' ? 'Vidéo' : 'Photo'}</span>
                </button>
                <span className="bn-cb-parts__tools">
                  <button type="button" className="bn-cb-icon" aria-label="Monter" title="Monter" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={16} /></button>
                  <button type="button" className="bn-cb-icon" aria-label="Descendre" title="Descendre" disabled={i === parts.length - 1} onClick={() => move(i, 1)}><ArrowDown size={16} /></button>
                  <button type="button" className="bn-cb-icon" aria-label="Retirer la partie" title="Retirer" onClick={() => remove(i)}><Trash2 size={16} /></button>
                </span>
              </li>
            ))}
          </ol>
          <div className="bn-cb-add">
            <button type="button" className="bn-cb-chip" onClick={() => addPart('text')}><Plus size={16} aria-hidden="true" /> Texte</button>
            <button type="button" className="bn-cb-chip" onClick={() => addPart('image')}><Plus size={16} aria-hidden="true" /> Photo ou vidéo</button>
            <input ref={mediaInput} type="file" accept="image/*,video/*" hidden onChange={(e) => { onMedia(e.target.files?.[0]); e.target.value = '' }} />
          </div>
        </aside>
      </div>
    </CreateShell>
  )
}

/* ───────── Lecteur ───────── */

export function LiveCombineReader() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const id = params.get('id') || ''
  const q = useApi(id ? `post:${id}` : null, () => fetchPost(id))
  // Combinés publiés depuis l’application : parties dans combined_parts, lues à part.
  const extra = useApi(id && q.data && !parseCombined(q.data) ? `combined:${id}` : null, () => api<{ parts?: unknown; content?: string }>(`/social/combined/${id}`))
  const [i, setI] = useState(-1)
  const [toc, setToc] = useState(false)
  const data = q.data ? (parseCombined(q.data) || (extra.data ? parseCombined({ ...q.data, raw: { ...(q.data.raw as object), parts: extra.data.parts, content: extra.data.content } as unknown as typeof q.data.raw }) : null)) : null
  const parts = useMemo(() => data?.parts || [], [data])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setI((x) => Math.min(parts.length - 1, x + 1))
      if (e.key === 'ArrowLeft') setI((x) => Math.max(-1, x - 1))
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [parts.length])
  const post = q.data
  // Glisser à gauche / à droite pour changer de partie (téléphone et pavé tactile).
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const onPointerDown = (e: React.PointerEvent) => { swipe.current = { x: e.clientX, y: e.clientY } }
  const onPointerUp = (e: React.PointerEvent) => {
    const s0 = swipe.current
    swipe.current = null
    if (!s0 || !data) return
    const dx = e.clientX - s0.x
    const dy = e.clientY - s0.y
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return
    setI((x) => (dx < 0 ? Math.min(parts.length - 1, x + 1) : Math.max(-1, x - 1)))
  }
  const part = i >= 0 ? parts[i] : null
  const kindLabel = (p: CombinedPart) => (p.kind === 'video' ? 'Vidéo' : p.kind === 'image' ? 'Photo' : 'Texte')
  return (
    <AppLayout section="home" variant="messages">
      <div className={'bn-cb-read' + (part && part.kind !== 'text' ? ' is-media' : '') + (i === -1 ? ' is-cover' : '')}>
        <button type="button" className="bn-cb-float is-back" aria-label="Retour" title="Retour" onClick={() => navigate(-1)}><ChevronLeft size={22} /></button>
        {data ? <button type="button" className={'bn-cb-float is-toc' + (toc ? ' is-on' : '')} aria-label="Sommaire" title="Sommaire" aria-pressed={toc} onClick={() => setToc((t) => !t)}><List size={20} /></button> : null}
        <div className="bn-cb-read__body">
          {toc ? (
            <nav className="bn-cb-toc" aria-label="Sommaire">
              <p className="bn-cb-toc__title">Sommaire</p>
              <button type="button" className={i === -1 ? 'is-active' : undefined} onClick={() => { setI(-1); setToc(false) }}><small>—</small><span>Couverture</span></button>
              {parts.map((p, k) => <button key={k} type="button" className={i === k ? 'is-active' : undefined} onClick={() => { setI(k); setToc(false) }}><small>{String(k + 1).padStart(2, '0')}</small><span>{p.text?.slice(0, 60) || kindLabel(p)}</span></button>)}
            </nav>
          ) : null}
          <button type="button" className="bn-cb-read__nav is-prev" aria-label="Partie précédente" title="Précédente" disabled={i <= -1} onClick={() => setI((x) => x - 1)}><ChevronLeft size={28} strokeWidth={1.5} /></button>
          <article className="bn-cb-page" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => { swipe.current = null }}>
            {q.loading ? <PageLoader label="Chargement du Combiné…" /> : q.error || !post ? <p className="bn-cb-note">Ce Combiné est introuvable.</p> : !data ? (
              <p className="bn-cb-note">Ce contenu n’est pas un Combiné.</p>
            ) : i === -1 ? (
              <div className="bn-cb-coverpage">
                {post.media ? <img src={post.media.src} alt="" /> : null}
                <div className="bn-cb-coverpage__text">
                  <p className="bn-cb-kicker">COMBINÉ · {parts.length} PARTIE{parts.length > 1 ? 'S' : ''}</p>
                  <h1>{data.title}</h1>
                  <button type="button" className="bn-cb-start" onClick={() => setI(0)}>Commencer la lecture</button>
                </div>
              </div>
            ) : part && part.kind !== 'text' ? (
              <MediaPart key={i} part={part} index={i} total={parts.length} label={kindLabel(part)} />
            ) : part ? (
              <TextPart key={i} text={part.text || ''} index={i} total={parts.length} author={post.author.name} />
            ) : null}
          </article>
          <button type="button" className="bn-cb-read__nav is-next" aria-label="Partie suivante" title="Suivante" disabled={i >= parts.length - 1 || !data} onClick={() => setI((x) => x + 1)}><ChevronRight size={28} strokeWidth={1.5} /></button>
        </div>
        {data && i >= 0 ? (
          <footer className="bn-cb-read__foot">
            <button type="button" onClick={() => setI((x) => x - 1)}><ChevronLeft size={16} aria-hidden="true" />{i === 0 ? 'Couverture' : 'Précédente'}</button>
            <span>{i + 1} / {parts.length}</span>
            <button type="button" disabled={i >= parts.length - 1} onClick={() => setI((x) => x + 1)}>{i >= parts.length - 1 ? 'Fin' : 'Suivante'}<ChevronRight size={16} aria-hidden="true" /></button>
          </footer>
        ) : null}
      </div>
    </AppLayout>
  )
}

/** Texte : la taille diminue d’elle-même pour que tout tienne sur la page, sans défilement. */
function TextPart({ text, index, total, author }: { text: string; index: number; total: number; author: string }) {
  const box = useRef<HTMLDivElement>(null)
  const prose = useRef<HTMLDivElement>(null)
  const short = text.length <= 160
  useLayoutEffect(() => {
    const fit = () => {
      const b = box.current
      const p = prose.current
      if (!b || !p) return
      let size = short ? 40 : 26
      const min = 12
      p.style.fontSize = `${size}px`
      while (size > min && b.scrollHeight > b.clientHeight + 1) {
        size -= 1
        p.style.fontSize = `${size}px`
      }
    }
    fit()
    let raf = 0
    const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit) }
    const ro = new ResizeObserver(later)
    const host = box.current?.parentElement
    if (host) ro.observe(host)
    window.addEventListener('resize', later)
    document.fonts?.ready.then(later).catch(() => undefined)
    return () => { ro.disconnect(); window.removeEventListener('resize', later); cancelAnimationFrame(raf) }
  }, [text, short])
  return (
    <section className={'bn-cb-text' + (short ? ' is-statement' : '')}>
      <div ref={box} className="bn-cb-text__inner">
        <p className="bn-cb-kicker">{String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</p>
        <div ref={prose} className="bn-cb-text__prose">{text}</div>
        <p className="bn-cb-text__sign">{author}</p>
      </div>
    </section>
  )
}

/** Photo ou vidéo : texte posé sur le média, coupé avec « … voir plus » qui le déroule sur le média (vidéo en pause). */
function MediaPart({ part, index, total, label }: { part: CombinedPart; index: number; total: number; label: string }) {
  const video = useRef<HTMLVideoElement>(null)
  const textRef = useRef<HTMLParagraphElement>(null)
  const [open, setOpen] = useState(false)
  const [long, setLong] = useState(false)
  const [paused, setPaused] = useState(false)
  const [muted, setMuted] = useState(true)
  useLayoutEffect(() => {
    const measure = () => { const t = textRef.current; if (t && !open) setLong(t.scrollHeight > t.clientHeight + 1) }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [part.text, open])
  const expand = () => { video.current?.pause(); setOpen(true) }
  const collapse = () => { setOpen(false); if (part.kind === 'video') void video.current?.play().catch(() => undefined) }
  const togglePlay = () => {
    const v = video.current
    if (!v) return
    if (open) { collapse(); return }
    if (v.paused) void v.play().catch(() => undefined)
    else v.pause()
  }
  return (
    <section className="bn-cb-media">
      <div className="bn-cb-media__stage">
        <div className={'bn-cb-media__frame' + (open ? ' is-open' : '')}>
          {part.kind === 'image' && part.url ? <img src={mediaUrl(part.url)} alt={part.text || `Photo ${index + 1}`} onClick={() => open && collapse()} /> : null}
          {part.kind === 'video' && part.url ? (
            <video ref={video} src={mediaUrl(part.url)} autoPlay muted={muted} loop playsInline onClick={togglePlay} onPlay={() => setPaused(false)} onPause={() => setPaused(true)} />
          ) : null}
          {part.kind === 'video' && paused && !open ? <span className="bn-cb-media__play" aria-hidden="true"><Play size={34} fill="currentColor" /></span> : null}
          {part.kind === 'video' ? (
            <button type="button" className="bn-cb-media__mute" aria-label={muted ? 'Activer le son' : 'Couper le son'} title={muted ? 'Activer le son' : 'Couper le son'} onPointerDown={(e) => e.stopPropagation()} onClick={() => setMuted((m) => !m)}>
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
          ) : null}
          <span className="bn-cb-media__count">{index + 1} / {total} · {label}</span>
          {part.text ? (
            <div className="bn-cb-media__overlay" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
              <p ref={textRef} className="bn-cb-media__text">{part.text}</p>
              {open ? <button type="button" className="bn-cb-more" onClick={collapse}>voir moins</button>
                : long ? <button type="button" className="bn-cb-more" onClick={expand}>… voir plus</button> : null}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
