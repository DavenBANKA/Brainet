import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  accountFilters,
  communityResults,
  formatFilters,
  formatsByFilter,
  personResults,
  publicationResults,
  type CommunityAccess,
  type FormatFilter,
  type PersonResult,
  type Relation,
  type SearchTab,
} from '../../data/explore'
import { ExploreTile } from '../../features/explore/ExploreTile'
import { SearchField, SearchTabs } from '../../features/explore/SearchParts'
import '../../features/explore/explore.css'
import { AppLayout } from '../../layout/AppLayout'
import { Avatar } from '../../ui/Avatar'
import { Menu } from '../../ui/Menu'
import { DiscoverColumn } from './Explore'

/** Les trois catégories sont féminines : « Aucune … trouvée ». */
const tabNoun: Record<SearchTab, string> = {
  publications: 'publication',
  personnes: 'personne',
  communautes: 'communauté',
}

/** « Tous les formats ⌄ » / « Tous les comptes ⌄ » : filtre ouvert dans un menu contextuel. */
function FilterButton<T extends string>({ options, value, onChange }: { options: readonly T[]; value: T; onChange: (v: T) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <span className="bn-filter">
      <button type="button" className="bn-explore__summary-action" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {value} ⌄
      </button>
      {open ? (
        <Menu
          compact
          label="Filtrer les résultats"
          className="bn-filter__menu"
          onClose={() => setOpen(false)}
          entries={options.map((o) => ({
            label: o,
            onSelect: () => {
              onChange(o)
              setOpen(false)
            },
          }))}
        />
      ) : null}
    </span>
  )
}

/* ── W-027 ── */
function PublicationResults({ query, onSearch }: { query: string; onSearch: (q: string) => void }) {
  const [filter, setFilter] = useState<FormatFilter>('Tous les formats')
  const formats = formatsByFilter[filter]
  const tiles = formats ? publicationResults.filter((t) => formats.includes(t.format)) : publicationResults
  return (
    <>
      <div className="bn-explore__summary">
        <h2 className="bn-explore__summary-title">Publications autour de « {query} »</h2>
        <FilterButton options={formatFilters} value={filter} onChange={setFilter} />
      </div>
      <div className="bn-explore__body">
        <ul className="bn-explore__grid bn-explore__grid--results" aria-label={`Publications autour de ${query}`}>
          {tiles.map((t) => (
            <li key={t.id}>
              <ExploreTile tile={t} variant="results" />
            </li>
          ))}
        </ul>
        <aside className="bn-explore__aside" aria-label="Découvertes">
          <DiscoverColumn onSearch={onSearch} />
        </aside>
      </div>
    </>
  )
}

/* ── W-028 ── */
const relationLabel: Record<Exclude<Relation, 'soi'>, string> = {
  suivre: 'Suivre',
  abonne: 'Abonné',
  demander: 'Demander',
  demande: 'Demandé',
}

const nextRelation: Record<Exclude<Relation, 'soi'>, Relation> = {
  suivre: 'abonne',
  abonne: 'suivre',
  demander: 'demande',
  demande: 'demander',
}

function PersonRow({ result }: { result: PersonResult }) {
  const [relation, setRelation] = useState(result.relation)
  const { person } = result
  return (
    <li className="bn-person">
      <Link to={`/u/${person.handle}`} className="bn-person__link">
        <Avatar person={person} size={48} className="bn-person__avatar" />
        <span className="bn-person__identity">
          <span className="bn-person__name">
            {person.name}
            {result.badge ? `  ${result.badge}` : ''}
          </span>
          <span className="bn-person__handle">
            @{person.handle}
            {result.handleNote ? ` · ${result.handleNote}` : ''}
          </span>
          <span className="bn-person__bio">{result.bio}</span>
          {result.followsYou ? <span className="bn-person__note">Vous suit</span> : null}
        </span>
      </Link>
      {relation !== 'soi' ? (
        <button
          type="button"
          className={'bn-person__action' + (relation === 'suivre' ? ' is-primary' : '')}
          aria-pressed={relation === 'abonne' || relation === 'demande'}
          aria-label={`${relationLabel[relation]} — ${person.name}`}
          onClick={() => setRelation(nextRelation[relation])}
        >
          {relationLabel[relation]}
        </button>
      ) : null}
    </li>
  )
}

function PeopleResults({ query, onSearch }: { query: string; onSearch: (q: string) => void }) {
  const [filter, setFilter] = useState<(typeof accountFilters)[number]>('Tous les comptes')
  const list = personResults.filter((r) =>
    filter === 'Comptes suivis' ? r.relation === 'abonne' : filter === 'Comptes avec badge' ? Boolean(r.badge) : true,
  )
  return (
    <>
      <div className="bn-explore__summary">
        <h2 className="bn-explore__summary-title">Personnes autour de « {query} »</h2>
        <FilterButton options={accountFilters} value={filter} onChange={setFilter} />
      </div>
      <div className="bn-explore__body">
        <ul className="bn-people" aria-label={`Personnes autour de ${query}`}>
          {list.map((r) => (
            <PersonRow key={r.person.id} result={r} />
          ))}
        </ul>
        <aside className="bn-explore__aside" aria-label="Découvertes">
          <DiscoverColumn onSearch={onSearch} />
        </aside>
      </div>
    </>
  )
}

/* ── W-029 ── */
const accessNote: Record<CommunityAccess, string> = {
  ouverte: 'Accès ouvert',
  'sur-demande': 'Admission sur demande · Validation requise',
  membre: 'Accès ouvert',
}

function CommunityRow({ community }: { community: (typeof communityResults)[number] }) {
  const [access, setAccess] = useState<CommunityAccess | 'demande'>(community.access)
  const label = access === 'ouverte' ? 'Rejoindre' : access === 'sur-demande' ? 'Demander à rejoindre' : access === 'demande' ? 'Demande envoyée' : 'Membre'
  return (
    <li className="bn-community">
      <img className="bn-community__thumb" src="/media/photos/community-cape-coast.png" width={72} height={72} alt="" loading="lazy" />
      <div className="bn-community__identity">
        <h3 className="bn-community__name">{community.name}</h3>
        <p className="bn-community__meta">{community.meta}</p>
        {community.description ? <p className="bn-community__description">{community.description}</p> : null}
        <p className="bn-community__access">{accessNote[community.access]}</p>
      </div>
      <div className="bn-community__actions">
        <button
          type="button"
          className={'bn-community__join' + (access === 'membre' || access === 'demande' ? ' is-member' : '')}
          aria-pressed={access === 'membre' || access === 'demande'}
          onClick={() =>
            setAccess((a) => (a === 'ouverte' ? 'membre' : a === 'sur-demande' ? 'demande' : a === 'demande' ? 'sur-demande' : community.access === 'membre' ? 'membre' : 'ouverte'))
          }
        >
          {label}
        </button>
        <Link to={`/c/${community.id}`} className="bn-community__view">
          Voir
        </Link>
      </div>
    </li>
  )
}

/** Colonne « Contexte public » (W-029, W-030). */
function PublicContext({ title, intro, items, subtitle, note }: { title: string; intro: string; items: string[]; subtitle: string; note: string }) {
  return (
    <aside className="bn-public-context" aria-label={title}>
      <h2 className="bn-public-context__title">{title}</h2>
      <p className="bn-public-context__text">{intro}</p>
      <ul className="bn-public-context__list">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
      <h3 className="bn-public-context__subtitle">{subtitle}</h3>
      <p className="bn-public-context__text">{note}</p>
      <p className="bn-public-context__legal">
        <Link to="/help">Brainet</Link> · <Link to="/help/confidentialite">Confidentialité</Link> · <Link to="/help/conditions">Conditions</Link>
      </p>
    </aside>
  )
}

function CommunityResults({ query }: { query: string }) {
  return (
    <div className="bn-results-split bn-results-split--communities">
      <div className="bn-results-split__main">
        <p className="bn-results-split__label">Communautés publiques · “{query}”</p>
        <ul className="bn-communities" aria-label={`Communautés publiques autour de ${query}`}>
          {communityResults.map((c) => (
            <CommunityRow key={c.id} community={c} />
          ))}
        </ul>
      </div>
      <PublicContext
        title="Explorer les communautés"
        intro="Des lieux publics pour échanger autour de vos passions."
        items={['Photographie', 'Arts et création', 'Nature et environnement']}
        subtitle="Votre espace, vos choix"
        note="Les communautés affichées sont publiques. Certaines valident les demandes d’adhésion."
      />
    </div>
  )
}

/* ── W-030 ── */
function NoResults({ query, tab, onEdit }: { query: string; tab: SearchTab; onEdit: () => void }) {
  const noun = tabNoun[tab]
  return (
    <div className="bn-results-split bn-results-split--empty">
      <div className="bn-results-split__main">
        <div className="bn-empty" role="status">
          <span className="bn-empty__icon" aria-hidden="true">
            ?
          </span>
          <h2 className="bn-empty__title">Aucune {noun} trouvée</h2>
          <p className="bn-empty__text">
            Aucune {noun} ne correspond à “{query}”.
          </p>
          <p className="bn-empty__text">Essayez un autre mot ou vérifiez l’orthographe.</p>
          <button type="button" className="bn-empty__action" onClick={onEdit}>
            Modifier la recherche
          </button>
        </div>
      </div>
      <PublicContext
        title="Recherche sur Brainet"
        intro="Découvrez des publications, des personnes et des communautés publiques."
        items={['Publications', 'Personnes', 'Communautés publiques']}
        subtitle="Une recherche, trois catégories"
        note="Changez de catégorie ou reformulez votre recherche. Votre requête reste conservée."
      />
    </div>
  )
}

type ExploreResultsProps = {
  query: string
  tab: SearchTab
  /** Forcer l’état « sans résultat » (W-030) ; sinon déduit des données. */
  empty?: boolean
}

/** W-027 → W-030 — Résultats de recherche (Publications, Personnes, Communautés, aucun résultat). */
export function ExploreResults({ query, tab, empty }: ExploreResultsProps) {
  const navigate = useNavigate()
  const input = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState(query)

  const go = (q: string, t: SearchTab = tab) => {
    const v = q.trim()
    if (v) navigate(`/explore/recherche?q=${encodeURIComponent(v)}&onglet=${t}`)
  }

  const isEmpty = empty ?? false
  const publicTone = tab === 'communautes' || isEmpty

  return (
    <AppLayout section="explore" variant="surface" navTone={publicTone ? 'public' : 'explore'}>
      <div className={'bn-explore bn-explore--results' + (publicTone ? ' bn-explore--public' : '')}>
        <header className="bn-explore__header">
          <h1 className="bn-explore__title">Explorer</h1>
        </header>
        <SearchField
          inputRef={input}
          query={draft}
          active
          showCancel={false}
          onQueryChange={setDraft}
          onActivate={() => undefined}
          onSubmit={() => go(draft)}
          onCancel={() => setDraft(query)}
        />
        <SearchTabs value={tab} onChange={(t) => go(query, t)} />
        {isEmpty ? (
          <NoResults query={query} tab={tab} onEdit={() => input.current?.focus()} />
        ) : tab === 'publications' ? (
          <PublicationResults query={query} onSearch={go} />
        ) : tab === 'personnes' ? (
          <PeopleResults query={query} onSearch={go} />
        ) : (
          <CommunityResults query={query} />
        )}
      </div>
    </AppLayout>
  )
}
