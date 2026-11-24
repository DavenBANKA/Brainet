/** Brouillons : créations inachevées, à reprendre ou supprimer. */
import { Clapperboard, CircleDashed, FileText, Image as ImageIcon, Blocks, Trash2, PencilLine } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { DRAFT_LABEL, deleteDraft, fetchDrafts, resumeDraft, type ServerDraft } from '../../lib/drafts'
import { relativeTime } from '../../lib/brainet'
import { toast } from '../../lib/store'
import { useApi } from '../../lib/useApi'
import { Btn, Title, Workspace } from '../../features/profile/ProfileParts'
import '../../features/profile/profile.css'
import { AppLayout } from '../../layout/AppLayout'
import { PageLoader } from '../../ui/PageLoader'
import './drafts.css'

const ICON = { post: ImageIcon, memo: FileText, reel: Clapperboard, moment: CircleDashed, combined: Blocks } as const

export function LiveDrafts() {
  const navigate = useNavigate()
  const q = useApi('drafts:list', fetchDrafts, 15_000)
  const [busy, setBusy] = useState('')
  const open = async (d: ServerDraft) => {
    setBusy(d.id)
    try { navigate(await resumeDraft(d)) } catch { toast('Ce brouillon n’a pas pu être ouvert') } finally { setBusy('') }
  }
  const remove = async (d: ServerDraft) => {
    setBusy(d.id)
    try { await deleteDraft(d.id); q.setData((l) => (l || []).filter((x) => x.id !== d.id)); toast('Brouillon supprimé') }
    catch (e) { toast(e instanceof Error ? e.message : 'Suppression impossible') } finally { setBusy('') }
  }
  const list = q.data || []
  return (
    <AppLayout section="create" variant="surface">
      <Workspace header={<Title>Brouillons</Title>} aside={{ title: 'À savoir', text: 'Vos brouillons ne sont visibles que par vous. Reprenez-les quand vous voulez, sur n’importe quel appareil.' }}>
        {q.loading && !q.data ? <PageLoader label="Chargement des brouillons…" /> : q.error && !q.data ? (
          <section className="bn-pro-state is-erreur" role="alert">
            <p className="bn-pro-state__title">Vos brouillons n’ont pas pu être chargés</p>
            <Btn width={132} onClick={q.refresh}>Réessayer</Btn>
          </section>
        ) : !list.length ? (
          <section className="bn-pro-state is-vide" role="status">
            <p className="bn-pro-state__title">Aucun brouillon</p>
            <p className="bn-pro-state__text">Quand vous quittez une création, choisissez « Enregistrer comme brouillon » pour la retrouver ici.</p>
            <Btn primary width={180} onClick={() => navigate('/create')}>Créer</Btn>
          </section>
        ) : (
          <ul className="bn-drafts">
            {list.map((d) => {
              const Icon = ICON[d.kind as keyof typeof ICON] || FileText
              const cover = d.payload?.media?.[0]
              return (
                <li key={d.id} className="bn-draft">
                  <button type="button" className="bn-draft__open" disabled={busy === d.id} onClick={() => void open(d)}>
                    <span className="bn-draft__thumb">
                      {cover ? cover.kind === 'video' ? <video src={`${cover.url}#t=0.5`} muted playsInline preload="metadata" /> : <img src={cover.url} alt="" loading="lazy" /> : <Icon size={22} strokeWidth={1.5} />}
                    </span>
                    <span className="bn-draft__text">
                      <span className="bn-draft__kind">{DRAFT_LABEL[d.kind] || 'Création'}{d.payload?.media?.length ? ` · ${d.payload.media.length} média${d.payload.media.length > 1 ? 's' : ''}` : ''}</span>
                      <strong>{d.title || d.payload?.draft?.text?.slice(0, 80) || 'Sans texte'}</strong>
                      <span className="bn-draft__time">Modifié {relativeTime(d.updatedAt)}</span>
                    </span>
                    <span className="bn-draft__resume"><PencilLine size={16} />Reprendre</span>
                  </button>
                  <button type="button" className="bn-draft__delete" aria-label="Supprimer le brouillon" title="Supprimer" disabled={busy === d.id} onClick={() => void remove(d)}><Trash2 size={17} /></button>
                </li>
              )
            })}
          </ul>
        )}
      </Workspace>
    </AppLayout>
  )
}
