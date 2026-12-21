import { useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Stethoscope,
} from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'
import PublicLayout from '../components/PublicLayout'
import { useAuth } from '../lib/auth-context'
import { supabase } from '../lib/supabase'
import { useOnline } from '../lib/use-online'

export default function Login() {
  const {
    profile,
    loading,
    session,
    error: profileError,
    retryProfile,
    signOut,
  } = useAuth()
  const online = useOnline()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const demos = [
    {
      label: 'ACS · Microárea 01',
      email: 'acs1@elo-demo.local',
      password: import.meta.env.VITE_DEMO_ACS1_PASSWORD,
    },
    {
      label: 'ACS · Microárea 02',
      email: 'acs2@elo-demo.local',
      password: import.meta.env.VITE_DEMO_ACS2_PASSWORD,
    },
    {
      label: 'Gestora UBS',
      email: 'gestora@elo-demo.local',
      password: import.meta.env.VITE_DEMO_GESTORA_PASSWORD,
    },
  ]
  if (profile)
    return (
      <Navigate to={profile.role === 'gestora' ? '/ubs' : '/acs'} replace />
    )

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    if (!supabase || !online) {
      setError('Conecte-se à internet para entrar.')
      return
    }
    setSaving(true)
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (authError)
        setError('Não foi possível entrar. Confira seu e-mail e sua senha.')
    } catch {
      setError('Conexão indisponível. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }
  return (
    <PublicLayout theme="team">
      <div className="login-layout">
        <section className="login-intro">
          <Link to="/" className="back-link">
            <ArrowLeft size={18} /> Voltar ao início
          </Link>
          <div className="login-intro-icon">
            <Stethoscope size={38} />
          </div>
          <h1>
            Cuidado que
            <br />
            chega mais perto.
          </h1>
          <p>
            Organize a busca ativa e acompanhe as janelas de cuidado da sua
            microárea.
          </p>
          <div className="login-note">
            <LockKeyhole size={20} />
            <span>
              Ambiente de demonstração com acesso por perfil e dados fictícios.
            </span>
          </div>
        </section>
        <section className="form-card">
          <h2>Entrar na equipe</h2>
          <p className="subtle">
            Use as credenciais de sua conta de demonstração.
          </p>
          {session && profileError ? (
            <div className="form-error" role="alert">
              {profileError}
              <button
                type="button"
                className="text-button"
                onClick={retryProfile}
              >
                Tentar novamente
              </button>
              <button
                type="button"
                className="text-button"
                onClick={() => void signOut()}
              >
                Sair desta sessão
              </button>
            </div>
          ) : (
            <form
              onSubmit={(event) => void submit(event)}
              className="login-form"
            >
              <label htmlFor="email">E-mail</label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="acs1@elo-demo.local"
                required
              />
              <label htmlFor="password">Senha</label>
              <div className="password-field">
                <input
                  id="password"
                  type={visible ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite sua senha"
                  required
                />
                <button
                  type="button"
                  onClick={() => setVisible(!visible)}
                  aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              {error && (
                <p role="alert" className="form-error">
                  {error}
                </p>
              )}
              <button
                type="submit"
                className="primary-button"
                disabled={saving || loading || !online}
              >
                {saving || (session && loading) ? 'Entrando…' : 'Entrar'}
                <ArrowRight size={18} />
              </button>
            </form>
          )}
          <div className="demo-emails">
            <p>Preencher acesso de demonstração</p>
            {demos.map((demo) => (
              <button
                key={demo.email}
                className="demo-option"
                type="button"
                onClick={() => {
                  setEmail(demo.email)
                  setPassword(demo.password || '')
                  setVisible(false)
                  setError('')
                }}
              >
                {demo.label}
              </button>
            ))}
            <p className="demo-hint">
              {demos.every((demo) => demo.password)
                ? 'Escolha um perfil para preencher e-mail e senha. Depois, toque em Entrar.'
                : 'Escolha um perfil e informe a senha de demonstração.'}
            </p>
          </div>
        </section>
      </div>
    </PublicLayout>
  )
}
