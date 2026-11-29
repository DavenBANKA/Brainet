import { Link, useParams, useSearchParams } from 'react-router-dom'
import { screens } from './registry'

/** Aperçu d’un écran par son numéro Figma (/screen/13), utilisé pour la recette visuelle. */
export function ScreenPreview() {
  const id = Number(useParams().id)
  const [params] = useSearchParams()
  const entry = screens[id]
  if (!entry) {
    return (
      <main style={{ padding: 48 }}>
        <p>W-{String(id).padStart(3, '0')} n’est pas encore livré.</p>
        <p style={{ marginTop: 12 }}>
          <Link to="/screens">Voir les écrans livrés</Link>
        </p>
      </main>
    )
  }
  const state = params.get('etat')
  const Screen = (state && entry.states?.[state]) || entry.component
  return <Screen />
}

export function ScreenIndex() {
  return (
    <main style={{ padding: 48, lineHeight: 1.8 }}>
      <h1 style={{ fontSize: 24, marginBottom: 16 }}>Écrans livrés</h1>
      <ul>
        {Object.entries(screens).map(([id, s]) => (
          <li key={id}>
            <Link to={`/screen/${id}`}>
              W-{id.padStart(3, '0')} — {s.title}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
