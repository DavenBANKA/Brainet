import { Eye, EyeOff } from 'lucide-react'
import { forwardRef, useState } from 'react'

type FieldProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string
  hint?: string
  error?: string
}

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  { label, hint, error, className = '', ...props }, ref,
) {
  return (
    <label className={`field ${error ? 'field--error' : ''} ${className}`}>
      <span>{label}</span>
      <input ref={ref} {...props} aria-invalid={Boolean(error)} aria-describedby={error ? `${props.name}-error` : undefined} />
      {(error || hint) && <small id={error ? `${props.name}-error` : undefined}>{error || hint}</small>}
    </label>
  )
})

export function PasswordField(props: FieldProps) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="password-wrap">
      <Field {...props} type={visible ? 'text' : 'password'} />
      <button type="button" className="password-toggle" onClick={() => setVisible((value) => !value)} aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
        {visible ? <EyeOff size={19} /> : <Eye size={19} />}
      </button>
    </div>
  )
}

export function PrimaryButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={`button button--primary ${props.className || ''}`} />
}

export function SecondaryButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={`button button--secondary ${props.className || ''}`} />
}
