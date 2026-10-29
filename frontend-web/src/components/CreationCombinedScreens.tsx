import { useState } from 'react'
import { ArrowLeft, Check, ChevronLeft, ChevronRight, FileText, GripVertical, Image, MapPin, MessageCircle, MoreHorizontal, Palette, Play, Plus, Sliders, Sparkles, Trash2, Upload, Users, Video, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

type CombinedPart = {
  id: string
  type: 'post' | 'memo'
  text: string
  image?: string
  bg?: string
}

export function CreationCombinedScreen({ id }: { id: number }) {
  const navigate = useNavigate()

  // État de création studio (W-060 à W-073)
  const [selectedFormat, setSelectedFormat] = useState<'post' | 'reel' | 'moment' | 'combine'>(
    id === 60 ? 'post' : id >= 74 ? 'combine' : 'post'
  )
  const [cropRatio, setCropRatio] = useState<'1:1' | '4:5' | '16:9'>('1:1')
  const [filter, setFilter] = useState<'normal' | 'warm' | 'cool' | 'mono'>('normal')
  const [caption, setCaption] = useState(
    id === 65 ? 'Une belle après-midi d’échange et d’apprentissage.' : ''
  )
  const [memoBg, setMemoBg] = useState<'dark' | 'gradient1' | 'gradient2' | 'accent'>('dark')
  const [memoText, setMemoText] = useState(
    id === 69 ? 'Parfois, les idées les plus simples sont celles qui créent le plus d’impact.' : ''
  )
  const [location, setLocation] = useState(id === 68 ? 'Accra, Ghana' : '')
  const [progress, setProgress] = useState(id === 71 ? 72 : 100)
  const [showExitConfirm, setShowExitConfirm] = useState(id === 73)
  const [advancedSettings, setAdvancedSettings] = useState({ hideLikes: false, disableComments: false })

  // État format combiné (W-074 à W-087)
  const [combineTitle, setCombineTitle] = useState(
    id >= 75 ? 'Ce qui nous inspire aujourd’hui' : ''
  )
  const [combineSummary, setCombineSummary] = useState(
    id >= 83 ? 'Un voyage visuel et textuel à travers les littoraux ouest-africains.' : ''
  )
  const [parts, setParts] = useState<CombinedPart[]>([
    { id: 'p1', type: 'post', text: 'Première étape au bord de l’océan. La lumière change tout.', image: 'https://picsum.photos/seed/comb-part-1/800/600' },
    { id: 'p2', type: 'memo', text: '« Chaque rivage raconte une mémoire collective que l’on redécouvre à chaque traversée. »', bg: 'gradient1' },
    { id: 'p3', type: 'post', text: 'Fin de journée avec les artisans pêcheurs d’Elmina.', image: 'https://picsum.photos/seed/comb-part-3/800/600' },
  ])
  const [activePreviewIndex, setActivePreviewIndex] = useState(0)

  function movePart(index: number, delta: number) {
    const target = index + delta
    if (target < 0 || target >= parts.length) return
    const next = [...parts]
    const temp = next[index]
    next[index] = next[target]
    next[target] = temp
    setParts(next)
  }

  function removePart(index: number) {
    setParts(parts.filter((_, i) => i !== index))
  }

  function addPart(type: 'post' | 'memo') {
    setParts([
      ...parts,
      {
        id: String(Date.now()),
        type,
        text: type === 'memo' ? 'Écrivez votre pensée ici…' : 'Légende de la publication…',
        image: type === 'post' ? 'https://picsum.photos/seed/new-part/800/600' : undefined,
      },
    ])
  }

  // W-060 à W-073 : Studio de Création
  if (id <= 73) {
    return (
      <div className="creation-studio-view" data-screen={`W-${String(id).padStart(3, '0')}`}>
        {/* En-tête */}
        <header className="studio-header">
          <button className="icon-btn" onClick={() => setShowExitConfirm(true)} aria-label="Fermer"><X /></button>
          <h2>{id === 60 ? 'Créer' : id === 69 ? 'Créer un Mémo' : id === 72 ? 'Publication envoyée' : 'Nouvelle publication'}</h2>
          {id < 71 && (
            <button className="primary-pill-btn" onClick={() => navigate('/screen/71')}>
              {id === 65 ? 'Publier' : 'Suivant'}
            </button>
          )}
        </header>

        {/* W-060 : Sélecteur de formats */}
        {id === 60 && (
          <div className="creation-formats-grid">
            <div className="format-card active" onClick={() => navigate('/screen/61')}>
              <Image className="format-card-icon" />
              <h3>Publication</h3>
              <p>Partagez jusqu'à 10 photos ou vidéos avec légende et filtres.</p>
              <span>Continuer <ChevronRight /></span>
            </div>
            <div className="format-card" onClick={() => navigate('/screen/32')}>
              <Video className="format-card-icon" />
              <h3>Reel</h3>
              <p>Format vidéo vertical immersif plein écran avec son original.</p>
              <span>Continuer <ChevronRight /></span>
            </div>
            <div className="format-card" onClick={() => navigate('/screen/25')}>
              <Sparkles className="format-card-icon" />
              <h3>Moment</h3>
              <p>Une histoire éphémère visible 24 heures pour ouvrir une conversation.</p>
              <span>Continuer <ChevronRight /></span>
            </div>
            <div className="format-card combine-highlight" onClick={() => navigate('/screen/74')}>
              <Palette className="format-card-icon" />
              <h3>Combiné</h3>
              <p>Le format exclusif Brainet : assemblez Posts et Mémos en une seule histoire.</p>
              <span>Découvrir <ChevronRight /></span>
            </div>
          </div>
        )}

        {/* W-061 : Galerie / Upload */}
        {id === 61 && (
          <div className="upload-dropzone-panel">
            <div className="dropzone-box">
              <Upload className="drop-icon" />
              <h3>Glissez vos photos et vidéos ici</h3>
              <p>Sélectionnez jusqu'à 10 médias depuis votre appareil.</p>
              <button className="upload-select-btn" onClick={() => navigate('/screen/62')}>
                Choisir depuis l'appareil
              </button>
              <button className="text-memo-btn" onClick={() => navigate('/screen/69')}>
                Ou écrire un Mémo textuel pur
              </button>
            </div>
          </div>
        )}

        {/* W-062 : Recadrage & formats (1:1, 4:5, 16:9) */}
        {id === 62 && (
          <div className="crop-editor-panel">
            <div className={`crop-canvas-area ratio-${cropRatio.replace(':', '-')}`}>
              <img src="https://picsum.photos/seed/brainet-ghana-coast/1200/900" alt="Média à recadrer" />
            </div>
            <div className="crop-toolbar">
              <button className={cropRatio === '1:1' ? 'active' : ''} onClick={() => setCropRatio('1:1')}>1:1 Carré</button>
              <button className={cropRatio === '4:5' ? 'active' : ''} onClick={() => setCropRatio('4:5')}>4:5 Portrait</button>
              <button className={cropRatio === '16:9' ? 'active' : ''} onClick={() => setCropRatio('16:9')}>16:9 Paysage</button>
            </div>
            <button className="next-step-btn" onClick={() => navigate('/screen/63')}>Valider le cadrage</button>
          </div>
        )}

        {/* W-063 : Filtres et retouches */}
        {id === 63 && (
          <div className="filter-editor-panel">
            <div className="filter-preview-area">
              <img
                src="https://picsum.photos/seed/brainet-ghana-coast/1200/900"
                alt="Aperçu du filtre"
                className={`filter-img ${filter}`}
              />
            </div>
            <div className="filters-carousel">
              {[
                { key: 'normal', name: 'Original' },
                { key: 'warm', name: 'Chaleur Dorée' },
                { key: 'cool', name: 'Lagon Bleu' },
                { key: 'mono', name: 'Noir & Blanc' },
              ].map(f => (
                <button
                  key={f.key}
                  className={`filter-pill ${filter === f.key ? 'active' : ''}`}
                  onClick={() => setFilter(f.key as typeof filter)}
                >
                  <span className={`swatch ${f.key}`} />
                  <small>{f.name}</small>
                </button>
              ))}
            </div>
            <button className="next-step-btn" onClick={() => navigate('/screen/65')}>Passer à la légende</button>
          </div>
        )}

        {/* W-064 & W-065 & W-066 & W-067 & W-068 : Édition de légende et métadonnées */}
        {id >= 64 && id <= 68 && (
          <div className="caption-editor-layout">
            <div className="caption-preview-thumb">
              <img src="https://picsum.photos/seed/brainet-ghana-coast/1200/900" alt="Miniature" />
            </div>
            <div className="caption-fields-stack">
              <textarea
                value={caption}
                onChange={e => setCaption(e.target.value)}
                placeholder="Rédigez une légende captivante…"
                rows={5}
                autoFocus={id === 65}
              />
              <div className="char-count-row">
                <span>{caption.length} / 2 200 caractères</span>
              </div>
              <div className="meta-actions-bar">
                <button className="meta-chip-btn" onClick={() => setCaption(caption + ' @')}><Users /> Mentionner</button>
                <button className="meta-chip-btn" onClick={() => setCaption(caption + ' #')}># Hashtags</button>
                <button className={`meta-chip-btn ${location ? 'active' : ''}`} onClick={() => navigate('/screen/68')}>
                  <MapPin /> {location || 'Ajouter un lieu'}
                </button>
                <button className="meta-chip-btn" onClick={() => navigate('/screen/70')}><Sliders /> Paramètres</button>
              </div>
              {id === 68 && (
                <div className="location-suggest-box">
                  <input value={location} onChange={e => setLocation(e.target.value)} placeholder="Rechercher une ville, un lieu…" autoFocus />
                  <div className="locations-list">
                    {['Accra, Ghana', 'Lomé, Togo', 'Grand-Bassam, Côte d’Ivoire', 'Dakar, Sénégal'].map(loc => (
                      <button key={loc} onClick={() => { setLocation(loc); navigate('/screen/65'); }}>{loc}</button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* W-069 : Mémo textuel pur */}
        {id === 69 && (
          <div className="memo-editor-layout">
            <div className={`memo-display-card bg-${memoBg}`}>
              <textarea
                value={memoText}
                onChange={e => setMemoText(e.target.value)}
                placeholder="Partagez votre réflexion…"
                rows={6}
                autoFocus
              />
            </div>
            <div className="memo-color-selector">
              {[
                { key: 'dark', label: 'Noir profond' },
                { key: 'gradient1', label: 'Aube' },
                { key: 'gradient2', label: 'Crépuscule' },
                { key: 'accent', label: 'Émeraude' },
              ].map(bg => (
                <button
                  key={bg.key}
                  className={`color-choice-pill ${memoBg === bg.key ? 'active' : ''}`}
                  onClick={() => setMemoBg(bg.key as typeof memoBg)}
                >
                  <span className={`swatch bg-${bg.key}`} />
                  <small>{bg.label}</small>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* W-070 : Paramètres avancés */}
        {id === 70 && (
          <div className="advanced-settings-sheet">
            <h3>Paramètres de la publication</h3>
            <div className="toggle-row">
              <div>
                <strong>Masquer le nombre de mentions J'aime</strong>
                <p>Seul vous pourrez voir le décompte total des réactions.</p>
              </div>
              <input
                type="checkbox"
                checked={advancedSettings.hideLikes}
                onChange={e => setAdvancedSettings({ ...advancedSettings, hideLikes: e.target.checked })}
              />
            </div>
            <div className="toggle-row">
              <div>
                <strong>Désactiver les commentaires</strong>
                <p>Personne ne pourra commenter cette publication.</p>
              </div>
              <input
                type="checkbox"
                checked={advancedSettings.disableComments}
                onChange={e => setAdvancedSettings({ ...advancedSettings, disableComments: e.target.checked })}
              />
            </div>
            <button className="primary-pill-btn" onClick={() => navigate('/screen/65')}>Enregistrer</button>
          </div>
        )}

        {/* W-071 : Progression d'upload */}
        {id === 71 && (
          <div className="upload-progress-view">
            <div className="progress-gauge-box">
              <span className="progress-percent">{progress}%</span>
              <div className="progress-track"><span className="progress-fill" style={{ width: `${progress}%` }} /></div>
              <p>Publication en cours d’optimisation sur Brainet…</p>
              <button className="primary-pill-btn" onClick={() => navigate('/screen/72')}>Voir le résultat</button>
            </div>
          </div>
        )}

        {/* W-072 : Écran de succès */}
        {id === 72 && (
          <div className="publish-success-view">
            <div className="success-icon-ring"><Check /></div>
            <h2>Votre publication est en ligne !</h2>
            <p>Elle est maintenant visible par vos abonnés dans le fil d'actualité.</p>
            <div className="success-actions">
              <button className="primary-pill-btn" onClick={() => navigate('/screen/13')}>Voir dans le fil</button>
              <button className="secondary-pill-btn" onClick={() => navigate('/screen/60')}>Créer un autre contenu</button>
            </div>
          </div>
        )}

        {/* W-073 : Confirmation d'abandon */}
        {(id === 73 || showExitConfirm) && (
          <div className="exit-confirm-scrim" onClick={() => setShowExitConfirm(false)}>
            <div className="exit-confirm-modal" onClick={e => e.stopPropagation()}>
              <h3>Abandonner cette publication ?</h3>
              <p>Si vous quittez maintenant, vos modifications non publiées seront perdues.</p>
              <button className="danger-btn" onClick={() => navigate('/screen/13')}>Abandonner</button>
              <button className="draft-btn" onClick={() => { setShowExitConfirm(false); navigate('/screen/13'); }}>
                Enregistrer en brouillon
              </button>
              <button className="cancel-btn" onClick={() => setShowExitConfirm(false)}>Continuer l'édition</button>
            </div>
          </div>
        )}
      </div>
    )
  }

  // W-074 à W-087 : Format Combiné (Exclusivité Brainet)
  return (
    <div className="combine-studio-view" data-screen={`W-${String(id).padStart(3, '0')}`}>
      {/* En-tête du constructeur Combiné */}
      <header className="combine-header">
        <button className="back-link" onClick={() => navigate('/screen/60')}><ArrowLeft /> Créer</button>
        <div className="combine-title-banner">
          <span className="badge-combine-label">FORMAT COMBINÉ</span>
          <h2>{combineTitle || 'Nouveau Combiné'}</h2>
        </div>
        <button className="primary-pill-btn" onClick={() => navigate('/screen/84')}>
          {id === 84 ? 'Publier' : 'Prévisualiser'}
        </button>
      </header>

      {/* W-074 : Introduction au Combiné */}
      {id === 74 && (
        <div className="combine-hero-intro">
          <div className="hero-kicker">INNOVATION BRAINET</div>
          <h1>Plusieurs formats.<br />Une seule histoire.</h1>
          <p>
            Le Combiné permet de réunir des photos, des réflexions textuelles (Mémos) et des liens au sein d’un seul récit harmonieux.
          </p>
          <div className="combine-features-row">
            <div><strong>Post</strong><span>Images & légendes</span></div>
            <span className="feature-sep">+</span>
            <div><strong>Mémo</strong><span>Pensées textuelles</span></div>
            <span className="feature-sep">+</span>
            <div><strong>Lien</strong><span>Ressources</span></div>
          </div>
          <button className="primary-pill-btn start-combine-btn" onClick={() => navigate('/screen/75')}>
            Commencer à créer un Combiné
          </button>
        </div>
      )}

      {/* W-075 : Choix du titre & résumé */}
      {id === 75 && (
        <div className="combine-metadata-form">
          <label>Titre de votre Combiné
            <input
              value={combineTitle}
              onChange={e => setCombineTitle(e.target.value)}
              placeholder="Ex : Ce qui nous inspire aujourd’hui"
              autoFocus
            />
          </label>
          <label>Chapô ou résumé (facultatif)
            <textarea
              value={combineSummary}
              onChange={e => setCombineSummary(e.target.value)}
              placeholder="Donnez en deux lignes le fil conducteur de votre Combiné…"
              rows={4}
            />
          </label>
          <button className="primary-pill-btn" onClick={() => navigate('/screen/76')}>
            Ajouter les parties
          </button>
        </div>
      )}

      {/* W-076 à W-083 : Édition et réorganisation des parties */}
      {id >= 76 && id <= 83 && (
        <div className="combine-builder-layout">
          <div className="combine-actions-bar">
            <span>{parts.length} partie(s) dans ce Combiné</span>
            <div className="add-part-btns">
              <button onClick={() => addPart('post')}><Plus /> Ajouter un Post</button>
              <button onClick={() => addPart('memo')}><Plus /> Ajouter un Mémo</button>
            </div>
          </div>

          <div className="combine-parts-list">
            {parts.map((p, idx) => (
              <div key={p.id} className="combine-part-item">
                <div className="part-reorder-handle"><GripVertical /></div>
                <span className="part-number">{String(idx + 1).padStart(2, '0')}</span>
                <span className="part-type-pill">{p.type === 'post' ? 'POST' : 'MÉMO'}</span>
                <div className="part-body-preview">
                  {p.image && <img src={p.image} alt="Partie média" />}
                  <p>{p.text}</p>
                </div>
                <div className="part-controls">
                  <button onClick={() => movePart(idx, -1)} disabled={idx === 0} title="Monter">↑</button>
                  <button onClick={() => movePart(idx, 1)} disabled={idx === parts.length - 1} title="Descendre">↓</button>
                  <button onClick={() => removePart(idx)} className="danger" title="Supprimer"><Trash2 /></button>
                </div>
              </div>
            ))}
          </div>

          <div className="combine-bottom-next">
            <button className="primary-pill-btn" onClick={() => navigate('/screen/84')}>
              Passer à la prévisualisation
            </button>
          </div>
        </div>
      )}

      {/* W-084 & W-087 : Prévisualisation interactive et lecture du Combiné */}
      {(id === 84 || id === 87) && (
        <div className="combine-preview-player">
          <div className="combine-pager-header">
            <span>Partie {activePreviewIndex + 1} sur {parts.length}</span>
            <div className="pager-pills">
              {parts.map((_, i) => (
                <span
                  key={i}
                  className={`pager-dot ${i === activePreviewIndex ? 'active' : ''}`}
                  onClick={() => setActivePreviewIndex(i)}
                />
              ))}
            </div>
          </div>

          <div className="combine-slide-view">
            {parts[activePreviewIndex]?.type === 'post' ? (
              <div className="slide-post-view">
                <img src={parts[activePreviewIndex].image} alt="Slide média" />
                <p className="slide-caption">{parts[activePreviewIndex].text}</p>
              </div>
            ) : (
              <div className="slide-memo-view">
                <p className="slide-memo-quote">{parts[activePreviewIndex]?.text}</p>
              </div>
            )}
          </div>

          <div className="combine-slide-nav">
            <button
              className="slide-nav-btn"
              disabled={activePreviewIndex === 0}
              onClick={() => setActivePreviewIndex(activePreviewIndex - 1)}
            >
              <ChevronLeft /> Partie précédente
            </button>
            <button
              className="slide-nav-btn"
              disabled={activePreviewIndex === parts.length - 1}
              onClick={() => setActivePreviewIndex(activePreviewIndex + 1)}
            >
              Partie suivante <ChevronRight />
            </button>
          </div>

          {id === 84 && (
            <div className="publish-combine-row">
              <button className="primary-pill-btn" onClick={() => navigate('/screen/86')}>
                Publier le Combiné
              </button>
            </div>
          )}
        </div>
      )}

      {/* W-086 : Succès Combiné */}
      {id === 86 && (
        <div className="publish-success-view">
          <div className="success-icon-ring"><Check /></div>
          <h2>Votre Combiné est publié !</h2>
          <p>« {combineTitle} » est accessible dans le fil d'actualité et sur votre profil.</p>
          <button className="primary-pill-btn" onClick={() => navigate('/screen/13')}>
            Voir dans le fil
          </button>
        </div>
      )}
    </div>
  )
}
