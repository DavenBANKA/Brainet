import type { ComponentType } from 'react'

type ScreenModule = { default: ComponentType }

const screenModules = import.meta.glob<ScreenModule>('../pages/screens/W*.tsx', { eager: true })

export function NumberedScreen({ id }: { id: number }) {
  const code = String(id).padStart(3, '0')
  const module = screenModules[`../pages/screens/W${code}.tsx`]
  if (!module) return <p>Écran W-{code} introuvable.</p>
  const Component = module.default
  return <Component />
}
