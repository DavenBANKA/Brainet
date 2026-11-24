import { getLang, setLang } from '../lib/i18n'
import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { logoOfficiel } from '../lib/brandAssets'

type Props = {
  children: ReactNode
  /** Étape du parcours d’inscription (1 → 4) : « ← Retour     Étape n sur 4 » + points. */
  step?: number
  totalSteps?: number
  /** « ← Retour » devant l’étape (absent à l’étape 4). */
  back?: boolean
  /** Marge latérale de la zone de droite : 101 px (défaut) ou 111 px (formulaires longs). */
  narrow?: boolean
  /** Espacement vertical de la zone : 24 px (défaut) ou 14 px (formulaires longs). */
  tight?: boolean
  /** Contenu centré (W-008 bienvenue, W-011 résultat). */
  center?: boolean
}

/**
 * Coque des écrans de connexion (W-002 → W-012), d’après les auto-layouts du Figma :
 * « Univers Brainet » 778 px (p 56 / 68 / 64 / 72, justifié entre) + « Zone de démarrage » 662 px
 * (p 40 × 101 ou 111, centrée verticalement, gap 24 ou 14).
 */
export function AuthShell({ children, step, totalSteps = 4, back = true, narrow = false, tight = false, center = false }: Props) {
  const navigate = useNavigate()
  return (
    <main className="auth-page">
      <aside className="auth-universe" aria-label="Univers Brainet">
        <img className="auth-universe__logo" src={logoOfficiel} alt="Brainet" width={100} height={75} />
        <div className="auth-universe__story">
          <p className="auth-universe__quote">Les belles idées commencent par un échange.</p>
          <p className="auth-universe__author">Léa Martin</p>
          <p className="auth-universe__meta">Dans Écriture &amp; idées · il y a 2 h</p>
          <p className="auth-universe__post">« Et si on partageait les petites choses qui nous ont inspirés aujourd’hui ? Je commence : une conversation inattendue. »</p>
          <p className="auth-universe__meta auth-universe__stats">12 réactions{'     '}3 réponses</p>
        </div>
        <p className="auth-universe__signature">Brainet · Des idées, des liens, votre monde.</p>
        <button type="button" className="auth-lang" data-no-i18n onClick={() => setLang(getLang() === 'en' ? 'fr' : 'en')}>{getLang() === 'en' ? 'Français' : 'English'}</button>
      </aside>
      <section className={'auth-zone' + (narrow ? ' auth-zone--narrow' : '') + (tight ? ' auth-zone--tight' : '') + (center ? ' auth-zone--center' : '')}>
        {step ? (
          <div className="auth-progress">
            {back && step < totalSteps ? (
              <span className="auth-progress__label" style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
                <button type="button" onClick={() => navigate(-1)} aria-label="Retour" title="Retour" style={{ display: 'grid', placeItems: 'center', width: 32, height: 32, padding: 0, border: 0, borderRadius: '50%', background: 'transparent', color: 'inherit', cursor: 'pointer' }}>
                  <ArrowLeft size={20} aria-hidden="true" />
                </button>
                Étape {step} sur {totalSteps}
              </span>
            ) : (
              <span className="auth-progress__label">
                Étape {step} sur {totalSteps}
              </span>
            )}
            <span className="auth-progress__dots" aria-hidden="true">
              {Array.from({ length: totalSteps }, (_, i) => (
                <span key={i} className={i + 1 === step ? 'is-current' : undefined} />
              ))}
            </span>
          </div>
        ) : null}
        {children}
      </section>
    </main>
  )
}
