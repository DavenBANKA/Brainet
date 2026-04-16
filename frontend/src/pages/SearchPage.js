import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
  Search,
  Loader2,
  Users,
  Globe,
  FileText,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { getAvatarUrl } from '../utils/imageUtils';
import './SearchPage.css';

const DEBOUNCE_MS = 380;

const emptyResults = { courses: [], groups: [], students: [], posts: [] };

const SearchPage = () => {
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const qParam = searchParams.get('q') || '';

  const [input, setInput] = useState(qParam);
  const [results, setResults] = useState(emptyResults);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    setInput(qParam);
  }, [qParam]);

  useEffect(() => {
    if (role === 'organization') return;

    const t = window.setTimeout(async () => {
      const q = input.trim();
      if (!user?.id) return;

      if (q.length < 2) {
        setLoading(false);
        setResults(emptyResults);
        setSearched(false);
        if (q.length === 0) setSearchParams({}, { replace: true });
        return;
      }

      setSearchParams({ q }, { replace: true });
      setLoading(true);
      try {
        const { data } = await axios.get(`/students/${user.id}/search`, {
          params: { q }
        });
        setResults({
          courses: data?.courses || [],
          groups: data?.groups || [],
          students: data?.students || [],
          posts: data?.posts || []
        });
        setSearched(true);
      } catch (e) {
        console.error('SearchPage:', e);
        setResults(emptyResults);
        setSearched(true);
      } finally {
        setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => window.clearTimeout(t);
  }, [input, user?.id, role, setSearchParams]);

  const hasAny =
    (results.posts?.length || 0) +
      (results.students?.length || 0) +
      (results.groups?.length || 0) >
    0;

  const initials = (name) => {
    if (!name) return '?';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const openProfile = (s) => {
    const id = s.uid || s.id;
    if (!id) return;
    navigate(`/dashboard/profile?user=${encodeURIComponent(id)}`);
  };

  const openGroup = (g) => {
    navigate(`/dashboard/group/${g.id}`);
  };

  const openPost = (post) => {
    navigate(`/dashboard/social?post=${encodeURIComponent(post.id)}`);
  };

  if (role === 'organization') {
    return (
      <div className="search-page">
        <div className="search-page__inner">
          <p className="search-page__muted">
            La recherche globale est disponible pour les comptes membres.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="search-page">
      <div className="search-page__inner">
        <header className="search-page__header">
          <div className="search-page__title-row">
            <div className="search-page__icon-wrap" aria-hidden>
              <Search size={22} strokeWidth={2} />
            </div>
            <div>
              <h1 className="search-page__title">Recherche</h1>
              <p className="search-page__subtitle">
                Membres, publications et communautés Brainet
              </p>
            </div>
          </div>

          <div className="search-page__field-wrap">
            <Search size={20} className="search-page__field-icon" strokeWidth={2} />
            <input
              type="search"
              className="search-page__input"
              placeholder="Nom, mot-clé, contenu de post…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              aria-label="Recherche sur Brainet"
            />
            {loading && (
              <Loader2 size={20} className="search-page__input-spinner" aria-hidden />
            )}
          </div>
          <p className="search-page__hint">
            Au moins 2 caractères. Résultats mis à jour pendant la saisie.
          </p>
        </header>

        <div className="search-page__body">
        {input.trim().length > 0 && input.trim().length < 2 && (
          <p className="search-page__muted search-page__pad">Saisissez encore un caractère.</p>
        )}

        {searched && !loading && !hasAny && input.trim().length >= 2 && (
          <div className="search-page__empty">
            <Sparkles size={36} strokeWidth={1.5} className="search-page__empty-icon" />
            <p className="search-page__empty-title">Aucun résultat précis</p>
            <p className="search-page__empty-text">
              Essayez d’autres termes ou vérifiez l’orthographe.
            </p>
          </div>
        )}

        {hasAny && (
          <div className="search-page__sections">
            {results.posts?.length > 0 && (
              <section className="search-page__section" aria-labelledby="sec-posts">
                <div className="search-page__section-head">
                  <FileText size={18} strokeWidth={2} />
                  <h2 id="sec-posts" className="search-page__section-title">
                    Publications
                  </h2>
                  <span className="search-page__badge">{results.posts.length}</span>
                </div>
                <ul className="search-page__list">
                  {results.posts.map((post) => (
                    <li key={post.id}>
                      <button
                        type="button"
                        className="search-page__card search-page__card--post"
                        onClick={() => openPost(post)}
                      >
                        <div className="search-page__post-main">
                          <p className="search-page__post-snippet">{post.snippet}</p>
                          <div className="search-page__post-meta">
                            <span className="search-page__post-author">
                              {post.author?.name || 'Membre'}
                            </span>
                            {post.media_type && post.media_type !== 'text' && (
                              <span className="search-page__pill">{post.media_type}</span>
                            )}
                          </div>
                        </div>
                        <ChevronRight size={18} className="search-page__chev" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {results.students?.length > 0 && (
              <section className="search-page__section" aria-labelledby="sec-users">
                <div className="search-page__section-head">
                  <Users size={18} strokeWidth={2} />
                  <h2 id="sec-users" className="search-page__section-title">
                    Membres
                  </h2>
                  <span className="search-page__badge">{results.students.length}</span>
                </div>
                <ul className="search-page__list">
                  {results.students.map((s) => (
                    <li key={s.id || s.uid}>
                      <button
                        type="button"
                        className="search-page__card search-page__card--user"
                        onClick={() => openProfile(s)}
                      >
                        <div className="search-page__avatar">
                          {s.avatar_url ? (
                            <img src={getAvatarUrl(s.avatar_url)} alt="" />
                          ) : (
                            <span>{initials(s.name)}</span>
                          )}
                        </div>
                        <div className="search-page__user-text">
                          <span className="search-page__user-name">{s.name}</span>
                          {s.headline && (
                            <span className="search-page__user-headline">{s.headline}</span>
                          )}
                        </div>
                        <ChevronRight size={18} className="search-page__chev" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {results.groups?.length > 0 && (
              <section className="search-page__section" aria-labelledby="sec-groups">
                <div className="search-page__section-head">
                  <Globe size={18} strokeWidth={2} />
                  <h2 id="sec-groups" className="search-page__section-title">
                    Communautés
                  </h2>
                  <span className="search-page__badge">{results.groups.length}</span>
                </div>
                <ul className="search-page__list">
                  {results.groups.map((g) => (
                    <li key={g.id}>
                      <button
                        type="button"
                        className="search-page__card search-page__card--group"
                        onClick={() => openGroup(g)}
                      >
                        <div className="search-page__group-icon" aria-hidden>
                          <Globe size={18} strokeWidth={2} />
                        </div>
                        <div className="search-page__group-text">
                          <span className="search-page__group-name">{g.name}</span>
                          {g.description && (
                            <span className="search-page__group-desc">
                              {g.description.length > 120
                                ? `${g.description.slice(0, 120)}…`
                                : g.description}
                            </span>
                          )}
                        </div>
                        <ChevronRight size={18} className="search-page__chev" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
        </div>
      </div>
    </div>
  );
};

export default SearchPage;
