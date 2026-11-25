import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { authToken } from './lib/api'
import { AccountPage, FirstLoginPage, ForgotPage, LaunchPage, LoginPage, MailSentPage, PermissionPage, ResetPasswordPage, SessionPage, SpacePage, VerifyPage } from './access/AccessScreens'
import { Shell } from './console/Shell'
import { HomePage } from './console/Home'
import { LivePage } from './console/Live'
import { AnalyticsPage } from './console/Analytics'
import { AdminAccountsPage, AuditPage, DocumentPage, ProfilePage, SettingsPage } from './console/Pages'
import { GestionHome, MembersManagement, ModerationWorkspace, OfficeWorkspace, PlatformWorkspace } from './console/Workspaces'

function Private({ variant = 'home', dock = 'large', children }: { variant?: 'home' | 'live' | 'standard' | 'compact'; dock?: 'large' | 'small'; children: ReactNode }) {
  if (!authToken()) return <Navigate to="/connexion" replace />
  return <Shell variant={variant} dock={dock}>{children}</Shell>
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LaunchPage />} />
      <Route path="/connexion" element={<LoginPage />} />
      <Route path="/identite" element={<VerifyPage />} />
      <Route path="/recuperation" element={<ForgotPage />} />
      <Route path="/lien-envoye" element={<MailSentPage />} />
      <Route path="/mot-de-passe" element={<ResetPasswordPage />} />
      <Route path="/session" element={<SessionPage />} />
      <Route path="/acces-refuse" element={<PermissionPage />} />
      <Route path="/compte-indisponible" element={<AccountPage />} />
      <Route path="/espace" element={<SpacePage />} />
      <Route path="/premiere-connexion" element={<FirstLoginPage />} />
      <Route path="/documents/:id" element={<DocumentPage />} />
      <Route path="/accueil" element={<Private><HomePage /></Private>} />
      <Route path="/flux" element={<Private><LivePage /></Private>} />
      <Route path="/analyses/:domain?" element={<Private><AnalyticsPage /></Private>} />
      <Route path="/moderation/:tool?" element={<Private><ModerationWorkspace /></Private>} />
      <Route path="/gestion" element={<Private><GestionHome /></Private>} />
      <Route path="/gestion/membres/:tab?" element={<Private><MembersManagement /></Private>} />
      <Route path="/gestion/administrative/:tool?" element={<Private><OfficeWorkspace /></Private>} />
      <Route path="/gestion/plateforme/:tool?" element={<Private><PlatformWorkspace /></Private>} />
      <Route path="/acces" element={<Private><AdminAccountsPage /></Private>} />
      <Route path="/audit/:cat?" element={<Private><AuditPage /></Private>} />
      <Route path="/parametres" element={<Private><SettingsPage /></Private>} />
      <Route path="/profil" element={<Private><ProfilePage /></Private>} />
      <Route path="*" element={<Navigate to={authToken() ? '/accueil' : '/'} replace />} />
    </Routes>
  )
}
