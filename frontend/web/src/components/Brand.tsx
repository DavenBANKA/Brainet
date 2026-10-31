import { Link } from 'react-router-dom'

type BrandProps = { compact?: boolean }

export function Brand({ compact = false }: BrandProps) {
  return (
    <Link className={`brand ${compact ? 'brand--compact' : ''}`} to="/welcome" aria-label="Brainet, accueil">
      <img src="/brand/brainet-mark.png" alt="" />
      {compact && <span>brainet</span>}
    </Link>
  )
}
