import { useState, type ReactNode } from 'react'
import { NavLink, Link, Navigate, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  ListChecks,
  LogOut,
  Home,
  Building2,
  BookOpen,
  Menu,
  X,
  UserRound,
} from 'lucide-react'
import Brand from './Brand'
import ConnectionStatus from './ConnectionStatus'
import { useAuth } from '../lib/auth-context'
import { areaLabel } from '../lib/team'

export default function TeamLayout({
  children,
  acsOnly = false,
}: {
  children: ReactNode
  acsOnly?: boolean
}) {
  const { session, profile, loading, error, retryProfile, signOut } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  if (loading) return <div className="center-state">Carregando seu perfil…</div>
  if (!session && !profile) return <Navigate to="/equipe" replace />
  if (!profile || error)
    return (
      <div className="center-state">
        <p role="alert">{error ?? 'Perfil da equipe indisponível.'}</p>
        <button className="secondary-button" onClick={retryProfile}>
          Tentar novamente
        </button>
        <button
          className="primary-button"
          onClick={() => void signOut().then(() => navigate('/'))}
        >
          Sair
        </button>
      </div>
    )
  if (acsOnly && profile.role !== 'acs') return <Navigate to="/ubs" replace />

  const navItems = [
    { to: '/ubs', label: 'Visão geral', icon: LayoutDashboard },
    ...(profile.role === 'acs'
      ? [{ to: '/acs', label: 'Busca ativa', icon: ListChecks }]
      : []),
    { to: '/guias', label: 'Guias de saúde', icon: BookOpen },
  ]
  async function logout() {
    try {
      await signOut()
      navigate('/', { replace: true })
    } catch {
      setLogoutError('Não foi possível encerrar a sessão. Tente novamente.')
    }
  }
  return (
    <div className="team-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <Brand />
        <div className="sidebar-unit">
          <Building2 size={20} />
          <div>
            <strong>{profile.ubs_nome}</strong>
            <small>Unidade de demonstração</small>
          </div>
        </div>
        <nav aria-label="Navegação da equipe">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'active' : ''}`
              }
            >
              <Icon size={20} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <Link to="/" className="sidebar-link">
            <Home size={20} /> Início
          </Link>
          <div className="profile-block">
            <span className="avatar">
              <UserRound size={22} />
            </span>
            <div>
              <strong>{profile.codigo_agente}</strong>
              <small>
                {profile.role === 'gestora'
                  ? 'Gestora UBS'
                  : areaLabel(profile.microarea_id)}
              </small>
            </div>
          </div>
          <button className="sidebar-link logout" onClick={() => void logout()}>
            <LogOut size={20} /> Sair
          </button>
          {logoutError && <p role="alert">{logoutError}</p>}
        </div>
      </aside>
      {menuOpen && (
        <button
          className="menu-backdrop"
          aria-label="Fechar menu"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <div className="team-main">
        <header className="team-header">
          <div className="header-left">
            <button
              type="button"
              className="mobile-menu"
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
            <span className="mobile-brand">Elo Cuidado</span>
            <div className="header-unit">
              <Building2 size={18} />
              <span>{profile.ubs_nome}</span>
            </div>
          </div>
          <div className="header-right">
            <ConnectionStatus />
            <span className="header-user">{profile.codigo_agente}</span>
            <button
              className="mobile-logout"
              onClick={() => void logout()}
              aria-label="Sair"
            >
              <LogOut size={20} />
            </button>
          </div>
        </header>
        <main className="team-content">{children}</main>
        <footer className="team-footer">
          Dados 100% fictícios · Elo Cuidado
        </footer>
      </div>
      <nav className="bottom-nav" aria-label="Navegação móvel">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            <Icon size={22} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
