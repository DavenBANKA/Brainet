/**
 * Combiné réel : plusieurs parties (texte, photo ou vidéo) réunies sous un titre et une couverture,
 * publiées comme une seule publication (media_type « combined », parties dans `extra`).
 * Studio sur un écran (aperçu à gauche, parties à droite) et lecteur partie par partie.
 */
import { PageLoader } from '../../ui/PageLoader'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ImagePlus, List, Plus, Trash2, Type, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { createPost, fetchPost, mediaUrl, relativeTime, uploadFile } from '../../lib/brainet'
import { toast } from '../../lib/store'
import { invalidate, useApi } from '../../lib/useApi'
import { CreateShell } from '../../features/create/CreateShell'
import { AppLayout } from '../../layout/AppLayout'
import { Avatar } from '../../ui/Avatar'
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
  const [i, setI] = useState(-1)
  const [toc, setToc] = useState(false)
  const data = q.data ? parseCombined(q.data) : null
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
  const words = parts.reduce((n, p) => n + (p.text ? p.text.trim().split(/\s+/).length : 0), 0)
  const minutes = Math.max(1, Math.round(words / 200 + parts.filter((p) => p.kind !== 'text').length * 0.25))
  const part = i >= 0 ? parts[i] : null
  const kindLabel = (p: CombinedPart) => (p.kind === 'video' ? 'Vidéo' : p.kind === 'image' ? 'Photo' : 'Texte')
  return (
    <AppLayout section="home" variant="messages">
      <div className={'bn-cb-read' + (part && part.kind !== 'text' ? ' is-media' : '') + (i === -1 ? ' is-cover' : '')}>
        {data && parts.length ? (
          <div className="bn-cb-progress" aria-hidden="true">
            {parts.map((_, k) => <span key={k} className={k < i ? 'is-done' : k === i ? 'is-now' : ''} />)}
          </div>
        ) : null}
        <header className="bn-cb-read__head">
          <button type="button" className="bn-cb-icon" aria-label="Retour" title="Retour" onClick={() => navigate(-1)}><ChevronLeft size={22} /></button>
          {post ? <Avatar person={post.author} size={32} /> : null}
          <div className="bn-cb-read__who">
            <strong>{post?.author.name || 'Combiné'}</strong>
            {post ? <span>{relativeTime(post.raw.created_at)} · {data?.title || 'Combiné'}</span> : null}
          </div>
          <button type="button" className={'bn-cb-icon' + (toc ? ' is-on' : '')} aria-label="Sommaire" title="Sommaire" aria-pressed={toc} onClick={() => setToc((t) => !t)}><List size={20} /></button>
        </header>
        <div className="bn-cb-read__body">
          {toc ? (
            <nav className="bn-cb-toc" aria-label="Sommaire">
              <p className="bn-cb-toc__title">Sommaire</p>
              <button type="button" className={i === -1 ? 'is-active' : undefined} onClick={() => { setI(-1); setToc(false) }}><span>Couverture</span></button>
              {parts.map((p, k) => <button key={k} type="button" className={i === k ? 'is-active' : undefined} onClick={() => { setI(k); setToc(false) }}><small>{String(k + 1).padStart(2, '0')}</small><span>{p.text?.slice(0, 60) || kindLabel(p)}</span></button>)}
            </nav>
          ) : null}
          <button type="button" className="bn-cb-read__nav is-prev" aria-label="Partie précédente" title="Précédente" disabled={i <= -1} onClick={() => setI((x) => x - 1)}><ChevronLeft size={30} strokeWidth={1.5} /></button>
          <article className="bn-cb-page" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => { swipe.current = null }}>
            {q.loading ? <PageLoader label="Chargement du Combiné…" /> : q.error || !post ? <p className="bn-cb-note">Ce Combiné est introuvable.</p> : !data ? (
              <p className="bn-cb-note">Ce contenu n’est pas un Combiné.</p>
            ) : i === -1 ? (
              <section className="bn-cb-cover">
                {post.media ? <img className="bn-cb-cover__img" src={post.media.src} alt="" /> : null}
                <div className="bn-cb-cover__text">
                  <p className="bn-cb-kicker">Combiné · {parts.length} partie{parts.length > 1 ? 's' : ''} · {minutes} min</p>
                  <h1>{data.title}</h1>
                  <p className="bn-cb-cover__by">par {post.author.name}</p>
                  <button type="button" className="bn-cb-start" onClick={() => setI(0)}>Commencer la lecture <ChevronRight size={18} aria-hidden="true" /></button>
                </div>
              </section>
            ) : part && part.kind !== 'text' ? (
              <section key={i} className="bn-cb-media">
                {part.kind === 'image' && part.url ? <img className="bn-cb-media__backdrop" src={mediaUrl(part.url)} alt="" aria-hidden="true" /> : null}
                <div className="bn-cb-media__stage">
                  {part.kind === 'image' && part.url ? <img src={mediaUrl(part.url)} alt={part.text || `Photo ${i + 1}`} /> : null}
                  {part.kind === 'video' && part.url ? <video src={mediaUrl(part.url)} controls autoPlay muted playsInline /> : null}
                </div>
                <div className="bn-cb-media__caption">
                  <p className="bn-cb-kicker">{String(i + 1).padStart(2, '0')} / {String(parts.length).padStart(2, '0')} · {kindLabel(part)}</p>
                  {part.text ? <p className="bn-cb-media__text">{part.text}</p> : null}
                </div>
              </section>
            ) : part ? (
              <section key={i} className={'bn-cb-text' + ((part.text || '').length <= 220 ? ' is-statement' : '')}>
                <div className="bn-cb-text__inner">
                  <p className="bn-cb-kicker">{String(i + 1).padStart(2, '0')} / {String(parts.length).padStart(2, '0')}</p>
                  {(part.text || '').length <= 220 ? <span className="bn-cb-text__mark" aria-hidden="true">“</span> : null}
                  <div className="bn-cb-text__prose">{part.text}</div>
                  <p className="bn-cb-text__sign">— {post.author.name}</p>
                </div>
              </section>
            ) : null}
          </article>
          <button type="button" className="bn-cb-read__nav is-next" aria-label="Partie suivante" title="Suivante" disabled={i >= parts.length - 1 || !data} onClick={() => setI((x) => x + 1)}><ChevronRight size={30} strokeWidth={1.5} /></button>
        </div>
        {data && i >= 0 ? (
          <footer className="bn-cb-read__foot">
            <button type="button" onClick={() => setI((x) => x - 1)}>{i === 0 ? 'Couverture' : 'Précédente'}</button>
            <span>Partie {i + 1} sur {parts.length}</span>
            <button type="button" disabled={i >= parts.length - 1} onClick={() => setI((x) => x + 1)}>{i >= parts.length - 1 ? 'Fin' : 'Suivante'}</button>
          </footer>
        ) : null}
      </div>
    </AppLayout>
  )
}
