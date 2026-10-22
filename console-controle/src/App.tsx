import { Navigate, Route, Routes } from 'react-router-dom'
import { authToken } from './lib/api'
import { AccessPage, ConsolePage, IdentityPage, LaunchPage, NoticePage, PasswordPage, SpacePage } from './pages'

function Private() { return authToken() ? <ConsolePage /> : <Navigate to="/connexion" replace /> }

export default function App() {
  return <Routes>
    <Route path="/" element={<LaunchPage />} />
    <Route path="/lancement" element={<LaunchPage />} />
    <Route path="/connexion" element={<AccessPage mode="login" />} />
    <Route path="/recuperation" element={<AccessPage mode="recovery" />} />
    <Route path="/reinitialisation" element={<AccessPage mode="reset" />} />
    <Route path="/identite" element={<IdentityPage />} />
    <Route path="/code" element={<IdentityPage state="invalid" />} />
    <Route path="/reauthentification" element={<IdentityPage state="reauth" />} />
    <Route path="/lien-envoye" element={<NoticePage kind="mail" />} />
    <Route path="/mot-de-passe" element={<PasswordPage />} />
    <Route path="/espace" element={<SpacePage />} />
    <Route path="/premiere-connexion" element={<NoticePage kind="rules" />} />
    <Route path="/compte-indisponible" element={<NoticePage kind="account" />} />
    <Route path="/acces-refuse" element={<AccessPage mode="denied" />} />
    <Route path="/*" element={<Private />} />
  </Routes>
}
