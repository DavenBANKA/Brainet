import { useEffect, useRef, type KeyboardEvent, type RefObject } from 'react'
import { searchTabs, type SearchTab } from '../../data/explore'
import { ClockGlyph, CloseGlyph, SearchGlyph } from './ExploreIcons'

type SearchFieldProps = {
  query: string
  /** Champ actif : contour 2 px et bouton « Annuler » (W-026C). */
  active: boolean
  onQueryChange: (q: string) => void
  onActivate: () => void
  onSubmit: () => void
  onCancel: () => void
  autoFocus?: boolean
  /** « Annuler » à droite du champ (saisie W-026C) ; masqué sur les résultats (W-027 → W-030). */
  showCancel?: boolean
  inputRef?: RefObject<HTMLInputElement | null>
}

/** « Champ de recherche · stable » + « Annuler · zone 44 ». Raccourci « / » pour y aller. */
export function SearchField({ query, active, onQueryChange, onActivate, onSubmit, onCancel, autoFocus, showCancel = true, inputRef }: SearchFieldProps) {
  const ownRef = useRef<HTMLInputElement>(null)
  const input = inputRef ?? ownRef

  useEffect(() => {
    if (autoFocus) input.current?.focus()
  }, [autoFocus, input])

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
      if (e.key === '/' && !typing) {
        e.preventDefault()
        input.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [input])

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && query.trim()) onSubmit()
    if (e.key === 'Escape') {
      onCancel()
      input.current?.blur()
    }
  }

  return (
    <div className="bn-search">
      <form
        role="search"
        className={'bn-search__field' + (active ? ' is-active' : '')}
        onSubmit={(e) => {
          e.preventDefault()
          if (query.trim()) onSubmit()
        }}
      >
        <SearchGlyph className="bn-search__icon" />
        <label className="sr-only" htmlFor="bn-search-input">
          Rechercher sur Brainet
        </label>
        <input
          ref={input}
          id="bn-search-input"
          className="bn-search__input"
          type="search"
          autoComplete="off"
          enterKeyHint="search"
          placeholder="Rechercher sur Brainet"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onFocus={onActivate}
          onKeyDown={onKeyDown}
        />
        <kbd className="bn-search__shortcut" aria-hidden="true">
          /
        </kbd>
        {active && query ? (
          <button
            type="button"
            className="bn-search__clear"
            aria-label="Effacer la recherche"
            onClick={() => {
              onQueryChange('')
              input.current?.focus()
            }}
          >
            <CloseGlyph />
          </button>
        ) : null}
      </form>
      {active && showCancel ? (
        <button type="button" className="bn-search__cancel" onClick={onCancel}>
          Annuler
        </button>
      ) : null}
    </div>
  )
}

/** « Onglets recherche » : Publications / Personnes / Communautés (140 px, indicateur 24 × 3). */
export function SearchTabs({ value, onChange }: { value: SearchTab; onChange: (t: SearchTab) => void }) {
  return (
    <div className="bn-search-tabs" role="tablist" aria-label="Type de résultats">
      {searchTabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={t.id === value}
          className={'bn-search-tabs__tab' + (t.id === value ? ' is-active' : '')}
          onClick={() => onChange(t.id)}
        >
          {t.label}
          <span className="bn-search-tabs__indicator" aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

/** Ligne « Brainet Explorer / Historique » : horloge, requête, « Retirer » + croix (zone 44). */
export function HistoryRow({ query, onPick, onRemove }: { query: string; onPick: () => void; onRemove: () => void }) {
  return (
    <li className="bn-history">
      <button type="button" className="bn-history__pick" onClick={onPick}>
        <ClockGlyph />
        <span className="bn-history__query">{query}</span>
      </button>
      <button type="button" className="bn-history__remove" onClick={onRemove} aria-label={`Retirer « ${query} » de l’historique`}>
        <span aria-hidden="true">Retirer</span>
        <CloseGlyph />
      </button>
    </li>
  )
}

/** « Message » d’état Explorer : titre 22, détail 15, action « Réessayer » (pastille 44). */
export function ExploreMessage({ title, text, action, actionWidth = 160, keys, className }: { title: string; text: string; action?: string; actionWidth?: number; keys?: string; className?: string }) {
  return (
    <div className={'bn-explore-msg' + (className ? ' ' + className : '')} role="status">
      <h2 className="bn-explore-msg__title">{title}</h2>
      <p className="bn-explore-msg__text">{text}</p>
      {keys ? <p className="bn-explore__keys">{keys}</p> : null}
      {action ? (
        <button type="button" className="bn-explore-msg__action" style={{ width: actionWidth }} onClick={() => window.location.reload()}>
          {action}
        </button>
      ) : null}
    </div>
  )
}

/** « Toast accessible » (W-027, W-028). */
export function ExploreToast({ children }: { children: string }) {
  return (
    <p className="bn-explore-toast" role="status">
      {children}
    </p>
  )
}
