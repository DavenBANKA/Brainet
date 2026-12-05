import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Suspense, useEffect, type ReactNode } from 'react'
import { holdBoot } from './lib/boot'
import { applyTheme } from './lib/theme'
import { ShareHost } from './features/share/ShareHost'
import { ConfirmHost } from './ui/ConfirmHost'
import { CookieConsentHost } from './features/cookies/CookieConsent'
import { QuoteHost } from './features/feed/QuoteParts'
import { lazyRoute, preloadRoutes } from './lib/lazyRoute'
import { logoOfficiel } from './lib/brandAssets'
import {
  AuthCallbackPage,
  FirebaseActionPage,
  ForgotPasswordPage,
  LaunchPage,
  LoginPage,
  OnboardingPage,
  ReferralPage,
  RegisterPage,
  ResetPasswordPage,
  TermsPage,
  UsernamePage,
  VerificationPage,
  VerificationResultPage,
  WelcomeFinalPage,
  WelcomePage,
} from './pages/AuthPages'
import { authToken } from './lib/api'
import { onRealtime, startRealtime } from './lib/realtime'
import { CallProvider } from './features/calls/CallProvider'
import { toast } from './lib/store'
import { HomeFeed } from './screens/home/HomeFeed'
import { CookiePolicyPage } from './pages/CookiePolicy'

// Écrans chargés à la demande, puis préchargés en arrière-plan dès que l’accueil est affiché.
const LiveDrafts = lazyRoute(() => import('./screens/drafts/LiveDrafts').then((m) => ({ default: m.LiveDrafts })))
const PostDetail = lazyRoute(() => import('./screens/home/PostDetail').then((m) => ({ default: m.PostDetail })))
const Help = lazyRoute(() => import('./screens/help/Help').then((m) => ({ default: m.Help })))
const FaqPage = lazyRoute(() => import('./pages/FaqPage').then((m) => ({ default: m.FaqPage })))
const Account = lazyRoute(() => import('./screens/account/Account').then((m) => ({ default: m.Account })))
const LiveBadge = lazyRoute(() => import('./screens/badge/LiveBadge').then((m) => ({ default: m.LiveBadge })))
const LiveExplore = lazyRoute(() => import('./screens/explore/LiveExplore').then((m) => ({ default: m.LiveExplore })))
const LiveStudio = lazyRoute(() => import('./screens/live/Lives').then((m) => ({ default: m.LiveStudio })))
const LiveWatch = lazyRoute(() => import('./screens/live/Lives').then((m) => ({ default: m.LiveWatch })))
const LiveReels = lazyRoute(() => import('./screens/reels/LiveReels').then((m) => ({ default: m.LiveReels })))
const LiveMessages = lazyRoute(() => import('./screens/messages/LiveMessages').then((m) => ({ default: m.LiveMessages })))
const Combine = lazyRoute(() => import('./screens/combine/Combine').then((m) => ({ default: m.Combine })))
const LiveProfile = lazyRoute(() => import('./screens/profile/LiveProfile').then((m) => ({ default: m.LiveProfile })))
const LiveSettings = lazyRoute(() => import('./screens/settings/LiveSettings').then((m) => ({ default: m.LiveSettings })))
const LiveFavorites = lazyRoute(() => import('./screens/favorites/LiveFavorites').then((m) => ({ default: m.LiveFavorites })))
const Referral = lazyRoute(() => import('./screens/referral/Referral').then((m) => ({ default: m.Referral })))
const Create = lazyRoute(() => import('./screens/create/Create').then((m) => ({ default: m.Create })))
const LiveGroups = lazyRoute(() => import('./screens/groups/LiveGroups').then((m) => ({ default: m.LiveGroups })))
const ScreenIndex = lazyRoute(() => import('./screens/ScreenPreview').then((m) => ({ default: m.ScreenIndex })), false)
const ScreenPreview = lazyRoute(() => import('./screens/ScreenPreview').then((m) => ({ default: m.ScreenPreview })), false)

/** Aperçu par numéro d’écran : en développement, ou si VITE_SCREEN_PREVIEW=true (recette). */
const screenPreviewEnabled = import.meta.env.DEV || import.meta.env.VITE_SCREEN_PREVIEW === 'true'

function Private({ children }: { children: ReactNode }) {
  const location = useLocation()
  if (!authToken()) {
    return <Navigate to={`/login?returnTo=${encodeURIComponent(location.pathname + location.search)}`} replace />
  }
  return <>{children}</>
}

/** Lien de parrainage /invite?ref=CODE → inscription avec le code prérempli. */
function InviteRedirect() {
  const ref = new URLSearchParams(window.location.search).get('ref') || ''
  try { if (ref) sessionStorage.setItem('brainet_ref', ref) } catch { /* stockage indisponible */ }
  return <Navigate to={`/register${ref ? `?ref=${encodeURIComponent(ref)}` : ''}`} replace />
}

function RouteLoading() {
  useEffect(() => holdBoot(), [])
  return (
    <div className="bn-route-loading" role="status" aria-label="Chargement">
      <img className="bn-logo-static" src={logoOfficiel} alt="" width={148} height={111} />
    </div>
  )
}

/** Le thème suit la page : sombre sur l'accueil et la connexion, préférence à l'intérieur. */
function ThemeByRoute() {
  const { pathname } = useLocation()
  useEffect(() => { applyTheme(undefined, pathname) }, [pathname])
  // Temps réel dès qu'une session existe (hors pages de recette visuelle).
  useEffect(() => { if (authToken() && !pathname.startsWith('/screen')) startRealtime() }, [pathname])
  useEffect(() => onRealtime((e) => {
    if (e.type !== 'notification:new' || window.location.pathname.startsWith('/notifications')) return
    const conv = e.data.resourceType === 'conversation' ? String(e.data.resourceId) : ''
    if (conv && window.location.pathname.includes(conv)) return
    toast(String(e.data.message || e.data.title || 'Nouvelle notification'))
  }), [])
  return null
}

export default function App() {
  preloadRoutes()
  return (
    <>
    <ThemeByRoute />
    <ShareHost />
    <ConfirmHost />
    <CookieConsentHost />
    <QuoteHost />
    <Suspense fallback={<RouteLoading />}>
    <CallProvider>
    <Routes>
      {/* 1. Connexion et démarrage (W-001 → W-012) */}
      <Route path="/" element={<LaunchPage />} />
      <Route path="/welcome" element={<WelcomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/invite" element={<InviteRedirect />} />
      <Route path="/onboarding" element={<OnboardingPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/username" element={<UsernamePage />} />
      <Route path="/welcome-final" element={<WelcomeFinalPage />} />
      <Route path="/referral" element={<ReferralPage />} />
      <Route path="/verify-email" element={<VerificationPage />} />
      <Route path="/verify-email/result" element={<VerificationResultPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />
      <Route path="/auth/action" element={<FirebaseActionPage />} />
      <Route path="/cookies" element={<CookiePolicyPage />} />
      <Route path="/politique-cookies" element={<Navigate to="/cookies" replace />} />
      <Route path="/faq" element={<FaqPage />} />
      <Route path="/help/faq" element={<Navigate to="/faq" replace />} />

      {/* 2. Application connectée — un écran Figma par route */}
      <Route path="/home" element={<Private><HomeFeed /></Private>} />
      <Route path="/publication/:id" element={<Private><PostDetail /></Private>} />
      <Route path="/explore" element={<Private><LiveExplore /></Private>} />
      <Route path="/explore/recherche" element={<Private><LiveExplore /></Private>} />
      <Route path="/u/:handle" element={<Private><LiveProfile view="other" /></Private>} />
      <Route path="/u/:handle/abonnes" element={<Private><LiveProfile view="followers" /></Private>} />
      <Route path="/u/:handle/abonnements" element={<Private><LiveProfile view="following" /></Private>} />
      <Route path="/u/:handle/options" element={<Private><LiveProfile view="options" /></Private>} />
      <Route path="/reels" element={<Private><LiveReels /></Private>} />
      <Route path="/live/studio" element={<Private><LiveStudio /></Private>} />
      <Route path="/live/:id" element={<Private><LiveWatch /></Private>} />
      <Route path="/messages" element={<Private><LiveMessages view="list" /></Private>} />
      <Route path="/messages/conversations" element={<Private><LiveMessages view="list" /></Private>} />
      <Route path="/messages/nouveau" element={<Private><LiveMessages view="new" /></Private>} />
      <Route path="/messages/conversations/:id" element={<Private><LiveMessages view="chat" /></Private>} />
      <Route path="/messages/conversations/:id/piece-jointe" element={<Private><LiveMessages view="chat" /></Private>} />
      <Route path="/messages/conversations/:id/vocal" element={<Private><LiveMessages view="chat" /></Private>} />
      <Route path="/profile" element={<Private><LiveProfile view="me" /></Private>} />
      <Route path="/profile/contenus" element={<Private><LiveProfile view="me" /></Private>} />
      <Route path="/profile/abonnes" element={<Private><LiveProfile view="followers" /></Private>} />
      <Route path="/profile/abonnements" element={<Private><LiveProfile view="following" /></Private>} />
      <Route path="/profile/modifier" element={<Private><LiveProfile view="edit" /></Private>} />
      <Route path="/settings/parrainage" element={<Private><Referral view="invite" /></Private>} />
      <Route path="/settings/parrainage/filleuls" element={<Private><Referral view="referrals" /></Private>} />
      <Route path="/settings/parrainage/remises" element={<Private><Referral view="rewards" /></Private>} />
      <Route path="/brouillons" element={<Private><LiveDrafts /></Private>} />
      <Route path="/favorites" element={<Private><LiveFavorites view="all" /></Private>} />
      <Route path="/favorites/videos" element={<Private><LiveFavorites view="video" /></Private>} />
            <Route path="/messages/groupes" element={<Private><LiveGroups kind="groups" view="list" /></Private>} />
      <Route path="/messages/groupes/nouveau" element={<Private><LiveGroups kind="groups" view="create" /></Private>} />
      <Route path="/messages/groupes/:id" element={<Private><LiveGroups kind="groups" view="chat" /></Private>} />
      <Route path="/messages/groupes/:id/infos" element={<Private><LiveGroups kind="groups" view="info" /></Private>} />
      <Route path="/messages/groupes/:id/membres" element={<Private><LiveGroups kind="groups" view="info" /></Private>} />
      <Route path="/messages/groupes/:id/inviter" element={<Private><LiveGroups kind="groups" view="info" /></Private>} />
      <Route path="/messages/groupes/:id/parametres" element={<Private><LiveGroups kind="groups" view="info" /></Private>} />
      <Route path="/messages/groupes/:id/quitter" element={<Private><LiveGroups kind="groups" view="leave" /></Private>} />
      <Route path="/messages/communautes" element={<Private><LiveGroups kind="communities" view="list" /></Private>} />
      <Route path="/messages/communautes/decouvrir" element={<Private><LiveGroups kind="communities" view="discover" /></Private>} />
      <Route path="/messages/communautes/nouveau" element={<Private><LiveGroups kind="communities" view="create" /></Private>} />
      <Route path="/messages/communautes/nouvelle" element={<Private><LiveGroups kind="communities" view="create" /></Private>} />
      <Route path="/messages/communautes/:id" element={<Private><LiveGroups kind="communities" view="chat" /></Private>} />
      <Route path="/messages/communautes/:id/decouvrir" element={<Private><LiveGroups kind="communities" view="discover" /></Private>} />
      <Route path="/messages/communautes/:id/infos" element={<Private><LiveGroups kind="communities" view="info" /></Private>} />
      <Route path="/messages/communautes/:id/parametres" element={<Private><LiveGroups kind="communities" view="info" /></Private>} />
      <Route path="/messages/communautes/:id/quitter" element={<Private><LiveGroups kind="communities" view="leave" /></Private>} />
      <Route path="/invitation/:token" element={<Private><LiveGroups kind="groups" view="invitation" /></Private>} />
      <Route path="/settings" element={<Private><LiveSettings view="home" /></Private>} />
      <Route path="/settings/informations" element={<Private><LiveSettings view="personal" /></Private>} />
      <Route path="/settings/securite" element={<Private><LiveSettings view="security" /></Private>} />
      <Route path="/settings/notifications" element={<Private><LiveSettings view="notifications" /></Private>} />
      <Route path="/settings/confidentialite" element={<Private><LiveSettings view="privacy" /></Private>} />
      <Route path="/settings/bloques" element={<Private><LiveSettings view="blocked" /></Private>} />
      <Route path="/settings/apparence" element={<Private><LiveSettings view="appearance" /></Private>} />
      <Route path="/settings/langue" element={<Private><LiveSettings view="language" /></Private>} />
      <Route path="/notifications" element={<Private><LiveProfile view="activity" /></Private>} />
      <Route path="/combine" element={<Private><Combine view="intro" /></Private>} />
      <Route path="/combine/ajouter" element={<Private><Combine view="add" /></Private>} />
      <Route path="/combine/post" element={<Private><Combine view="post" /></Private>} />
      <Route path="/combine/memo" element={<Private><Combine view="memo" /></Private>} />
      <Route path="/combine/ajoutee" element={<Private><Combine view="added" /></Private>} />
      <Route path="/combine/organiser" element={<Private><Combine view="organize" /></Private>} />
      <Route path="/combine/modifier" element={<Private><Combine view="edit" /></Private>} />
      <Route path="/combine/reordonner" element={<Private><Combine view="reorder" /></Private>} />
      <Route path="/combine/retirer" element={<Private><Combine view="remove" /></Private>} />
      <Route path="/combine/couverture" element={<Private><Combine view="cover" /></Private>} />
      <Route path="/combine/apercu" element={<Private><Combine view="preview" /></Private>} />
      <Route path="/combine/publication" element={<Private><Combine view="publish" /></Private>} />
      <Route path="/combine/lecture" element={<Private><Combine view="read" /></Private>} />
      <Route path="/combine/partie" element={<Private><Combine view="part" /></Private>} />
      <Route path="/creer" element={<Private><Create /></Private>} />
      <Route path="/creer/publication" element={<Private><Create view="gallery" /></Private>} />
      <Route path="/creer/cadrage" element={<Private><Create view="crop" /></Private>} />
      <Route path="/creer/redaction" element={<Private><Create view="compose" /></Private>} />
      <Route path="/creer/mentions" element={<Private><Create view="mentions" /></Private>} />
      <Route path="/creer/hashtags" element={<Private><Create view="hashtags" /></Private>} />
      <Route path="/creer/localisation" element={<Private><Create view="location" /></Private>} />
      <Route path="/creer/collaborateurs" element={<Private><Create view="collaborators" /></Private>} />
      <Route path="/creer/aide" element={<Private><Create view="assist" /></Private>} />
      <Route path="/creer/memo" element={<Private><Create view="memo" /></Private>} />
      <Route path="/creer/reel" element={<Private><Create view="reel" /></Private>} />
      <Route path="/creer/moment" element={<Private><Create view="moment" /></Private>} />
      <Route path="/creer/envoi" element={<Private><Create view="sending" /></Private>} />
      <Route path="/creer/combine" element={<Navigate to="/combine" replace />} />
      <Route path="/creer/abandon" element={<Private><Create view="abandon" /></Private>} />

      <Route path="/settings/badge" element={<Private><LiveBadge view="home" /></Private>} />
      <Route path="/settings/badge/offres" element={<Private><LiveBadge view="offers" /></Private>} />
      <Route path="/settings/badge/remise" element={<Private><LiveBadge view="discount" /></Private>} />
      <Route path="/settings/badge/paiement" element={<Private><LiveBadge view="payment" /></Private>} />
      <Route path="/settings/badge/resultat" element={<Private><LiveBadge view="result" /></Private>} />
      <Route path="/settings/badge/gerer" element={<Private><LiveBadge view="manage" /></Private>} />
      <Route path="/settings/compte" element={<Private><Account view="before-delete" /></Private>} />
      <Route path="/settings/compte/deconnexion" element={<Private><Account view="logout" /></Private>} />
      <Route path="/settings/compte/suppression" element={<Private><Account view="delete" /></Private>} />
      <Route path="/help" element={<Private><Help /></Private>} />
      <Route path="/help/feedback" element={<Private><Help view="feedback" /></Private>} />
      <Route path="/help/assistance" element={<Private><Help view="assist" /></Private>} />
      <Route path="/help/a-propos" element={<Private><Help view="about" /></Private>} />
      <Route path="/help/conditions" element={<Private><Help view="terms" /></Private>} />
      <Route path="/help/licences" element={<Private><Help view="licences" /></Private>} />
      <Route path="/help/regles" element={<Private><Help view="terms" /></Private>} />
      <Route path="/help/confidentialite" element={<Private><Help view="privacy" /></Private>} />

      {/* 3. Recette visuelle : /screen/13 affiche W-013 (développement ou VITE_SCREEN_PREVIEW=true) */}
      {screenPreviewEnabled ? <Route path="/screens" element={<ScreenIndex />} /> : null}
      {screenPreviewEnabled ? <Route path="/screen/:id" element={<ScreenPreview />} /> : null}

      {/* 4. Fallback */}
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
    </CallProvider>
    </Suspense>
    </>
  )
}
