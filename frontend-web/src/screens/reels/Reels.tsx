import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppLayout } from '../../layout/AppLayout';
import { Avatar } from '../../ui/Avatar';
import { currentReel, reelTabs, type Reel, type ReelTab } from '../../data/reels';
import { Bookmark, Heart, MessageCircle, Repeat2, Send } from 'lucide-react'
import { ReelAction, ReelButton } from '../../features/reels/ReelParts';
import {
  CaptionsGlyph,
  DownGlyph,
  MutedGlyph,
  PauseGlyph,
  PlayGlyph,
  PlusGlyph,
  SoundGlyph,
  UpGlyph,
} from '../../features/reels/ReelIcons';
import { ReelCommentsPanel } from '../../features/reels/ReelComments';
import { ReelSharePanel } from '../../features/reels/ReelShare';
import { ReportDialog } from '../../features/feed/PostDialogs';
import { ReelDeleteDialog, ReelEditDialog } from '../../features/reels/ReelDialogs';
import { ReelsStateBlock, type ReelsStatus } from '../../features/reels/ReelStates';
import { Menu, type MenuEntry } from '../../ui/Menu';
import '../../features/reels/reels.css';

export type ReelOverlay = 'none' | 'comments' | 'share' | 'menu' | 'report' | 'edit' | 'delete';

export type ReelsProps = {
  reel?: Reel;
  overlay?: ReelOverlay;
  /** Reel du membre connecté : menu « Propre Reel » (W-035B). */
  own?: boolean;
  /** W-036 : état du fil (chargement, vide, à jour, erreur, indisponible, hors connexion). */
  status?: ReelsStatus;
  /** W-036B : mise en mémoire tampon pendant la lecture. */
  buffering?: boolean;
  /** États du lecteur (frames d’état W-032). */
  initial?: Partial<PlayerState>;
  /** États des panneaux et fenêtres (W-033 → W-035) : échec, vide, chargement, aucun résultat. */
  panelState?: string;
};

export type PlayerState = {
  playing: boolean;
  muted: boolean;
  liked: boolean;
  reposted: boolean;
  saved: boolean;
  following: boolean;
  expanded: boolean;
  captions: boolean;
};

/** Largeur du média = (hauteur d’écran − 244 px) × 9/16 : le navigateur choisit le rendu le plus proche. */
const mediaSizes = 'calc((100vh - 244px) * 0.5625)';
const sized = (base: string) => ({
  src: `${base}-439.webp`,
  srcSet: `${base}-295.webp 295w, ${base}-331.webp 331w, ${base}-439.webp 439w`,
  sizes: mediaSizes,
});

const defaults: PlayerState = {
  playing: true,
  muted: false,
  liked: false,
  reposted: false,
  saved: false,
  following: false,
  expanded: false,
  captions: false,
};

/** W-032 — Lecteur vertical de Reels. */
export function Reels({
  reel = currentReel,
  initial,
  overlay: initialOverlay = 'none',
  own = false,
  status: initialStatus = 'ready',
  buffering = false,
  panelState,
}: ReelsProps) {
  const [status, setStatus] = useState<ReelsStatus>(initialStatus);
  const [tab, setTab] = useState<ReelTab>('Pour vous');
  const [overlay, setOverlay] = useState<ReelOverlay>(initialOverlay);
  const [s, setS] = useState<PlayerState>({
    ...defaults,
    ...initial,
    ...(initialOverlay !== 'none' ? { playing: false } : {}),
  });
  /** Ouvrir un panneau met la lecture en pause ; le fermer ne relance pas (choix explicite du membre). */
  const open = (o: ReelOverlay) => {
    setOverlay(o);
    setS((p) => ({ ...p, playing: false }));
  };
  const closeOverlay = useCallback(() => setOverlay('none'), []);
  const [announce, setAnnounce] = useState('');
  const stage = useRef<HTMLDivElement>(null);
  const toggle = (k: keyof PlayerState) => setS((p) => ({ ...p, [k]: !p[k] }));
  const likes = reel.counts.likes + (s.liked ? 1 : 0);
  const reposts = reel.counts.reposts + (s.reposted ? 1 : 0);

  // Raccourcis : Espace = lecture/pause, M = son, ↑/↓ = Reel précédent/suivant (hors champs de saisie).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (document.querySelector('.bn-reel-panel')) return;
      if (
        t &&
        (t.tagName === 'INPUT' ||
          t.tagName === 'TEXTAREA' ||
          t.isContentEditable ||
          t.tagName === 'BUTTON')
      )
        return;
      if (e.key === ' ') {
        e.preventDefault();
        setS((p) => ({ ...p, playing: !p.playing }));
      } else if (e.key === 'm' || e.key === 'M') {
        setS((p) => ({ ...p, muted: !p.muted }));
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        setAnnounce(e.key === 'ArrowUp' ? 'Reel précédent' : 'Reel suivant');
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const navigate = useNavigate();
  const author = reel.author;
  const reelUrl = () => `${window.location.origin}/reels/${reel.id}`;
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(reelUrl());
      setAnnounce('Lien copié.');
    } catch {
      setAnnounce(`Lien : ${reelUrl()}`);
    }
  };
  const memberMenu: MenuEntry[] = [
    {
      label: s.saved ? 'Retirer des favoris' : 'Ajouter aux favoris',
      onSelect: () => toggle('saved'),
    },
    { label: 'Copier le lien', onSelect: copyLink },
    { label: 'Partager via…', onSelect: () => setTimeout(() => open('share'), 0) },
    {
      label: s.reposted ? 'Annuler la republication' : 'Republier',
      onSelect: () => toggle('reposted'),
    },
    { label: 'Voir le profil', onSelect: () => navigate(`/u/${author.handle}`) },
    { label: s.following ? 'Ne plus suivre' : 'Suivre', onSelect: () => toggle('following') },
    {
      label: 'Masquer ce Reel',
      onSelect: () => setAnnounce('Reel masqué. Il ne vous sera plus proposé.'),
    },
    {
      label: 'Pourquoi je vois ce Reel ?',
      onSelect: () => setAnnounce('Proposé car vous suivez des comptes de voyage au Ghana.'),
    },
    { label: 'Signaler', danger: true, onSelect: () => setTimeout(() => open('report'), 0) },
  ];
  const ownMenu: MenuEntry[] = [
    { label: 'Modifier la légende', onSelect: () => setTimeout(() => open('edit'), 0) },
    { label: 'Copier le lien', onSelect: copyLink },
    { label: 'Partager via…', onSelect: () => setTimeout(() => open('share'), 0) },
    { label: 'Voir l’activité', onSelect: () => setAnnounce('Activité du Reel.') },
    { label: 'Gérer les commentaires', onSelect: () => setAnnounce('Gestion des commentaires.') },
    { label: 'Supprimer', danger: true, onSelect: () => setTimeout(() => open('delete'), 0) },
  ];
  const followLabel = s.following ? 'Abonné' : 'Suivre';

  return (
    <AppLayout section="reels" variant="immersive" navTone="reels">
      <div className={'bn-reels' + (status !== 'ready' ? ' bn-reels--state' : '')}>
        <header className="bn-reels__header">
          <h1 className="bn-reels__title">Reels</h1>
          <div className="bn-reels__tabs" role="tablist" aria-label="Fils de Reels">
            {reelTabs.map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                className={'bn-reels__tab' + (tab === t ? ' is-selected' : '')}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}
          </div>
          {status === 'ready' ? (
            <Link
              to="/creer/reel"
              className="bn-reel-btn bn-reel-btn--icon bn-reels__create"
            >
              <span className="bn-reel-btn__icon">
                <PlusGlyph />
              </span>
              <span className="bn-reel-btn__label">Créer un Reel</span>
            </Link>
          ) : null}
        </header>

        {status !== 'ready' ? (
          <ReelsStateBlock
            status={status}
            onRetry={() => setStatus('loading')}
            onNext={() => setStatus('ready')}
            onReplay={() => setStatus('ready')}
          />
        ) : (
          <>
            <div className="bn-reels__stage" ref={stage}>
              <section
                className={'bn-reel' + (overlay === 'comments' ? ' has-panel' : '')}
                aria-roledescription="Reel"
                aria-label={`Reel de ${author.name} : ${reel.title}`}
              >
                <div className="bn-reel__peek bn-reel__peek--prev" aria-hidden="true">
                  <img {...sized('/media/reels/prev-strip')} alt="" />
                </div>
                <ReelButton
                  icon={<UpGlyph />}
                  className="bn-reel__nav bn-reel__nav--prev"
                  onClick={() => setAnnounce('Reel précédent')}
                >
                  Précédent
                </ReelButton>

                {!s.playing ? (
                  <p className="bn-reel__status" aria-hidden="true">
                    Lecture en pause · 00:12 / 00:28
                  </p>
                ) : null}
                <div className="bn-reel__media">
                  <img {...sized(reel.cover)} alt={reel.coverAlt} />
                  {buffering ? (
                    <>
                      <p className="bn-reel__buffer" role="status">
                        Chargement…
                      </p>
                      <p className="bn-reel__position">00:12 / 00:28 · position conservée</p>
                    </>
                  ) : null}
                  {s.captions ? (
                    <p className="bn-reel__subtitles">
                      Ce matin, j’ai laissé la ville derrière moi.
                    </p>
                  ) : null}
                  <div className="bn-reel__controls">
                    <ReelButton
                      icon={s.playing ? <PauseGlyph /> : <PlayGlyph />}
                      className="bn-reel__play"
                      onClick={() => toggle('playing')}
                    >
                      {s.playing ? 'Pause' : 'Reprendre'}
                    </ReelButton>
                    <ReelButton
                      icon={s.muted ? <MutedGlyph /> : <SoundGlyph />}
                      className="bn-reel__sound"
                      onClick={() => toggle('muted')}
                      pressed={!s.muted}
                    >
                      {s.muted ? 'Son coupé' : 'Son activé'}
                    </ReelButton>
                  </div>
                </div>

                <div className="bn-reel__actions" role="group" aria-label="Actions du Reel">
                  <ReelAction
                    label="J’aime"
                    icon={Heart}
                    count={likes}
                    pressed={s.liked}
                    ariaLabel={`J’aime, ${likes}`}
                    onClick={() => toggle('liked')}
                  />
                  <ReelAction
                    label="Commentaires"
                    icon={MessageCircle}
                    count={reel.counts.comments}
                    ariaLabel={`Commentaires, ${reel.counts.comments}`}
                    hasDialog
                    expanded={overlay === 'comments'}
                    onClick={() => open('comments')}
                  />
                  <ReelAction
                    label="Republier"
                    icon={Repeat2}
                    count={reposts}
                    pressed={s.reposted}
                    ariaLabel={`Republier, ${reposts}`}
                    onClick={() => toggle('reposted')}
                  />
                  <ReelAction
                    label="Partager"
                    icon={Send}
                    count={reel.counts.shares}
                    ariaLabel={`Partager, ${reel.counts.shares}`}
                    hasDialog
                    expanded={overlay === 'share'}
                    onClick={() => open('share')}
                  />
                  <ReelAction
                    label="Favoris"
                    icon={Bookmark}
                    pressed={s.saved}
                    onClick={() => toggle('saved')}
                  />
                  <ReelAction
                    label="Menu"
                    icon="menu"
                    ariaLabel="Plus d’options"
                    hasPopup
                    expanded={overlay === 'menu'}
                    onClick={() => (overlay === 'menu' ? closeOverlay() : open('menu'))}
                  />
                </div>

                <div className="bn-reel__peek bn-reel__peek--next" aria-hidden="true">
                  <img {...sized('/media/reels/next-strip')} alt="" />
                </div>
                <ReelButton
                  icon={<DownGlyph />}
                  className="bn-reel__nav bn-reel__nav--next"
                  onClick={() => setAnnounce('Reel suivant')}
                >
                  Suivant
                </ReelButton>
              </section>

              {/* 1024 : auteur compact à gauche du lecteur */}
              <div className="bn-reel-compact">
                <Avatar person={author} size={36} />
                <p className="bn-reel-compact__name">
                  {author.name} {reel.badge ? '✓ ' : ''}· @{author.handle}
                </p>
                <p className="bn-reel-compact__caption">
                  {reel.title} ·{' '}
                  <button
                    type="button"
                    className="bn-reel-compact__more"
                    onClick={() => toggle('expanded')}
                  >
                    {s.expanded ? 'Voir moins' : 'Voir plus'}
                  </button>
                </p>
                <button
                  type="button"
                  className={'bn-reel-follow' + (s.following ? ' is-on' : '')}
                  aria-pressed={s.following}
                  onClick={() => toggle('following')}
                >
                  {followLabel}
                </button>
              </div>
            </div>

            <aside className="bn-reel-author" aria-label="Informations sur le Reel">
              <Avatar person={author} size={44} className="bn-reel-author__avatar" />
              <p className="bn-reel-author__name">{author.name}</p>
              <p className="bn-reel-author__handle">@{author.handle}</p>
              {reel.badge ? <p className="bn-reel-author__badge">✓ Badge Brainet</p> : null}
              <button
                type="button"
                className={'bn-reel-follow bn-reel-author__follow' + (s.following ? ' is-on' : '')}
                aria-pressed={s.following}
                onClick={() => toggle('following')}
              >
                {followLabel}
              </button>
              <h2 className="bn-reel-author__title">{reel.title}</h2>
              <p className={'bn-reel-author__caption' + (s.expanded ? ' is-expanded' : '')}>
                {s.expanded ? reel.caption : reel.excerpt}
              </p>
              <ReelButton className="bn-reel-author__more" onClick={() => toggle('expanded')}>
                {s.expanded ? 'Voir moins' : 'Voir plus'}
              </ReelButton>
              <div className="bn-reel-author__sound">
                <span className="bn-reel-author__sound-line">
                  <SoundGlyph />
                  <span>{reel.sound}</span>
                </span>
                <span className="bn-reel-author__date">{reel.publishedAt}</span>
              </div>
              <ReelButton
                icon={<CaptionsGlyph />}
                className="bn-reel-author__captions"
                pressed={s.captions}
                onClick={() => toggle('captions')}
              >
                Sous-titres
              </ReelButton>
            </aside>
          </>
        )}

        {overlay === 'comments' ? (
          <ReelCommentsPanel onClose={closeOverlay} count={reel.counts.comments} state={panelState as 'echec' | 'vide' | 'chargement' | undefined} />
        ) : null}
        {overlay === 'menu' ? (
          <Menu
            entries={own ? ownMenu : memberMenu}
            label="Options du Reel"
            onClose={closeOverlay}
            className="bn-reel-menu"
          />
        ) : null}
        {overlay === 'report' ? (
          <ReportDialog
            subject="ce Reel"
            actionLabel="Suivant"
            variant="reels"
            failed={panelState === 'echec'}
            onClose={closeOverlay}
            onSubmit={(r) => {
              setAnnounce(`Signalement envoyé : ${r}.`);
              closeOverlay();
            }}
          />
        ) : null}
        {overlay === 'share' ? (
          <ReelSharePanel
            reel={reel}
            onClose={closeOverlay}
            reposted={s.reposted}
            onRepost={() => toggle('reposted')}
            state={panelState as 'aucun-resultat' | 'echec' | undefined}
          />
        ) : null}
        {overlay === 'edit' ? (
          <ReelEditDialog
            onClose={closeOverlay}
            initial="Cape Coast, un matin calme. Une promenade entre architecture et océan. #RegardsDuMonde"
            failed={panelState === 'echec'}
          />
        ) : null}
        {overlay === 'delete' ? (
          <ReelDeleteDialog
            onClose={closeOverlay}
            failed={panelState === 'echec'}
            onDelete={() => {
              setAnnounce('Reel supprimé.');
              closeOverlay();
            }}
          />
        ) : null}

        <p className="sr-only" role="status" aria-live="polite">
          {announce}
        </p>
      </div>
    </AppLayout>
  );
}
