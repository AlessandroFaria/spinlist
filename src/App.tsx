import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import Login from './pages/Login/Login'
import Cadastro from './pages/Cadastro/Cadastro'
import Colecao from './pages/Colecao/Colecao'
import Adicionar from './pages/Adicionar/Adicionar'
import Listas from './pages/Listas/Listas'
import ListaPublica from './pages/ListaPublica/ListaPublica'
import Perfil from './pages/Perfil/Perfil'
import PerfilPublico from './pages/PerfilPublico/PerfilPublico'

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="min-h-dvh bg-[#0f0f0f]" />
  if (!user) return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/cadastro" element={<Cadastro />} />
        <Route path="/lista/:token" element={<ListaPublica />} />
        <Route
          path="/colecao"
          element={<PrivateRoute><Colecao /></PrivateRoute>}
        />
        <Route
          path="/adicionar"
          element={<PrivateRoute><Adicionar /></PrivateRoute>}
        />
        <Route
          path="/listas"
          element={<PrivateRoute><Listas /></PrivateRoute>}
        />
        <Route
          path="/perfil"
          element={<PrivateRoute><Perfil /></PrivateRoute>}
        />
        <Route path="/:username" element={<PerfilPublico />} />
      </Routes>
    </BrowserRouter>
  )
}
