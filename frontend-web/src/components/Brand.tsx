import { Link } from 'react-router-dom'
import { logoOfficiel } from '../lib/brandAssets'

type BrandProps = { compact?: boolean }

export function Brand({ compact = false }: BrandProps) {
  return (
    <Link className={`brand ${compact ? 'brand--compact' : ''}`} to="/welcome" aria-label="Brainet, accueil">
      <img src={logoOfficiel} alt="" />
      {compact && <span>brainet</span>}
    </Link>
  )
}
