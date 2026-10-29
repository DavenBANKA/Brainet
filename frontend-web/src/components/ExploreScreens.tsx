import { useState } from 'react'
import { BadgeCheck, CircleAlert, Flame, Heart, MessageCircle, Play, Search, TrendingUp, Users, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

const demoGrid = [
  { id: '1', type: 'image', span: true, src: 'https://picsum.photos/seed/exp-ghana-1/800/1200', likes: '2,4 k', comments: '142' },
  { id: '2', type: 'reel', span: false, src: 'https://picsum.photos/seed/exp-accra-2/600/600', likes: '890', comments: '64' },
  { id: '3', type: 'image', span: false, src: 'https://picsum.photos/seed/exp-art-3/600/600', likes: '1,2 k', comments: '98' },
  { id: '4', type: 'image', span: false, src: 'https://picsum.photos/seed/exp-ocean-4/600/600', likes: '3,1 k', comments: '210' },
  { id: '5', type: 'reel', span: false, src: 'https://picsum.photos/seed/exp-street-5/600/600', likes: '450', comments: '38' },
  { id: '6', type: 'image', span: true, src: 'https://picsum.photos/seed/exp-portrait-6/800/1200', likes: '5,8 k', comments: '430' },
  { id: '7', type: 'image', span: false, src: 'https://picsum.photos/seed/exp-food-7/600/600', likes: '760', comments: '51' },
  { id: '8', type: 'image', span: false, src: 'https://picsum.photos/seed/exp-dance-8/600/600', likes: '1,9 k', comments: '165' },
  { id: '9', type: 'reel', span: false, src: 'https://picsum.photos/seed/exp-sunset-9/600/600', likes: '2,8 k', comments: '189' },
]

const demoPeople = [
  { id: 'p1', name: 'Léa Martin', handle: 'leamartin', bio: 'Photographe documentaire & voyages', followers: '18,4 k', verified: true },
  { id: 'p2', name: 'Koffi Amah', handle: 'koffi.amah', bio: 'Architecte d’intérieur, Lomé', followers: '9,2 k', verified: true },
  { id: 'p3', name: 'Ama Mensah', handle: 'amam', bio: 'Créatrice de récits visuels', followers: '24,1 k', verified: true },
  { id: 'p4', name: 'Ali Diallo', handle: 'aliprod', bio: 'Vidéaste & motion designer', followers: '6,7 k', verified: false },
]

const demoCommunities = [
  { id: 'c1', name: 'Photographes d’Afrique de l’Ouest', members: '4 820 membres', description: 'Échange de techniques, spots photo et retours critiques.' },
  { id: 'c2', name: 'Créateurs & Indépendants', members: '12 400 membres', description: 'Entraide, collaboration et projets innovants sur le continent.' },
  { id: 'c3', name: 'Architecture & Design Urbain', members: '3 150 membres', description: 'Patrimoine contemporain et futur des villes africaines.' },
]

const demoTrends = [
  { tag: '#BrainetCreators', count: '14,2 k publications', category: 'Communauté' },
  { tag: '#CoteOuest', count: '8,9 k publications', category: 'Voyage' },
  { tag: '#DesignAfricain', count: '6,4 k publications', category: 'Design' },
  { tag: '#LumiereDoree', count: '3,8 k publications', category: 'Photographie' },
  { tag: '#CinemaIndependant', count: '2,1 k publications', category: 'Cinéma' },
]

export function ExploreScreen({ id }: { id: number }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState(id === 27 ? 'Léa Martin' : id === 28 ? 'Photographie' : id === 29 ? 'Ama' : id === 30 ? 'Design' : '')
  const [activeTab, setActiveTab] = useState(
    id === 28 ? 'publications' : id === 29 ? 'personnes' : id === 30 ? 'communautes' : id === 31 ? 'tendances' : 'tout'
  )
  const [following, setFollowing] = useState<Record<string, boolean>>({})

  function toggleFollow(userId: string) {
    setFollowing(prev => ({ ...prev, [userId]: !prev[userId] }))
  }

  return (
    <section className="explore-container" data-screen={`W-${String(id).padStart(3, '0')}`}>
      {/* Barre de recherche conforme Figma */}
      <div className="explore-search-bar">
        <Search className="search-icon" />
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Rechercher des créateurs, des publications, des communautés…"
          autoFocus={id === 27}
        />
        {query && (
          <button className="clear-search" onClick={() => setQuery('')} aria-label="Effacer">
            <X />
          </button>
        )}
      </div>

      {/* Onglets de filtrage */}
      <div className="explore-tabs">
        {[
          { key: 'tout', label: 'Tout' },
          { key: 'publications', label: 'Publications' },
          { key: 'personnes', label: 'Personnes' },
          { key: 'communautes', label: 'Communautés' },
          { key: 'tendances', label: 'Tendances' },
        ].map(tab => (
          <button
            key={tab.key}
            className={`explore-tab ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Vue W-026 : Grille d'exploration asymétrique */}
      {(id === 26 || (activeTab === 'tout' && !query)) && (
        <div className="explore-masonry">
          {demoGrid.map(item => (
            <div
              key={item.id}
              className={`explore-tile ${item.span ? 'explore-tile--span' : ''}`}
              onClick={() => navigate('/screen/16')}
            >
              <img src={item.src} alt="Contenu découverte" />
              {item.type === 'reel' && (
                <span className="tile-badge-reel">
                  <Play />
                </span>
              )}
              <div className="tile-overlay">
                <span><Heart /> {item.likes}</span>
                <span><MessageCircle /> {item.comments}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Vue W-027 : Suggestions & Recherches récentes */}
      {(id === 27 || (activeTab === 'tout' && query && id !== 26)) && (
        <div className="explore-suggestions">
          <div className="suggestion-section">
            <span className="section-title">Recherches récentes</span>
            <div className="recent-pills">
              {['Léa Martin', '#LumiereDoree', 'Design Africain', 'Koffi Amah'].map(item => (
                <button key={item} className="recent-pill" onClick={() => setQuery(item)}>
                  {item}
                </button>
              ))}
            </div>
          </div>
          <div className="suggestion-section">
            <span className="section-title">Créateurs suggérés</span>
            <div className="people-results">
              {demoPeople.slice(0, 3).map(p => (
                <div key={p.id} className="person-card">
                  <div className="person-avatar">{p.name.slice(0, 2).toUpperCase()}</div>
                  <div className="person-info">
                    <strong className="person-name">
                      {p.name} {p.verified && <BadgeCheck className="verified-badge" />}
                    </strong>
                    <span className="person-handle">@{p.handle}</span>
                    <p className="person-bio">{p.bio}</p>
                  </div>
                  <button
                    className={`follow-button ${following[p.id] ? 'active' : ''}`}
                    onClick={() => toggleFollow(p.id)}
                  >
                    {following[p.id] ? 'Abonné' : 'Suivre'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Vue W-028 : Résultats Publications */}
      {(id === 28 || activeTab === 'publications') && (
        <div className="explore-masonry">
          {demoGrid.map(item => (
            <div key={item.id} className="explore-tile" onClick={() => navigate('/screen/17')}>
              <img src={item.src} alt="Résultat publication" />
              <div className="tile-overlay">
                <span><Heart /> {item.likes}</span>
                <span><MessageCircle /> {item.comments}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Vue W-029 : Résultats Personnes */}
      {(id === 29 || activeTab === 'personnes') && (
        <div className="people-results">
          {demoPeople.map(p => (
            <div key={p.id} className="person-card">
              <div className="person-avatar">{p.name.slice(0, 2).toUpperCase()}</div>
              <div className="person-info">
                <strong className="person-name">
                  {p.name} {p.verified && <BadgeCheck className="verified-badge" />}
                </strong>
                <span className="person-handle">@{p.handle} · {p.followers} abonnés</span>
                <p className="person-bio">{p.bio}</p>
              </div>
              <button
                className={`follow-button ${following[p.id] ? 'active' : ''}`}
                onClick={() => toggleFollow(p.id)}
              >
                {following[p.id] ? 'Abonné' : 'Suivre'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Vue W-030 : Résultats Communautés */}
      {(id === 30 || activeTab === 'communautes') && (
        <div className="communities-results">
          {demoCommunities.map(c => (
            <div key={c.id} className="community-card">
              <div className="community-icon"><Users /></div>
              <div className="community-info">
                <strong className="community-name">{c.name}</strong>
                <span className="community-members">{c.members}</span>
                <p className="community-desc">{c.description}</p>
              </div>
              <button className="join-button">Rejoindre</button>
            </div>
          ))}
        </div>
      )}

      {/* Vue W-031 : Tendances */}
      {(id === 31 || activeTab === 'tendances') && (
        <div className="trends-results">
          <div className="trends-header">
            <Flame className="flame-icon" />
            <h2>Tendances du moment</h2>
          </div>
          <div className="trends-list">
            {demoTrends.map((t, idx) => (
              <div key={t.tag} className="trend-item" onClick={() => setQuery(t.tag)}>
                <span className="trend-rank">{String(idx + 1).padStart(2, '0')}</span>
                <div className="trend-info">
                  <span className="trend-category">{t.category}</span>
                  <strong className="trend-tag">{t.tag}</strong>
                  <span className="trend-count">{t.count}</span>
                </div>
                <TrendingUp className="trend-arrow" />
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
