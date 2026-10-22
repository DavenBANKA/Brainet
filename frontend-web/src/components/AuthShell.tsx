import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

type Props = {
  children: ReactNode
  eyebrow?: string
  step?: number
  totalSteps?: number
  back?: boolean
  wide?: boolean
  compact?: boolean
}

export function AuthShell({ children, step, totalSteps = 4, back = true, wide = false, compact = false }: Props) {
  const navigate = useNavigate()
  return (
    <main className="auth-page">
      <aside className="auth-universe" aria-label="Univers Brainet">
        <img className="universe-logo" src="/brand/brainet-mark.png" alt="Brainet" />
        <div className="universe-story">
          <p className="universe-quote">Les belles idées commencent par un échange.</p>
          <p className="universe-author">Léa Martin</p>
          <p className="universe-meta">Dans Écriture &amp; idées · il y a 2 h</p>
          <p className="universe-post">« Et si on partageait les petites choses qui nous ont inspirés aujourd’hui ? Je commence : une conversation inattendue. »</p>
          <p className="universe-stats">12 réactions&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;3 réponses</p>
        </div>
        <p className="universe-signature">Brainet · Des idées, des liens, votre monde.</p>
      </aside>
      <section className="auth-zone">
        <div className={`auth-panel ${wide ? 'auth-panel--wide' : ''} ${compact ? 'auth-panel--compact' : ''}`}>
          {step && (
            <div className="progression">
              <button type="button" onClick={() => navigate(-1)}>{back ? '← Retour     ' : ''}Étape {step} sur {totalSteps}</button>
              <div className="progression-dots" aria-hidden="true">
                {Array.from({ length: totalSteps }, (_, index) => <span key={index} className={index < step ? 'active' : ''} />)}
              </div>
            </div>
          )}
          {children}
        </div>
      </section>
    </main>
  )
}
