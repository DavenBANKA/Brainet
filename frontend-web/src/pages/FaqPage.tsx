import {
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Check,
  ChevronDown,
  Compass,
  Cookie,
  Copy,
  Copyright,
  FileText,
  Gift,
  HelpCircle,
  Link2,
  Lock,
  Mail,
  Moon,
  Scale,
  Search,
  Shield,
  Sparkles,
  Sun,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  FAQ_CATEGORIES,
  FAQ_ITEMS,
  FAQ_META,
  LEGAL_DOCUMENTS,
  type FaqCategory,
  type FaqCategoryId,
  type FaqItem,
} from '../data/faq'
import { authToken } from '../lib/api'
import { copyText } from '../lib/store'
import { readThemePreference, saveThemePreference } from '../lib/theme'
import './faq.css'

const CATEGORY_ICONS: Record<FaqCategory['icon'], LucideIcon> = {
  compass: Compass,
  'badge-check': BadgeCheck,
  gift: Gift,
  lock: Lock,
  cookie: Cookie,
  shield: Shield,
  scale: Scale,
  copyright: Copyright,
}

const QUICK_TOPICS = ['Badge Yann', 'Parrainage', '16 ans', 'Mobile Money', 'Supprimer mon compte', 'Appel']

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function itemMatches(item: FaqItem, query: string): boolean {
  if (!query) return true
  const haystack = normalize(
    [
      item.question,
      item.answer,
      item.source,
      item.note ?? '',
      ...(item.bullets ?? []),
      ...(item.table ? item.table.rows.flat() : []),
      ...item.keywords,
    ].join(' '),
  )
  return query.split(/\s+/).every((token) => haystack.includes(token))
}

/** Foire aux questions officielle de Yann — page publique lisible avec ou sans compte. */
export function FaqPage() {
  const navigate = useNavigate()
  const { hash } = useLocation()
  const searchRef = useRef<HTMLInputElement>(null)
  const loggedIn = Boolean(authToken())

  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<FaqCategoryId | 'all'>('all')
  const [openIds, setOpenIds] = useState<Set<string>>(() => {
    const initial = new Set<string>()
    const slug = window.location.hash.replace(/^#/, '')
    if (slug && FAQ_ITEMS.some((i) => i.id === slug)) initial.add(slug)
    else initial.add(FAQ_ITEMS[0].id)
    return initial
  })
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [copiedMail, setCopiedMail] = useState(false)
  const [isLight, setIsLight] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false
    return document.documentElement.dataset.theme === 'light' || readThemePreference() === 'light'
  })

  useEffect(() => {
    document.title = 'Foire aux questions (FAQ) · Yann'
  }, [])

  // Raccourci clavier « / » ou « Ctrl/⌘ + K » pour cibler la recherche
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchRef.current?.focus()
        return
      }
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // Ouverture automatique et défilement sur ancre #question-id
  useEffect(() => {
    const slug = hash.replace(/^#/, '')
    if (!slug) return
    const target = FAQ_ITEMS.find((i) => i.id === slug)
    if (!target) return
    setActiveCategory('all')
    setOpenIds((prev) => {
      const next = new Set(prev)
      next.add(target.id)
      return next
    })
    requestAnimationFrame(() => {
      document.getElementById(target.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
  }, [hash])

  const normalizedQuery = useMemo(() => normalize(query), [query])

  const countsByCategory = useMemo(() => {
    const map = new Map<FaqCategoryId, number>()
    for (const cat of FAQ_CATEGORIES) map.set(cat.id, 0)
    for (const item of FAQ_ITEMS) {
      if (itemMatches(item, normalizedQuery)) {
        map.set(item.category, (map.get(item.category) ?? 0) + 1)
      }
    }
    return map
  }, [normalizedQuery])

  const visibleItems = useMemo(
    () =>
      FAQ_ITEMS.filter(
        (item) =>
          (activeCategory === 'all' || item.category === activeCategory) && itemMatches(item, normalizedQuery),
      ),
    [activeCategory, normalizedQuery],
  )

  const groupedSections = useMemo(() => {
    return FAQ_CATEGORIES.map((category) => ({
      category,
      items: visibleItems.filter((item) => item.category === category.id),
    })).filter((group) => group.items.length > 0)
  }, [visibleItems])

  const featuredItems = useMemo(() => FAQ_ITEMS.filter((item) => item.featured), [])

  const allVisibleOpen = visibleItems.length > 0 && visibleItems.every((item) => openIds.has(item.id))

  const toggleItem = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAllVisible = () => {
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (allVisibleOpen) {
        for (const item of visibleItems) next.delete(item.id)
      } else {
        for (const item of visibleItems) next.add(item.id)
      }
      return next
    })
  }

  const jumpToQuestion = (item: FaqItem) => {
    setActiveCategory('all')
    setQuery('')
    setOpenIds((prev) => {
      const next = new Set(prev)
      next.add(item.id)
      return next
    })
    requestAnimationFrame(() => {
      document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
  }

  const handleCopyAnchor = (id: string) => {
    const url = `${window.location.origin}/faq#${id}`
    copyText(url, 'Lien de la question copié')
    setCopiedId(id)
    window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800)
  }

  const handleCopyEmail = () => {
    copyText(FAQ_META.email, 'Adresse e-mail copiée')
    setCopiedMail(true)
    window.setTimeout(() => setCopiedMail(false), 1800)
  }

  const toggleTheme = () => {
    const next = isLight ? 'dark' : 'light'
    saveThemePreference(next)
    setIsLight(!isLight)
  }

  const handleBack = () => {
    if (window.history.length > 1) navigate(-1)
    else navigate(loggedIn ? '/help' : '/')
  }

  const activeCategoryMeta =
    activeCategory === 'all' ? null : FAQ_CATEGORIES.find((c) => c.id === activeCategory) ?? null

  return (
    <div className="bn-faq">
      {/* En-tête collant */}
      <header className="bn-faq__header">
        <div className="bn-faq__header-inner">
          <div className="bn-faq__header-left">
            <button type="button" className="bn-faq__back" onClick={handleBack}>
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Retour</span>
            </button>
            <Link to={loggedIn ? '/home' : '/'} className="bn-faq__brand" aria-label="Accueil Yann">
              <span className="bn-faq__logo" aria-hidden="true" />
              <span className="bn-faq__brand-text">
                <span className="bn-faq__brand-name">Yann</span>
                <span className="bn-faq__brand-sep" aria-hidden="true">·</span>
                <span className="bn-faq__brand-sub">Centre d’aide &amp; FAQ</span>
              </span>
            </Link>
          </div>

          <div className="bn-faq__header-actions">
            <button
              type="button"
              className="bn-faq__icon-btn"
              onClick={toggleTheme}
              aria-label={isLight ? 'Passer en thème sombre' : 'Passer en thème clair'}
              title={isLight ? 'Thème sombre' : 'Thème clair'}
            >
              {isLight ? <Moon size={16} aria-hidden="true" /> : <Sun size={16} aria-hidden="true" />}
            </button>
            <Link to={loggedIn ? '/help/assistance' : '/login'} className="bn-faq__pill-cta">
              <HelpCircle size={15} aria-hidden="true" />
              <span>{loggedIn ? 'Assistance' : 'Se connecter'}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Héro éditorial + recherche instantanée */}
      <section className="bn-faq__hero" aria-labelledby="faq-title">
        <p className="bn-faq__kicker">
          <span className="bn-faq__kicker-dot" aria-hidden="true" />
          <span>
            {FAQ_META.publisher} · {FAQ_META.version} · En vigueur le {FAQ_META.effectiveDate}
          </span>
        </p>
        <h1 id="faq-title" className="bn-faq__title">
          Foire aux questions
        </h1>
        <p className="bn-faq__lead">
          Des réponses claires et vérifiées sur votre compte, le badge Yann, le parrainage, la protection des mineurs,
          vos données personnelles et les règles de la communauté.
        </p>

        <div className="bn-faq__search-wrap">
          <label className="bn-faq__search">
            <Search size={18} className="bn-faq__search-icon" aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              className="bn-faq__search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher une question, un sujet ou un mot-clé…"
              aria-label="Rechercher dans la FAQ"
            />
            {query ? (
              <button
                type="button"
                className="bn-faq__search-clear"
                onClick={() => {
                  setQuery('')
                  searchRef.current?.focus()
                }}
                aria-label="Effacer la recherche"
              >
                <X size={14} aria-hidden="true" />
              </button>
            ) : (
              <kbd className="bn-faq__kbd" aria-hidden="true">/</kbd>
            )}
          </label>

          <div className="bn-faq__search-meta" aria-label="Sujets fréquents">
            <span>Recherches fréquentes :</span>
            {QUICK_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                className="bn-faq__quick-chip"
                onClick={() => {
                  setActiveCategory('all')
                  setQuery(topic)
                }}
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Rail mobile collant des catégories */}
      <nav className="bn-faq__mobile-cats" aria-label="Catégories de la FAQ">
        <div className="bn-faq__mobile-cats-track">
          <button
            type="button"
            className={'bn-faq__cat-pill' + (activeCategory === 'all' ? ' is-active' : '')}
            onClick={() => setActiveCategory('all')}
          >
            Toutes ({FAQ_ITEMS.filter((i) => itemMatches(i, normalizedQuery)).length})
          </button>
          {FAQ_CATEGORIES.map((cat) => {
            const IconComp = CATEGORY_ICONS[cat.icon]
            const count = countsByCategory.get(cat.id) ?? 0
            return (
              <button
                key={cat.id}
                type="button"
                className={'bn-faq__cat-pill' + (activeCategory === cat.id ? ' is-active' : '')}
                onClick={() => setActiveCategory(cat.id)}
              >
                <IconComp size={14} aria-hidden="true" />
                <span>{cat.shortTitle}</span>
                <span>({count})</span>
              </button>
            )
          })}
        </div>
      </nav>

      {/* Corps principal : Sidebar Desktop + Contenu */}
      <main className="bn-faq__shell">
        <aside className="bn-faq__sidebar" aria-label="Navigation par catégorie">
          <div>
            <p className="bn-faq__nav-label">Catégories</p>
            <ul className="bn-faq__nav-list">
              <li>
                <button
                  type="button"
                  className={'bn-faq__nav-btn' + (activeCategory === 'all' ? ' is-active' : '')}
                  onClick={() => setActiveCategory('all')}
                >
                  <span className="bn-faq__nav-btn-left">
                    <BookOpen size={16} aria-hidden="true" />
                    <span>Toutes les questions</span>
                  </span>
                  <span className="bn-faq__nav-count">
                    {FAQ_ITEMS.filter((i) => itemMatches(i, normalizedQuery)).length}
                  </span>
                </button>
              </li>
              {FAQ_CATEGORIES.map((cat) => {
                const IconComp = CATEGORY_ICONS[cat.icon]
                const count = countsByCategory.get(cat.id) ?? 0
                return (
                  <li key={cat.id}>
                    <button
                      type="button"
                      className={'bn-faq__nav-btn' + (activeCategory === cat.id ? ' is-active' : '')}
                      onClick={() => setActiveCategory(cat.id)}
                    >
                      <span className="bn-faq__nav-btn-left">
                        <IconComp size={16} aria-hidden="true" />
                        <span>{cat.title}</span>
                      </span>
                      <span className="bn-faq__nav-count">{count}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="bn-faq__side-card">
            <p className="bn-faq__side-card-title">9 documents officiels · v2.0</p>
            <p className="bn-faq__side-card-text">
              Toutes les réponses de cette FAQ s’appuient directement sur les textes officiels de Yann en vigueur à
              compter du {FAQ_META.effectiveDate}.
            </p>
            <a href="#documents-officiels" className="bn-faq__side-link">
              Consulter la liste des documents
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>
        </aside>

        <div className="bn-faq__content">
          {/* Barre d'état et contrôle Tout déplier / Tout replier */}
          <div className="bn-faq__toolbar">
            <div className="bn-faq__toolbar-info">
              <span>
                <strong>{visibleItems.length}</strong>{' '}
                {visibleItems.length > 1 ? 'réponses affichées' : 'réponse affichée'}
              </span>
              {activeCategoryMeta ? (
                <button
                  type="button"
                  className="bn-faq__filter-tag"
                  onClick={() => setActiveCategory('all')}
                  title="Afficher toutes les catégories"
                >
                  <span>{activeCategoryMeta.title}</span>
                  <X size={12} aria-hidden="true" />
                </button>
              ) : null}
              {query.trim() ? (
                <button
                  type="button"
                  className="bn-faq__filter-tag"
                  onClick={() => setQuery('')}
                  title="Effacer la recherche"
                >
                  <span>« {query.trim()} »</span>
                  <X size={12} aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {visibleItems.length > 0 ? (
              <button type="button" className="bn-faq__toolbar-btn" onClick={toggleAllVisible}>
                {allVisibleOpen ? 'Tout replier' : 'Tout déplier'}
              </button>
            ) : null}
          </div>

          {/* Questions essentielles (affichées en vue globale sans recherche) */}
          {activeCategory === 'all' && !normalizedQuery ? (
            <section className="bn-faq__featured" aria-label="Questions essentielles">
              <p className="bn-faq__section-kicker">
                <Sparkles size={13} aria-hidden="true" />
                <span>Questions essentielles</span>
              </p>
              <div className="bn-faq__featured-grid">
                {featuredItems.map((item) => {
                  const cat = FAQ_CATEGORIES.find((c) => c.id === item.category)
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className="bn-faq__featured-card"
                      onClick={() => jumpToQuestion(item)}
                    >
                      <span className="bn-faq__featured-q">{item.question}</span>
                      <span className="bn-faq__featured-foot">
                        <span>{cat?.shortTitle}</span>
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          ) : null}

          {/* Sections & accordéons */}
          {groupedSections.length > 0 ? (
            groupedSections.map(({ category, items }) => {
              const IconComp = CATEGORY_ICONS[category.icon]
              return (
                <section
                  key={category.id}
                  id={`cat-${category.id}`}
                  className="bn-faq__group"
                  aria-labelledby={`heading-${category.id}`}
                >
                  <header className="bn-faq__group-head">
                    <span className="bn-faq__group-icon" aria-hidden="true">
                      <IconComp size={18} />
                    </span>
                    <div>
                      <h2 id={`heading-${category.id}`} className="bn-faq__group-title">
                        {category.title}
                      </h2>
                      <p className="bn-faq__group-desc">{category.description}</p>
                    </div>
                  </header>

                  <div className="bn-faq__list">
                    {items.map((item) => {
                      const isOpen = openIds.has(item.id)
                      const panelId = `panel-${item.id}`
                      return (
                        <article
                          key={item.id}
                          id={item.id}
                          className={'bn-faq__item' + (isOpen ? ' is-open' : '')}
                        >
                          <h3>
                            <button
                              type="button"
                              className="bn-faq__trigger"
                              aria-expanded={isOpen}
                              aria-controls={panelId}
                              onClick={() => toggleItem(item.id)}
                            >
                              <span className="bn-faq__question">{item.question}</span>
                              <span className="bn-faq__chevron" aria-hidden="true">
                                <ChevronDown size={15} />
                              </span>
                            </button>
                          </h3>

                          <div id={panelId} className="bn-faq__panel" role="region" aria-label={item.question}>
                            <div className="bn-faq__panel-inner">
                              <div className="bn-faq__body">
                                <p>{item.answer}</p>

                                {item.bullets?.length ? (
                                  <ul className="bn-faq__bullets">
                                    {item.bullets.map((bullet) => (
                                      <li key={bullet}>{bullet}</li>
                                    ))}
                                  </ul>
                                ) : null}

                                {item.table ? (
                                  <div className="bn-faq__table-wrap" tabIndex={0}>
                                    <table className="bn-faq__table">
                                      <thead>
                                        <tr>
                                          {item.table.headers.map((header) => (
                                            <th key={header}>{header}</th>
                                          ))}
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {item.table.rows.map((row) => (
                                          <tr key={row[0]}>
                                            {row.map((cell, idx) => (
                                              <td key={`${row[0]}-${idx}`}>{cell}</td>
                                            ))}
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                ) : null}

                                {item.note ? <p className="bn-faq__note">{item.note}</p> : null}

                                <div className="bn-faq__meta-row">
                                  <span className="bn-faq__source">
                                    <FileText size={13} aria-hidden="true" />
                                    <span>{item.source}</span>
                                  </span>
                                  <button
                                    type="button"
                                    className="bn-faq__copy-link"
                                    onClick={() => handleCopyAnchor(item.id)}
                                  >
                                    {copiedId === item.id ? (
                                      <>
                                        <Check size={12} aria-hidden="true" />
                                        <span>Lien copié</span>
                                      </>
                                    ) : (
                                      <>
                                        <Link2 size={12} aria-hidden="true" />
                                        <span>Copier le lien</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                </section>
              )
            })
          ) : (
            <section className="bn-faq__empty" role="status">
              <h3>Aucun résultat pour « {query.trim()} »</h3>
              <p>
                Essayez avec des termes plus généraux (par exemple : badge, parrainage, mineurs, cookies, appel) ou
                contactez directement notre équipe.
              </p>
              <div className="bn-faq__empty-actions">
                <button
                  type="button"
                  className="bn-faq__btn-primary"
                  onClick={() => {
                    setQuery('')
                    setActiveCategory('all')
                  }}
                >
                  Réinitialiser les filtres
                </button>
                <a href={`mailto:${FAQ_META.email}`} className="bn-faq__btn-secondary">
                  <Mail size={15} aria-hidden="true" />
                  <span>Écrire à {FAQ_META.email}</span>
                </a>
              </div>
            </section>
          )}

          {/* Bibliothèque des 9 documents officiels v2.0 */}
          <section id="documents-officiels" className="bn-faq__docs" aria-labelledby="docs-heading">
            <div className="bn-faq__docs-head">
              <h2 id="docs-heading">Documents officiels de référence</h2>
              <span>
                {FAQ_META.version} · En vigueur à compter du {FAQ_META.effectiveDate}
              </span>
            </div>

            <div className="bn-faq__docs-grid">
              {LEGAL_DOCUMENTS.map((doc) => (
                <article key={doc.id} className="bn-faq__doc-card">
                  <div className="bn-faq__doc-top">
                    <span className="bn-faq__doc-badge">{doc.version}</span>
                    <h3 className="bn-faq__doc-title">{doc.title}</h3>
                    <p className="bn-faq__doc-summary">{doc.summary}</p>
                  </div>
                  <div className="bn-faq__doc-actions">
                    <button
                      type="button"
                      className="bn-faq__doc-action"
                      onClick={() => {
                        setQuery('')
                        setActiveCategory(doc.category)
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                    >
                      <span>Voir les questions</span>
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </button>
                    {doc.route && (doc.route === '/cookies' || loggedIn) ? (
                      <Link to={doc.route} className="bn-faq__doc-action">
                        Ouvrir
                      </Link>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Carte Contact & Assistance */}
          <section className="bn-faq__contact" aria-labelledby="contact-heading">
            <div className="bn-faq__contact-copy">
              <h2 id="contact-heading">Vous n’avez pas trouvé votre réponse ?</h2>
              <p>
                Notre équipe reste à votre écoute pour toute question relative à votre compte, à un paiement, à vos
                données personnelles ou à la sécurité d’un membre — y compris si vous n’avez pas de compte Yann.
              </p>
              <div className="bn-faq__contact-delays">
                <span className="bn-faq__delay-pill">Badge &amp; paiements : accusé 48 h · réponse 15 j</span>
                <span className="bn-faq__delay-pill">Droits &amp; réclamations : réponse sous 30 j</span>
                <span className="bn-faq__delay-pill">Mineurs &amp; sécurité : traitement prioritaire</span>
              </div>
            </div>

            <div className="bn-faq__contact-actions">
              {loggedIn ? (
                <Link to="/help/assistance" className="bn-faq__btn-primary">
                  <HelpCircle size={16} aria-hidden="true" />
                  <span>Contacter l’assistance</span>
                </Link>
              ) : (
                <a href={`mailto:${FAQ_META.email}`} className="bn-faq__btn-primary">
                  <Mail size={16} aria-hidden="true" />
                  <span>Écrire à {FAQ_META.email}</span>
                </a>
              )}
              <button type="button" className="bn-faq__btn-secondary" onClick={handleCopyEmail}>
                {copiedMail ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                <span>{copiedMail ? 'Adresse copiée' : FAQ_META.email}</span>
              </button>
            </div>
          </section>
        </div>
      </main>

      {/* Pied de page sobre */}
      <footer className="bn-faq__footer">
        <div className="bn-faq__footer-inner">
          <span>
            Yann, une plateforme {FAQ_META.publisher} · {FAQ_META.location} · Directeur de la publication :{' '}
            {FAQ_META.director}
          </span>
          <div className="bn-faq__footer-links">
            <Link to="/cookies">Politique de cookies</Link>
            <Link to={loggedIn ? '/help/conditions' : '/terms'}>Conditions d’utilisation</Link>
            <Link to={loggedIn ? '/help/confidentialite' : '/terms'}>Confidentialité</Link>
            <a href={`mailto:${FAQ_META.email}`}>{FAQ_META.email}</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
