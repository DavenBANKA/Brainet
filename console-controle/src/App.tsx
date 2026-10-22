import { Navigate, Route, Routes } from 'react-router-dom'
import { authToken } from './lib/api'
import { AccessPage, ConsolePage } from './pages'

function Private() { return authToken() ? <ConsolePage /> : <Navigate to="/connexion" replace /> }

export default function App() {
  return <Routes>
    <Route path="/" element={<Navigate to={authToken() ? '/accueil' : '/connexion'} replace />} />
    <Route path="/connexion" element={<AccessPage mode="login" />} />
    <Route path="/recuperation" element={<AccessPage mode="recovery" />} />
    <Route path="/reinitialisation" element={<AccessPage mode="reset" />} />
    <Route path="/acces-refuse" element={<AccessPage mode="denied" />} />
    <Route path="/*" element={<Private />} />
  </Routes>
}
