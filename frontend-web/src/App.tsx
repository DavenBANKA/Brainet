import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Suspense, type ReactNode } from 'react'
import { lazyRoute, preloadRoutes } from './lib/lazyRoute'
import { logoOfficiel } from './lib/brandAssets'
import {
  AuthCallbackPage,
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
import { HomeFeed } from './screens/home/HomeFeed'

// Écrans chargés à la demande, puis préchargés en arrière-plan dès que l’accueil est affiché.
const PostDetail = lazyRoute(() => import('./screens/home/PostDetail').then((m) => ({ default: m.PostDetail })))
const Help = lazyRoute(() => import('./screens/help/Help').then((m) => ({ default: m.Help })))
const Account = lazyRoute(() => import('./screens/account/Account').then((m) => ({ default: m.Account })))
const Badge = lazyRoute(() => import('./screens/badge/Badge').then((m) => ({ default: m.Badge })))
const Explore = lazyRoute(() => import('./screens/explore/Explore').then((m) => ({ default: m.Explore })))
const Reels = lazyRoute(() => import('./screens/reels/Reels').then((m) => ({ default: m.Reels })))
const Messages = lazyRoute(() => import('./screens/messages/Messages').then((m) => ({ default: m.Messages })))
const MessageViewer = lazyRoute(() => import('./screens/messages/MessageViewer').then((m) => ({ default: m.MessageViewer })))
const Combine = lazyRoute(() => import('./screens/combine/Combine').then((m) => ({ default: m.Combine })))
const LiveProfile = lazyRoute(() => import('./screens/profile/LiveProfile').then((m) => ({ default: m.LiveProfile })))
const Settings = lazyRoute(() => import('./screens/settings/Settings').then((m) => ({ default: m.Settings })))
const Favorites = lazyRoute(() => import('./screens/favorites/Favorites').then((m) => ({ default: m.Favorites })))
const Referral = lazyRoute(() => import('./screens/referral/Referral').then((m) => ({ default: m.Referral })))
const Create = lazyRoute(() => import('./screens/create/Create').then((m) => ({ default: m.Create })))
const Groups = lazyRoute(() => import('./screens/groups/Groups').then((m) => ({ default: m.Groups })))
const Communities = lazyRoute(() => import('./screens/communities/Communities').then((m) => ({ default: m.Communities })))
const ExploreSearchRoute = lazyRoute(() => import('./screens/explore/routes').then((m) => ({ default: m.ExploreSearchRoute })))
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

export default function App() {
  preloadRoutes()
  return (
    <Suspense fallback={<div className="bn-route-loading" role="status" aria-label="Chargement"><img src={logoOfficiel} alt="" width={148} height={111} /></div>}>
    <Routes>
      {/* 1. Connexion et démarrage (W-001 → W-012) */}
      <Route path="/" element={<LaunchPage />} />
      <Route path="/welcome" element={<WelcomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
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

      {/* 2. Application connectée — un écran Figma par route */}
      <Route path="/home" element={<Private><HomeFeed /></Private>} />
      <Route path="/publication/:id" element={<Private><PostDetail /></Private>} />
      <Route path="/explore" element={<Private><Explore /></Private>} />
      <Route path="/explore/recherche" element={<Private><ExploreSearchRoute /></Private>} />
      <Route path="/u/:handle" element={<Private><LiveProfile view="other" /></Private>} />
      <Route path="/u/:handle/abonnes" element={<Private><LiveProfile view="followers" /></Private>} />
      <Route path="/u/:handle/abonnements" element={<Private><LiveProfile view="following" /></Private>} />
      <Route path="/u/:handle/options" element={<Private><LiveProfile view="options" /></Private>} />
      <Route path="/reels" element={<Private><Reels /></Private>} />
      <Route path="/messages" element={<Private><Messages /></Private>} />
      <Route path="/messages/conversations" element={<Private><Messages view="list" /></Private>} />
      <Route path="/messages/nouveau" element={<Private><Messages view="new" /></Private>} />
      <Route path="/messages/conversations/:id" element={<Private><Messages view="chat" /></Private>} />
      <Route path="/messages/conversations/:id/piece-jointe" element={<Private><Messages view="attachment" /></Private>} />
      <Route path="/messages/conversations/:id/vocal" element={<Private><Messages view="voice" /></Private>} />
      <Route path="/messages/conversations/:id/media" element={<Private><MessageViewer /></Private>} />
      <Route path="/messages/groupes" element={<Private><Groups /></Private>} />
      <Route path="/messages/groupes/nouveau" element={<Private><Groups view="create" /></Private>} />
      <Route path="/messages/groupes/:id" element={<Private><Groups view="chat" /></Private>} />
      <Route path="/messages/groupes/:id/infos" element={<Private><Groups view="info" /></Private>} />
      <Route path="/messages/groupes/:id/membres" element={<Private><Groups view="add" /></Private>} />
      <Route path="/messages/groupes/:id/inviter" element={<Private><Groups view="invite" /></Private>} />
      <Route path="/messages/groupes/:id/parametres" element={<Private><Groups view="settings" /></Private>} />
      <Route path="/messages/groupes/:id/quitter" element={<Private><Groups view="leave" /></Private>} />
      <Route path="/messages/communautes" element={<Private><Communities /></Private>} />
      <Route path="/profile" element={<Private><LiveProfile view="me" /></Private>} />
      <Route path="/profile/contenus" element={<Private><LiveProfile view="me" /></Private>} />
      <Route path="/profile/abonnes" element={<Private><LiveProfile view="followers" /></Private>} />
      <Route path="/profile/abonnements" element={<Private><LiveProfile view="following" /></Private>} />
      <Route path="/profile/modifier" element={<Private><LiveProfile view="edit" /></Private>} />
      <Route path="/settings/parrainage" element={<Private><Referral view="invite" /></Private>} />
      <Route path="/settings/parrainage/filleuls" element={<Private><Referral view="referrals" /></Private>} />
      <Route path="/settings/parrainage/remises" element={<Private><Referral view="rewards" /></Private>} />
      <Route path="/favorites" element={<Private><Favorites view="all" /></Private>} />
      <Route path="/favorites/videos" element={<Private><Favorites view="video" /></Private>} />
      <Route path="/favorites/detail" element={<Private><Favorites view="detail" /></Private>} />
      <Route path="/settings" element={<Private><Settings view="home" /></Private>} />
      <Route path="/settings/informations" element={<Private><Settings view="personal" /></Private>} />
      <Route path="/settings/securite" element={<Private><Settings view="security" /></Private>} />
      <Route path="/settings/notifications" element={<Private><Settings view="notifications" /></Private>} />
      <Route path="/settings/confidentialite" element={<Private><Settings view="privacy" /></Private>} />
      <Route path="/settings/bloques" element={<Private><Settings view="blocked" /></Private>} />
      <Route path="/settings/apparence" element={<Private><Settings view="appearance" /></Private>} />
      <Route path="/settings/langue" element={<Private><Settings view="language" /></Private>} />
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
      <Route path="/creer/abandon" element={<Private><Create view="abandon" /></Private>} />
      <Route path="/messages/communautes/nouvelle" element={<Private><Communities view="create" /></Private>} />
      <Route path="/messages/communautes/:id" element={<Private><Communities view="feed" /></Private>} />
      <Route path="/messages/communautes/:id/decouvrir" element={<Private><Communities view="discover" /></Private>} />
      <Route path="/messages/communautes/:id/infos" element={<Private><Communities view="info" /></Private>} />
      <Route path="/messages/communautes/:id/parametres" element={<Private><Communities view="settings" /></Private>} />
      <Route path="/messages/communautes/:id/quitter" element={<Private><Communities view="leave" /></Private>} />

      <Route path="/settings/badge" element={<Private><Badge view="home" /></Private>} />
      <Route path="/settings/badge/offres" element={<Private><Badge view="offers" /></Private>} />
      <Route path="/settings/badge/remise" element={<Private><Badge view="discount" /></Private>} />
      <Route path="/settings/badge/paiement" element={<Private><Badge view="payment" /></Private>} />
      <Route path="/settings/badge/resultat" element={<Private><Badge view="result" /></Private>} />
      <Route path="/settings/badge/gerer" element={<Private><Badge view="manage" /></Private>} />
      <Route path="/settings/compte" element={<Private><Account view="before-delete" /></Private>} />
      <Route path="/settings/compte/deconnexion" element={<Private><Account view="logout" /></Private>} />
      <Route path="/settings/compte/suppression" element={<Private><Account view="delete" /></Private>} />
      <Route path="/help" element={<Private><Help /></Private>} />
      <Route path="/help/feedback" element={<Private><Help view="feedback" /></Private>} />
      <Route path="/help/assistance" element={<Private><Help view="assist" /></Private>} />
      <Route path="/help/a-propos" element={<Private><Help view="about" /></Private>} />
      <Route path="/help/conditions" element={<Private><Help view="terms" /></Private>} />
      <Route path="/help/regles" element={<Private><Help view="terms" /></Private>} />
      <Route path="/help/confidentialite" element={<Private><Help view="privacy" /></Private>} />

      {/* 3. Recette visuelle : /screen/13 affiche W-013 (développement ou VITE_SCREEN_PREVIEW=true) */}
      {screenPreviewEnabled ? <Route path="/screens" element={<ScreenIndex />} /> : null}
      {screenPreviewEnabled ? <Route path="/screen/:id" element={<ScreenPreview />} /> : null}

      {/* 4. Fallback */}
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
    </Suspense>
  )
}
