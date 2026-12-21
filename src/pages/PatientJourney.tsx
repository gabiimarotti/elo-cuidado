import { useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Microscope,
  HeartPulse,
  LockKeyhole,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import PublicLayout from '../components/PublicLayout'
import ClinicalNotice from '../components/ClinicalNotice'
import CareProgress from '../components/CareProgress'
import { supabase } from '../lib/supabase'
import { useOnline } from '../lib/use-online'
import { careLabel } from '../lib/team'
import { StatusBadge } from '../components/PatientBadge'

type Journey = {
  codigo_paciente: string
  linha_cuidado: string
  etapa_atual: string
  indicador_janela: string
  status_busca_ativa: string
}

export default function PatientJourney() {
  const [code, setCode] = useState('')
  const [pin, setPin] = useState('')
  const [journey, setJourney] = useState<Journey | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const online = useOnline()
  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setJourney(null)
    if (!supabase || !online) {
      setError('Conecte-se para consultar sua jornada.')
      return
    }
    setBusy(true)
    try {
      const { data, error: rpcError } = await supabase.rpc('jornada_paciente', {
        p_codigo_paciente: code.trim().toUpperCase(),
        p_pin_demo: pin,
      })
      if (rpcError) {
        setError('Não foi possível consultar a jornada.')
        return
      }
      if (!data) {
        setError('Código ou PIN inválido.')
        return
      }
      setJourney(data as Journey)
      setPin('')
    } catch {
      setError('Conexão indisponível. Tente novamente.')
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
            <HeartPulse size={30} />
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
                  onClick={() => setJourney(null)}
                >
                  Sair da jornada
                </button>
              </div>
              <CareProgress patient={journey} />
              <div className="journey-next">
                <ArrowRight size={20} />
                <div>
                  <strong>Acompanhamento</strong>
                  <p>{journey.indicador_janela}</p>
                </div>
              </div>
              <div className="journey-status">
                <StatusBadge status={journey.status_busca_ativa} />
              </div>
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
                  <Microscope size={28} />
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
              Informe o código fictício e o PIN de demonstração.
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
                pattern="[0-9]{4}"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                required
                placeholder="1234"
              />
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
              <button
                className="primary-button"
                disabled={busy || !online}
                type="submit"
              >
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
