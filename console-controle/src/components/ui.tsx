import { useEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'
import { Check, Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { figmaAsset } from '../lib/figmaAssets'

/** Icône Lucide au trait de la maquette (1,5 px absolu). */
export function Lucide({ icon: Icon, size = 20, color, className }: { icon: typeof Check; size?: number; color?: string; className?: string }) {
  return <Icon size={size} strokeWidth={1.5} absoluteStrokeWidth color={color} className={className} aria-hidden="true" />
}

/** Icône exportée du Figma (src/assets/figma, intégrée au paquet). */
export function FigmaIcon({ name, size = 24, className, style }: { name: string; size?: number; className?: string; style?: React.CSSProperties }) {
  return <img src={figmaAsset(`${name}.svg`)} width={size} height={size} alt="" className={className} style={style} draggable={false} />
}

export function Spinner({ size = 20, color = 'currentColor' }: { size?: number; color?: string }) {
  return <Lucide icon={LoaderCircle} size={size} color={color} className="spin" />
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary'; loading?: boolean; loadingLabel?: string }
export function Button({ variant = 'primary', loading = false, loadingLabel, children, className = '', disabled, ...rest }: BtnProps) {
  return (
    <button className={`btn btn--${variant} ${className}`} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading && <Spinner color={variant === 'primary' ? '#000' : '#fff'} />}
      {loading ? loadingLabel ?? children : children}
    </button>
  )
}

export function LinkButton({ children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className="link" {...rest}>{children}</button>
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode; invalid?: boolean; action?: ReactNode }
export function Field({ label, hint, invalid, action, disabled, id, ...input }: FieldProps) {
  const fallbackId = useRef(`f-${Math.random().toString(36).slice(2)}`).current
  const fieldId = id || fallbackId
  return (
    <div className={`field${invalid ? ' is-invalid' : ''}${disabled ? ' is-disabled' : ''}`}>
      <label className="field__label" htmlFor={fieldId}>{label}</label>
      <div className={`field__box${action ? ' has-action' : ''}`}>
        <input id={fieldId} disabled={disabled} aria-invalid={invalid || undefined} aria-describedby={hint ? `${fieldId}-hint` : undefined} {...input} />
        {action}
      </div>
      {hint && <span className="field__hint" id={`${fieldId}-hint`}>{hint}</span>}
    </div>
  )
}

export function PasswordField(props: Omit<FieldProps, 'type' | 'action'>) {
  const [visible, setVisible] = useState(false)
  const [caps, setCaps] = useState(false)
  return (
    <Field
      {...props}
      type={visible ? 'text' : 'password'}
      onKeyUp={(e) => setCaps(e.getModifierState?.('CapsLock') ?? false)}
      hint={props.hint ?? (caps ? 'Verr Maj est activé.' : undefined)}
      action={
        <button type="button" className="eye" onClick={() => setVisible((v) => !v)} aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} disabled={props.disabled}>
          <Lucide icon={visible ? EyeOff : Eye} size={20} />
        </button>
      }
    />
  )
}

export function Checkbox({ checked, onChange, children, disabled }: { checked: boolean; onChange: (value: boolean) => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} className={`check${checked ? ' is-on' : ''}${disabled ? ' is-disabled' : ''}`} onClick={() => !disabled && onChange(!checked)} disabled={disabled}>
      <span className="check__box">{checked && <Lucide icon={Check} size={16} color="#000" />}</span>
      <span>{children}</span>
    </button>
  )
}

/** Saisie du code : 6 emplacements, une seule zone de saisie accessible. */
export function CodeInput({ value, onChange, invalid, disabled, label = 'Code de sécurité' }: { value: string; onChange: (v: string) => void; invalid?: boolean; disabled?: boolean; label?: string }) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { if (!disabled) ref.current?.focus() }, [disabled])
  const cells = Array.from({ length: 6 }, (_, i) => value[i] ?? '–')
  const state = invalid ? ' is-invalid' : value.length === 6 ? ' is-filled' : ' is-active'
  return (
    <div className="field">
      <label className="field__label" htmlFor="code-input">{label}</label>
      <div className={`code${state}`}>
        {cells.map((c, i) => <span key={i} className="code__cell" aria-hidden="true">{c}</span>)}
        <input
          id="code-input" ref={ref} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={value} disabled={disabled}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))} aria-invalid={invalid || undefined}
        />
      </div>
    </div>
  )
}

/** Compte à rebours « Nouveau code disponible dans 00:45 ». */
export function useCountdown(seconds: number) {
  const [left, setLeft] = useState(seconds)
  useEffect(() => { setLeft(seconds) }, [seconds])
  useEffect(() => {
    if (left <= 0) return
    const timer = setTimeout(() => setLeft((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [left])
  const label = `00:${String(Math.max(0, left)).padStart(2, '0')}`
  return { left, label, restart: (s: number) => setLeft(s) }
}

/**
 * Le Figma est dessiné sur une toile 1366 × 1024. Sous cette taille (1194 × 834, 1024 × 768…), la toile est réduite
 * proportionnellement : même composition, mêmes rapports de taille, aucun chevauchement.
 */
export function useCanvasScale() {
  const compute = () => Math.min(1, window.innerWidth / 1366, window.innerHeight / 1024)
  const [scale, setScale] = useState(compute)
  useEffect(() => {
    const onResize = () => setScale(compute())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return scale < 1 ? ({ zoom: scale, width: `calc(100vw / ${scale})`, height: `calc(100vh / ${scale})` } as React.CSSProperties) : undefined
}
