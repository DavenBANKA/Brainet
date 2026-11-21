import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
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
import { Explore } from './screens/explore/Explore'
import { ExploreProfileRoute, ExploreSearchRoute } from './screens/explore/routes'
import { Reels } from './screens/reels/Reels'
import { ScreenIndex, ScreenPreview } from './screens/ScreenPreview'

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
  return (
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
      <Route path="/explore" element={<Private><Explore /></Private>} />
      <Route path="/explore/recherche" element={<Private><ExploreSearchRoute /></Private>} />
      <Route path="/u/:handle" element={<Private><ExploreProfileRoute /></Private>} />
      <Route path="/reels" element={<Private><Reels /></Private>} />

      {/* 3. Recette visuelle : /screen/13 affiche W-013 (développement ou VITE_SCREEN_PREVIEW=true) */}
      {screenPreviewEnabled ? <Route path="/screens" element={<ScreenIndex />} /> : null}
      {screenPreviewEnabled ? <Route path="/screen/:id" element={<ScreenPreview />} /> : null}

      {/* 4. Fallback */}
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  )
}
