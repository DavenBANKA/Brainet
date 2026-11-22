import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { discoverCommunities, discoverPeople, discoverTiles, popularCombined, recentSearches, searchHistory, type SearchTab } from '../../data/explore'
import { ExploreTile } from '../../features/explore/ExploreTile'
import { ExploreMessage, HistoryRow, SearchField, SearchTabs } from '../../features/explore/SearchParts'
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
  /** États (W-026) : chargement progressif, erreur, hors connexion, indisponible, recherche active… */
  state?: string
}

/** W-026 — Explorer : grille éditoriale 3 colonnes, recherche, découvertes. */
export function Explore({ initialMode = 'browse', initialQuery = '', state }: ExploreProps) {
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
  const summaryTitle =
    state === 'recherche-vide'
      ? 'Commencer une recherche'
      : state === 'historique-vide'
        ? 'Aucune recherche récente'
        : state === 'chargement-recherche' || state === 'erreur-recherche'
          ? `Recherche de « ${query} »`
          : 'Recherches récentes'
  const browseTitle = state === 'chargement' ? 'Découvertes en cours de chargement' : state === 'hors-connexion' ? 'Hors connexion' : 'À découvrir'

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
                <h2 className="bn-explore__summary-title">{summaryTitle}</h2>
                {history.length && state !== 'recherche-vide' && state !== 'historique-vide' ? (
                  <button type="button" className="bn-explore__summary-action" onClick={() => setHistory([])}>
                    Effacer tout
                  </button>
                ) : null}
              </div>
              <div className="bn-explore__typing">
                {state === 'recherche-vide' ? (
                  <ExploreMessage title="Que souhaitez-vous découvrir ?" text="Recherchez des publications, des personnes ou des communautés." keys="Entrée pour rechercher · Échap pour annuler" />
                ) : state === 'historique-vide' ? (
                  <ExploreMessage title="Votre prochaine découverte commence ici" text="Recherchez des publications, des personnes ou des communautés." />
                ) : state === 'erreur-recherche' ? (
                  <ExploreMessage title="La recherche n’a pas abouti" text={`Votre requête « ${query} » est conservée. Réessayez.`} action="Réessayer" />
                ) : state === 'chargement-recherche' ? (
                  <>
                    <ExploreMessage title="Recherche en cours…" text="Nous recherchons des publications, des personnes et des communautés." />
                    <ul className="bn-explore__history" aria-busy="true">
                      {[0, 1, 2].map((i) => (
                        <HistoryRow key={i} query="Chargement des suggestions…" onPick={() => undefined} onRemove={() => undefined} />
                      ))}
                    </ul>
                  </>
                ) : history.length ? (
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
                {state ? null : (
                  <>
                    <p className="bn-explore__hint">Recherchez des publications, des personnes ou des communautés.</p>
                    <p className="bn-explore__keys">Entrée pour rechercher · Échap pour annuler</p>
                  </>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="bn-explore__summary">
                <h2 className="bn-explore__summary-title">{browseTitle}</h2>
                <span className="bn-explore__summary-meta">Pour vous</span>
              </div>
              <div className="bn-explore__body">
                {state === 'erreur' ? (
                  <ExploreMessage className="bn-explore-msg--grid" title="Impossible de charger les découvertes" text="Vos recherches restent disponibles. Réessayez dans un instant." action="Réessayer" />
                ) : (
                  <div className="bn-explore__main">
                    <ul className={'bn-explore__grid' + (state === 'hors-connexion' ? ' bn-explore__grid--offline' : '')} aria-label="À découvrir">
                      {discoverTiles.map((t, i) => (
                        <li key={t.id}>
                          <ExploreTile
                            tile={t}
                            fullSource={state === 'hors-connexion'}
                            state={state === 'chargement' && i > 1 ? 'loading' : state === 'indisponible' && i === 0 ? 'unavailable' : undefined}
                          />
                        </li>
                      ))}
                    </ul>
                    {state === 'hors-connexion' ? <p className="bn-explore__pagination">Vous êtes hors connexion. Les contenus déjà chargés restent visibles.</p> : null}
                  </div>
                )}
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
