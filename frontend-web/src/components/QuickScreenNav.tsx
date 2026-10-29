import { useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Compass, Home, Layers, X } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { screenTitles } from '../data/screens'

const allScreens = Array.from({ length: 125 }, (_, i) => {
  const id = i + 1
  return {
    id,
    code: `W-${String(id).padStart(3, '0')}`,
    title: screenTitles[id] || (id <= 12 ? 'Connexion & Démarrage' : 'Brainet'),
  }
})

export function QuickScreenNav() {
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)

  // Extract current screen number if on /screen/:id
  const match = location.pathname.match(/\/screen\/(\d+)/)
  const currentId = match ? parseInt(match[1], 10) : null

  const handleSelect = (screenId: number) => {
    navigate(`/screen/${screenId}`)
    setOpen(false)
  }

  const handlePrev = () => {
    if (currentId && currentId > 1) {
      navigate(`/screen/${currentId - 1}`)
    } else {
      navigate('/screen/1')
    }
  }

  const handleNext = () => {
    if (currentId && currentId < 125) {
      navigate(`/screen/${currentId + 1}`)
    } else {
      navigate('/screen/13')
    }
  }

  return (
    <aside className={`quick-screen-nav-root ${open ? 'expanded' : 'collapsed'}`} aria-label="Navigateur rapide Brainet">
      {open ? (
        <div className="quick-screen-card">
          <div className="quick-screen-header">
            <div className="quick-screen-title-col">
              <strong>Navigateur 125 Écrans</strong>
              <small>Brainet Web (W-001 à W-125)</small>
            </div>
            <button className="quick-screen-close" onClick={() => setOpen(false)} title="Fermer">
              <X size={16} />
            </button>
          </div>

          <div className="quick-screen-selector-wrap">
            <label htmlFor="screen-jump-select">Sauter directement à un écran :</label>
            <select
              id="screen-jump-select"
              value={currentId || ''}
              onChange={(e) => handleSelect(Number(e.target.value))}
              className="quick-screen-select"
            >
              <option value="" disabled>-- Choisir un écran (W-001 à W-125) --</option>
              <optgroup label="Lot 1 : Connexion & Démarrage (W-001 à W-012)">
                {allScreens.slice(0, 12).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} · {s.title}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Lot 2 : Accueil & Publications (W-013 à W-025)">
                {allScreens.slice(12, 25).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} · {s.title}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Lot 3 : Explorer & Recherche (W-026 à W-031)">
                {allScreens.slice(25, 31).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} · {s.title}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Lot 4 : Reels & Vidéos (W-032 à W-036)">
                {allScreens.slice(31, 36).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} · {s.title}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Lot 5 : Messages & Espaces (W-037 à W-059)">
                {allScreens.slice(36, 59).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} · {s.title}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Lot 6 : Création & Format Combiné (W-060 à W-087)">
                {allScreens.slice(59, 87).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} · {s.title}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Lot 7 : Profils, Réseaux & Activité (W-088 à W-096)">
                {allScreens.slice(87, 96).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} · {s.title}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Lot 8 : Paramètres, Badge & Légal (W-097 à W-125)">
                {allScreens.slice(96, 125).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} · {s.title}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div className="quick-screen-nav-buttons">
            <button
              className="quick-screen-action-btn"
              onClick={handlePrev}
              disabled={Boolean(currentId && currentId <= 1)}
            >
              <ChevronLeft size={16} /> Précédent
            </button>
            <button className="quick-screen-action-btn" onClick={() => navigate('/home')}>
              <Home size={16} /> Accueil
            </button>
            <button
              className="quick-screen-action-btn primary"
              onClick={handleNext}
              disabled={Boolean(currentId && currentId >= 125)}
            >
              Suivant <ChevronRight size={16} />
            </button>
          </div>

          <div className="quick-screen-footer">
            <span className="quick-demo-pill">Mode local autonome</span>
            <small>Route : {location.pathname}</small>
          </div>
        </div>
      ) : (
        <button className="quick-screen-launcher-pill" onClick={() => setOpen(true)}>
          <Compass size={18} />
          <span>{currentId ? `Écran W-${String(currentId).padStart(3, '0')}` : 'Écrans 1 à 125'}</span>
          <ChevronDown size={14} />
        </button>
      )}
    </aside>
  )
}
