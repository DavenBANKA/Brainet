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
import { ExploreMessage, ExploreToast, SearchField, SearchTabs } from '../../features/explore/SearchParts'
import '../../features/explore/explore.css'
import { AppLayout } from '../../layout/AppLayout'
import { Avatar } from '../../ui/Avatar'
import { Menu } from '../../ui/Menu'
import { DiscoverColumn } from './Explore'
import { VerifiedMark } from '../../ui/VerifiedMark'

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
function PublicationResults({ query, onSearch, state }: { query: string; onSearch: (q: string) => void; state?: string }) {
  const [filter, setFilter] = useState<FormatFilter>('Tous les formats')
  const formats = formatsByFilter[filter]
  const tiles = formats ? publicationResults.filter((t) => formats.includes(t.format)) : publicationResults
  return (
    <>
      <div className="bn-explore__summary">
        <h2 className="bn-explore__summary-title">{state === 'chargement' ? `Recherche de « ${query} » · chargement…` : `Publications autour de « ${query} »`}</h2>
        <FilterButton options={formatFilters} value={filter} onChange={setFilter} />
      </div>
      <div className="bn-explore__body">
        {state === 'erreur' ? (
          <ExploreMessage
            className="bn-explore-msg--results"
            title="Impossible d’afficher les résultats"
            text={`La recherche « ${query} » et le filtre « ${filter} » sont conservés.`}
            action="Réessayer"
            actionWidth={118}
          />
        ) : (
          <div className="bn-explore__main">
            <ul className={'bn-explore__grid bn-explore__grid--results' + (state === 'plus' ? ' bn-explore__grid--more' : '')} aria-label={`Publications autour de ${query}`}>
              {tiles.map((t, i) => (
                <li key={t.id}>
                  <ExploreTile
                    tile={t}
                    variant="results"
                    fullSource={state === 'plus'}
                    state={state === 'chargement' || (state === 'plus' && i === 6) ? 'loading' : state === 'indisponible' && i === 0 ? 'unavailable' : undefined}
                  />
                </li>
              ))}
            </ul>
            {state === 'plus' ? <p className="bn-explore__pagination">Chargement de nouvelles publications…</p> : null}
          </div>
        )}
        <aside className="bn-explore__aside" aria-label="Découvertes">
          <DiscoverColumn onSearch={onSearch} />
        </aside>
      </div>
      {state === 'indisponible' ? <ExploreToast>Un contenu n’est plus accessible. Les autres résultats restent disponibles.</ExploreToast> : null}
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

function PersonRow({ result, loading }: { result: PersonResult; loading?: boolean }) {
  const [relation, setRelation] = useState(result.relation)
  const { person } = result
  if (loading) {
    return (
      <li className="bn-person bn-person--loading" aria-busy="true">
        <span className="bn-person__avatar bn-person__avatar--loading" />
        <span className="bn-person__identity">
          <span className="bn-person__name">Chargement…</span>
          <span className="bn-person__handle">{'\u200b'}</span>
          <span className="bn-person__bio">{'\u200b'}</span>
          <span className="bn-person__note">{'\u200b'}</span>
        </span>
        {result.relation !== 'soi' ? (
          <span className={'bn-person__action' + (result.relation === 'suivre' ? ' is-primary' : '')}>En cours…</span>
        ) : null}
      </li>
    )
  }
  return (
    <li className="bn-person">
      <Link to={`/u/${person.handle}`} className="bn-person__link">
        <Avatar person={person} size={48} className="bn-person__avatar" />
        <span className="bn-person__identity">
          <span className="bn-person__name">
            {person.name}
            <VerifiedMark show={person.verified} />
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

function PeopleResults({ query, onSearch, state }: { query: string; onSearch: (q: string) => void; state?: string }) {
  const [filter, setFilter] = useState<(typeof accountFilters)[number]>('Tous les comptes')
  const list = personResults.filter((r) =>
    filter === 'Comptes suivis' ? r.relation === 'abonne' : filter === 'Comptes avec badge' ? Boolean(r.badge) : true,
  )
  // Échec du suivi : la demande refusée (compte privé) remonte en tête (Figma W-028).
  if (state === 'echec-suivi') list.sort((x, y) => Number(y.relation === 'demander') - Number(x.relation === 'demander'))
  return (
    <>
      <div className="bn-explore__summary">
        <h2 className="bn-explore__summary-title">{state === 'chargement' ? 'Recherche de personnes en cours…' : `Personnes autour de « ${query} »`}</h2>
        <FilterButton options={accountFilters} value={filter} onChange={setFilter} />
      </div>
      <div className="bn-explore__body">
        <ul className="bn-people" aria-label={`Personnes autour de ${query}`}>
          {list.map((r) => (
            <PersonRow key={r.person.id} result={r} loading={state === 'chargement'} />
          ))}
        </ul>
        <aside className="bn-explore__aside" aria-label="Découvertes">
          <DiscoverColumn onSearch={onSearch} />
        </aside>
      </div>
      {state === 'echec-suivi' ? <ExploreToast>La demande n’a pas été envoyée. Réessayez.</ExploreToast> : null}
    </>
  )
}

/* ── W-029 ── */
const accessNote: Record<CommunityAccess, string> = {
  ouverte: 'Accès ouvert',
  'sur-demande': 'Admission sur demande · Validation requise',
  membre: 'Accès ouvert',
}

function CommunityRow({ community, failed, unavailable }: { community: (typeof communityResults)[number]; failed?: boolean; unavailable?: boolean }) {
  const [access, setAccess] = useState<CommunityAccess | 'demande'>(community.access)
  const label = access === 'ouverte' ? 'Rejoindre' : access === 'sur-demande' ? 'Demander à rejoindre' : access === 'demande' ? 'Demande envoyée' : 'Membre'
  return (
    <li className="bn-community">
      <img className="bn-community__thumb" src="/media/photos/community-cape-coast.webp" width={72} height={72} alt="" loading="lazy" />
      <div className="bn-community__identity">
        <h3 className="bn-community__name">{community.name}</h3>
        <p className="bn-community__meta">{community.meta}</p>
        {unavailable ? (
          <p className="bn-community__description">Cette communauté n’est plus disponible.</p>
        ) : (
          <>
            {community.description ? <p className="bn-community__description">{community.description}</p> : null}
            <p className="bn-community__access">{accessNote[community.access]}</p>
          </>
        )}
      </div>
      <div className="bn-community__actions">
        <button
          type="button"
          disabled={unavailable}
          className={'bn-community__join' + (access === 'membre' || access === 'demande' ? ' is-member' : '') + (failed ? ' is-failed' : '') + (unavailable ? ' is-unavailable' : '')}
          aria-pressed={access === 'membre' || access === 'demande'}
          onClick={() =>
            setAccess((a) => (a === 'ouverte' ? 'membre' : a === 'sur-demande' ? 'demande' : a === 'demande' ? 'sur-demande' : community.access === 'membre' ? 'membre' : 'ouverte'))
          }
        >
          {failed ? 'Réessayer' : unavailable ? 'Indisponible' : label}
        </button>
        {unavailable ? null : (
          <Link to={`/c/${community.id}`} className="bn-community__view">
            Voir
          </Link>
        )}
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

function CommunityResults({ query, state }: { query: string; state?: string }) {
  return (
    <div className="bn-results-split bn-results-split--communities">
      <div className="bn-results-split__main">
        <p className="bn-results-split__label">{state === 'chargement' ? 'Recherche des communautés…' : `Communautés publiques · “${query}”`}</p>
        {state === 'erreur' ? (
          <p className="bn-results-split__label bn-results-split__label--error" role="alert">
            ! L’adhésion a échoué. Votre recherche est conservée.
          </p>
        ) : null}
        <ul className="bn-communities" aria-label={`Communautés publiques autour de ${query}`} aria-busy={state === 'chargement' || undefined}>
          {state === 'chargement'
            ? communityResults.map((c) => (
                <li key={c.id} className="bn-community bn-community--loading">
                  <span className="bn-community__thumb bn-community__thumb--loading" />
                  <span className="bn-community__skeleton">
                    <span style={{ width: 220 }} />
                    <span style={{ width: 340 }} />
                    <span style={{ width: 180 }} />
                  </span>
                  <span className="bn-community__loading">Chargement…</span>
                </li>
              ))
            : communityResults.map((c, i) => <CommunityRow key={c.id} community={c} failed={state === 'erreur' && i === 0} unavailable={state === 'indisponible' && i === 0} />)}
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
function NoResults({ query, tab, onEdit, network }: { query: string; tab: SearchTab; onEdit: () => void; network?: boolean }) {
  const noun = tabNoun[tab]
  const title = tab === 'personnes' ? 'Aucun compte trouvé' : `Aucune ${noun} trouvée`
  const text = tab === 'personnes' ? `Aucun compte ne correspond à “${query}”.` : tab === 'communautes' ? `Aucune communauté publique ne correspond à “${query}”.` : `Aucune ${noun} ne correspond à “${query}”.`
  return (
    <div className="bn-results-split bn-results-split--empty">
      <div className="bn-results-split__main">
        {network ? (
          <div className="bn-empty bn-empty--network" role="alert">
            <span className="bn-empty__icon bn-empty__icon--error" aria-hidden="true">
              !
            </span>
            <h2 className="bn-empty__title">Impossible de charger les résultats</h2>
            <p className="bn-empty__text">La connexion a été interrompue. Votre recherche est conservée.</p>
            <button type="button" className="bn-empty__action bn-empty__action--primary" onClick={() => window.location.reload()}>
              Réessayer
            </button>
          </div>
        ) : (
          <div className="bn-empty" role="status">
            <span className="bn-empty__icon" aria-hidden="true">
              ?
            </span>
            <h2 className="bn-empty__title">{title}</h2>
            <p className="bn-empty__text">{text}</p>
            <p className="bn-empty__text">Essayez un autre mot ou vérifiez l’orthographe.</p>
            <button type="button" className="bn-empty__action" onClick={onEdit}>
              Modifier la recherche
            </button>
          </div>
        )}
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
  /** États (W-027 → W-030). */
  state?: string
}

/** W-027 → W-030 — Résultats de recherche (Publications, Personnes, Communautés, aucun résultat). */
export function ExploreResults({ query, tab, empty, state }: ExploreResultsProps) {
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
          <NoResults query={query} tab={tab} onEdit={() => input.current?.focus()} network={state === 'erreur-reseau'} />
        ) : tab === 'publications' ? (
          <PublicationResults query={query} onSearch={go} state={state} />
        ) : tab === 'personnes' ? (
          <PeopleResults query={query} onSearch={go} state={state} />
        ) : (
          <CommunityResults query={query} state={state} />
        )}
      </div>
    </AppLayout>
  )
}
