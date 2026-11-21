import { Eye, EyeOff } from 'lucide-react'
import { forwardRef, useState, type ReactNode } from 'react'

type FieldProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string
  hint?: string
  error?: string
  /** Préfixe dans le contrôle (« @ » du pseudo). */
  prefix?: string
  /** Élément à droite dans le contrôle (bouton œil). */
  trailing?: ReactNode
}

/** « Brainet / Champ » : libellé 13/20 + contrôle 50 px (contour 18 %, rayon 12, p 14) + aide 12/18. */
export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  { label, hint, error, prefix, trailing, className = '', ...props }, ref,
) {
  const describedBy = error || hint ? `${props.name}-aide` : undefined
  return (
    <label className={`auth-field ${error ? 'auth-field--error' : ''} ${className}`}>
      <span className="auth-field__label">{label}</span>
      <span className="auth-field__control">
        {prefix ? <span className="auth-field__prefix">{prefix}</span> : null}
        <input ref={ref} {...props} aria-invalid={Boolean(error)} aria-describedby={describedBy} />
        {trailing}
      </span>
      {error || hint ? (
        <small className="auth-field__hint" id={describedBy}>
          {error ? `⊗  ${error}` : hint}
        </small>
      ) : null}
    </label>
  )
})

export function PasswordField(props: FieldProps) {
  const [visible, setVisible] = useState(false)
  return (
    <Field
      {...props}
      type={visible ? 'text' : 'password'}
      trailing={
        <button type="button" className="auth-field__eye" onClick={() => setVisible((v) => !v)} aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
          {visible ? <EyeOff size={18} strokeWidth={1.5} /> : <Eye size={18} strokeWidth={1.5} />}
        </button>
      }
    />
  )
}

export function PrimaryButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={`auth-btn auth-btn--primary ${props.className || ''}`} />
}

export function SecondaryButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={`auth-btn auth-btn--secondary ${props.className || ''}`} />
}

export function TextButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...props} className={`auth-btn auth-btn--text ${props.className || ''}`} />
}

/** « Brainet / Case à cocher » : case 18 px (contour 36 %, rayon 4), texte 12/18 secondaire. */
export function Check({ children, checked, onChange }: { children: ReactNode; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="auth-check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="auth-check__box" aria-hidden="true" />
      <span className="auth-check__label">{children}</span>
    </label>
  )
}
