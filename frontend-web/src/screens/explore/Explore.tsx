import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { discoverCommunities, discoverPeople, discoverTiles, popularCombined, recentSearches, searchHistory, type SearchTab } from '../../data/explore'
import { ExploreTile } from '../../features/explore/ExploreTile'
import { HistoryRow, SearchField, SearchTabs } from '../../features/explore/SearchParts'
import '../../features/explore/explore.css'
import { AppLayout } from '../../layout/AppLayout'
import { Avatar } from '../../ui/Avatar'
import { BottomSheet } from '../../ui/BottomSheet'

/** Colonne « Découvertes · contexte » (≥ 1440) — reprise dans le panneau « Découvertes » sous 1148 px. */
export function DiscoverColumn({ onSearch }: { onSearch: (q: string) => void }) {
  return (
    <div className="bn-discover">
      <h2 className="bn-discover__title">Recherches récentes</h2>
      <ul className="bn-discover__list">
        {recentSearches.map((q) => (
          <li key={q}>
            <button type="button" className="bn-discover__recent" onClick={() => onSearch(q)}>
              {q}
            </button>
          </li>
        ))}
      </ul>
      <h2 className="bn-discover__title">Des regards à découvrir</h2>
      <ul className="bn-discover__list">
        {discoverPeople.map(({ person, bio }) => (
          <li key={person.id}>
            <Link to={`/u/${person.handle}`} className="bn-discover__person">
              <Avatar person={person} size={36} />
              <span className="bn-discover__identity">
                <span className="bn-discover__name">{person.name}</span>
                <span className="bn-discover__meta">{bio}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="bn-discover__title">Communautés</h2>
      <ul className="bn-discover__list">
        {discoverCommunities.map((c) => (
          <li key={c.id}>
            <Link to={`/c/${c.id}`} className="bn-discover__community">
              <span className="bn-discover__community-name">{c.name}</span>
              <span className="bn-discover__meta">{c.members}</span>
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="bn-discover__title">Combinés populaires</h2>
      <ExploreTile tile={popularCombined} variant="aside" />
    </div>
  )
}

type ExploreProps = {
  /** typing : recherche active, historique affiché (W-026C). */
  initialMode?: 'browse' | 'typing'
  initialQuery?: string
}

/** W-026 — Explorer : grille éditoriale 3 colonnes, recherche, découvertes. */
export function Explore({ initialMode = 'browse', initialQuery = '' }: ExploreProps) {
  const navigate = useNavigate()
  const [mode, setMode] = useState(initialMode)
  const [query, setQuery] = useState(initialQuery)
  const [tab, setTab] = useState<SearchTab>('publications')
  const [history, setHistory] = useState(searchHistory)
  const [panel, setPanel] = useState(false)

  const search = (q: string, t: SearchTab = tab) => {
    const v = q.trim()
    if (!v) return
    navigate(`/explore/recherche?q=${encodeURIComponent(v)}&onglet=${t}`)
  }

  const cancel = () => {
    setMode('browse')
    setQuery('')
  }

  const typing = mode === 'typing'

  return (
    <>
      <AppLayout section="explore" variant="surface" navTone="explore" dimmed={panel}>
        <div className={'bn-explore' + (typing ? ' is-typing' : '')}>
          <header className="bn-explore__header">
            <h1 className="bn-explore__title">Explorer</h1>
            {!typing ? (
              <button type="button" className="bn-explore__panel-toggle" onClick={() => setPanel(true)} aria-haspopup="dialog">
                Découvertes
              </button>
            ) : null}
          </header>

          <SearchField
            query={query}
            active={typing}
            autoFocus={initialMode === 'typing'}
            onQueryChange={setQuery}
            onActivate={() => setMode('typing')}
            onSubmit={() => search(query)}
            onCancel={cancel}
          />

          {typing ? (
            <>
              <SearchTabs value={tab} onChange={setTab} />
              <div className="bn-explore__summary">
                <h2 className="bn-explore__summary-title">Recherches récentes</h2>
                {history.length ? (
                  <button type="button" className="bn-explore__summary-action" onClick={() => setHistory([])}>
                    Effacer tout
                  </button>
                ) : null}
              </div>
              <div className="bn-explore__typing">
                {history.length ? (
                  <ul className="bn-explore__history">
                    {history.map((q) => (
                      <HistoryRow
                        key={q}
                        query={q}
                        onPick={() => search(q)}
                        onRemove={() => setHistory((h) => h.filter((x) => x !== q))}
                      />
                    ))}
                  </ul>
                ) : null}
                <p className="bn-explore__hint">Recherchez des publications, des personnes ou des communautés.</p>
                <p className="bn-explore__keys">Entrée pour rechercher · Échap pour annuler</p>
              </div>
            </>
          ) : (
            <>
              <div className="bn-explore__summary">
                <h2 className="bn-explore__summary-title">À découvrir</h2>
                <span className="bn-explore__summary-meta">Pour vous</span>
              </div>
              <div className="bn-explore__body">
                <ul className="bn-explore__grid" aria-label="À découvrir">
                  {discoverTiles.map((t) => (
                    <li key={t.id}>
                      <ExploreTile tile={t} />
                    </li>
                  ))}
                </ul>
                <aside className="bn-explore__aside" aria-label="Découvertes">
                  <DiscoverColumn onSearch={(q) => search(q)} />
                </aside>
              </div>
            </>
          )}
        </div>
      </AppLayout>
      {panel ? (
        <BottomSheet title="Découvertes" onClose={() => setPanel(false)} height={640}>
          <DiscoverColumn onSearch={(q) => search(q)} />
        </BottomSheet>
      ) : null}
    </>
  )
}
