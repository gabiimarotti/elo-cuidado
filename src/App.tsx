import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AuthProvider from './components/AuthProvider'
import SyncProvider from './components/SyncProvider'
import TeamLayout from './components/TeamLayout'
import Home from './pages/Home'
import Login from './pages/Login'
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Queue = lazy(() => import('./pages/Queue'))
const PatientJourney = lazy(() => import('./pages/PatientJourney'))
const Guides = lazy(() => import('./pages/Guides'))

export default function App() {
  return (
    <AuthProvider>
      <SyncProvider>
        <BrowserRouter>
          <Suspense fallback={<div className="center-state">Carregando…</div>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/equipe" element={<Login />} />
              <Route
                path="/ubs"
                element={
                  <TeamLayout>
                    <Dashboard />
                  </TeamLayout>
                }
              />
              <Route
                path="/acs"
                element={
                  <TeamLayout acsOnly>
                    <Queue />
                  </TeamLayout>
                }
              />
              <Route path="/paciente" element={<PatientJourney />} />
              <Route path="/guias" element={<Guides />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </SyncProvider>
    </AuthProvider>
  )
}
