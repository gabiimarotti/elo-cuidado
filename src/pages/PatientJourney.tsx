import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  TestTubeDiagonal,
  FileHeart,
  LockKeyhole,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import PublicLayout from '../components/PublicLayout'
import ClinicalNotice from '../components/ClinicalNotice'
import CareProgress from '../components/CareProgress'
import {
  cacheJourney,
  fetchJourney,
  forgetJourney,
  readJourney,
  type Journey,
} from '../lib/patient-journey'
import { useOnline } from '../lib/use-online'
import { careLabel, statusLabel } from '../lib/team'
import { getNextCareAction } from '../lib/care-progress'

export default function PatientJourney() {
  const [searchParams] = useSearchParams()
  const [code, setCode] = useState(() => {
    const requested = searchParams.get('codigo')?.trim().toUpperCase() ?? ''
    return /^PAC-[0-9]{3}$/.test(requested) ? requested : ''
  })
  const [pin, setPin] = useState('')
  const [journey, setJourney] = useState<Journey | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const online = useOnline()
  const [savedOffline, setSavedOffline] = useState(false)
  const [cacheUnavailable, setCacheUnavailable] = useState(false)
  const active = useRef<{ code: string; pin: string } | null>(null)
  useEffect(() => {
    if (!online || !active.current) return
    const credentials = active.current
    let cancelled = false
    let refreshing = false
    async function refresh() {
      if (refreshing || cancelled || active.current !== credentials) return
      refreshing = true
      try {
        const fresh = await fetchJourney(credentials.code, credentials.pin)
        if (cancelled || active.current !== credentials) return
        if (!fresh) {
          active.current = null
          setJourney(null)
          setError('Código ou PIN inválido.')
          await forgetJourney(credentials.code, credentials.pin)
          return
        }
        const saved = await cacheJourney(fresh, credentials.pin).then(
          () => true,
          () => false,
        )
        if (!cancelled && active.current === credentials) {
          setJourney(fresh)
          setSavedOffline(false)
          setCacheUnavailable(!saved)
        }
      } catch {
        // Retain the last verified copy while the API is unavailable.
      } finally {
        refreshing = false
      }
    }
    void refresh()
    const timer = savedOffline
      ? window.setInterval(() => void refresh(), 15000)
      : undefined
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [online, savedOffline])
  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setCacheUnavailable(false)
    active.current = null
    setJourney(null)
    setBusy(true)
    const credentials = { code: code.trim().toUpperCase(), pin }
    try {
      let fresh: Journey | null = null
      if (navigator.onLine) {
        try {
          fresh = await fetchJourney(credentials.code, credentials.pin)
          if (!fresh) {
            await forgetJourney(credentials.code, credentials.pin).catch(
              () => {},
            )
            setError('Código ou PIN inválido.')
            return
          }
        } catch {
          /* A previously verified local copy can be opened when the API is unavailable. */
        }
      }
      if (fresh) {
        const saved = await cacheJourney(fresh, credentials.pin).then(
          () => true,
          () => false,
        )
        setCacheUnavailable(!saved)
        setJourney(fresh)
        setSavedOffline(false)
      } else {
        const cached = await readJourney(credentials.code, credentials.pin)
        if (!cached) {
          setError(
            'Código ou PIN inválido, ou jornada ainda não salva neste dispositivo.',
          )
          return
        }
        setJourney(cached.journey)
        setSavedOffline(true)
      }
      active.current = credentials
      setPin('')
    } catch {
      setError('Não foi possível abrir a jornada salva. Tente novamente.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <PublicLayout>
      <div className="patient-page">
        {!journey && (
          <Link to="/" className="back-link">
            <ArrowLeft size={18} />
            Voltar ao início
          </Link>
        )}
        <div className="page-heading">
          <div>
            <h1>Área da paciente</h1>
            <p>
              {journey
                ? journey.codigo_paciente
                : 'Acompanhe sua jornada de cuidado.'}
            </p>
          </div>
          <span className="access-icon rose">
            <FileHeart size={30} strokeWidth={1.7} />
          </span>
        </div>
        {journey ? (
          <>
            <section className="form-card journey-card">
              <div className="journey-top">
                <h2>{careLabel(journey.linha_cuidado)}</h2>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    active.current = null
                    setJourney(null)
                  }}
                >
                  Sair da jornada
                </button>
              </div>
              {savedOffline && (
                <p className="pending-badge">Jornada salva offline</p>
              )}
              {cacheUnavailable && (
                <p className="pending-badge">
                  Não foi possível salvar a jornada para acesso offline.
                </p>
              )}
              <div className="journey-current">
                <h3 className="journey-label">Situação atual</h3>
                <CareProgress patient={journey} />
              </div>
              <section className="journey-next" aria-label="Seu próximo passo">
                <h3 className="journey-label">Seu próximo passo</h3>
                <p className="journey-action">{getNextCareAction(journey)}</p>
                <p className="journey-window">{journey.indicador_janela}</p>
              </section>
              <dl className="journey-status">
                <dt>Acompanhamento pela UBS</dt>
                <dd>{statusLabel(journey.status_busca_ativa)}</dd>
              </dl>
            </section>
            <section className="patient-guide-card">
              <div className="patient-guide-info">
                <div>
                  <h2>Guia de autocoleta DNA-HPV</h2>
                  <p>
                    Orientações passo a passo para conversar com a equipe de
                    saúde.
                  </p>
                </div>
                <span className="access-icon">
                  <TestTubeDiagonal size={28} strokeWidth={1.7} />
                </span>
              </div>
              <Link className="guide-button" to="/guias">
                <BookOpen size={18} />
                Acessar guias
              </Link>
            </section>
          </>
        ) : (
          <section className="form-card">
            <h2>Acesse sua jornada</h2>
            <p className="subtle">
              Informe o código da paciente e o PIN recebido da equipe de saúde.
            </p>
            <form className="login-form" onSubmit={(e) => void submit(e)}>
              <label htmlFor="patient-code">Código da paciente</label>
              <input
                id="patient-code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="PAC-001"
                required
              />
              <label htmlFor="patient-pin">PIN</label>
              <input
                id="patient-pin"
                type="password"
                inputMode="numeric"
                pattern="[0-9]{4}([0-9]{2})?"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                required
                placeholder="Informe seu PIN"
              />
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
              <button className="primary-button" disabled={busy} type="submit">
                {busy ? 'Consultando…' : 'Ver minha jornada'}
                <ArrowRight size={19} />
              </button>
              <button
                className="secondary-button"
                type="button"
                onClick={() => {
                  setCode('PAC-001')
                  setPin('1234')
                }}
              >
                <LockKeyhole size={17} />
                Preencher dados de demonstração
              </button>
            </form>
          </section>
        )}
        <ClinicalNotice />
        {!journey && (
          <Link to="/guias" className="text-button">
            <BookOpen size={18} />
            Acessar guias de saúde sem login
          </Link>
        )}
      </div>
    </PublicLayout>
  )
}
