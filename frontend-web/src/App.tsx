import { Navigate, Route, Routes } from 'react-router-dom'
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
import {
  CombinedPage,
  CreatePage,
  ExplorePage,
  FeedPage,
  MessagesPage,
  ProfilePage,
  ReelsPage,
  ScreenPage,
  SettingsPage,
} from './pages/MainPages'
import { authToken, persistSession } from './lib/api'

function Private({ children }: { children: ReactNode }) {
  if (!authToken()) {
    persistSession('brainet-demo-local-token', {
      id: 'demo-user-1',
      firstName: 'Camille',
      lastName: 'Laurent',
      email: 'camille@brainet.africa',
    })
  }
  return <>{children}</>
}

export default function App() {
  return (
    <Routes>
      {/* 1. Onboarding & Authentication Routes */}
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

      {/* 2. Core Social Application Routes */}
      <Route path="/home" element={<Private><FeedPage /></Private>} />
      <Route path="/explore" element={<Private><ExplorePage /></Private>} />
      <Route path="/reels" element={<Private><ReelsPage /></Private>} />
      <Route path="/messages" element={<Private><MessagesPage /></Private>} />
      <Route path="/create" element={<Private><CreatePage /></Private>} />
      <Route path="/combined" element={<Private><CombinedPage /></Private>} />
      <Route path="/profile" element={<Private><ProfilePage /></Private>} />
      <Route path="/profile/:username" element={<Private><ProfilePage /></Private>} />
      <Route path="/settings" element={<Private><SettingsPage /></Private>} />
      <Route path="/post/:id" element={<Private><FeedPage /></Private>} />

      {/* 3. Screen Routes (Backward Compatibility with AppShell & modals) */}
      <Route path="/screen/:id" element={<ScreenPage />} />

      {/* 4. Fallback */}
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  )
}
