import { useState } from 'react'
import { Check, Copy, ExternalLink, KeyRound } from 'lucide-react'
import QRCode from 'qrcode'
import { useAuth } from '../lib/auth-context'
import { clientForUser } from '../lib/supabase'
import { useOnline } from '../lib/use-online'
import { Modal } from './VisitDialog'

export default function PatientAccess({ code }: { code: string }) {
  const online = useOnline()
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        className="secondary-button patient-access-trigger"
        disabled={!online}
        title={!online ? 'Conecte-se para gerar um acesso.' : undefined}
        onClick={() => setOpen(true)}
      >
        <KeyRound size={17} /> Gerar acesso
      </button>
      {open && <PatientAccessDialog code={code} close={() => setOpen(false)} />}
    </>
  )
}

function PatientAccessDialog({
  code,
  close,
}: {
  code: string
  close: () => void
}) {
  const { profile } = useAuth()
  const online = useOnline()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState<'code' | 'pin' | null>(null)
  const [access, setAccess] = useState<{ pin: string; qr: string } | null>(null)
  const url = new URL('/paciente', window.location.origin)
  url.searchParams.set('codigo', code)
  const link = url.href

  async function generate() {
    if (!profile || !online || busy) return
    setBusy(true)
    setError('')
    setCopied(null)
    setAccess(null)
    try {
      const qr = await QRCode.toDataURL(link, { width: 180, margin: 2 })
      const client = await clientForUser(profile.id)
      const { data, error: rpcError } = await client.rpc(
        'gerar_acesso_paciente',
        {
          p_codigo_paciente: code,
        },
      )
      if (
        rpcError ||
        !data ||
        typeof data !== 'object' ||
        Array.isArray(data) ||
        data.codigo_paciente !== code ||
        typeof data.pin !== 'string' ||
        !/^\d{6}$/.test(data.pin)
      )
        throw new Error('Invalid access response')
      setAccess({ pin: data.pin, qr })
    } catch {
      setError(
        'Não foi possível confirmar a emissão. Confira a conexão e tente gerar um novo PIN.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function copyField(field: 'code' | 'pin', value: string) {
    setCopied(null)
    try {
      await navigator.clipboard.writeText(value)
      setCopied(field)
      setError('')
    } catch {
      setError(
        'Não foi possível copiar automaticamente. Selecione o campo para copiar manualmente.',
      )
    }
  }

  return (
    <Modal title="Gerar acesso da paciente" close={close} busy={busy}>
      <p className="modal-context">
        <KeyRound size={17} /> {code}
      </p>
      <div className="patient-access-panel">
        <p className="subtle">
          Emita um PIN para a paciente consultar sua jornada. Cada nova emissão
          substitui o PIN de acesso anterior.
        </p>
        {!online && (
          <p className="field-hint">
            Conecte-se à internet para emitir um PIN.
          </p>
        )}
        {access && (
          <>
            <p className="access-issued" role="status">
              Acesso gerado com sucesso.
            </p>
            <div className="access-credentials">
              {(
                [
                  [
                    'code',
                    'Código da paciente',
                    'Copiar código da paciente',
                    code,
                  ],
                  ['pin', 'PIN de acesso', 'Copiar PIN de acesso', access.pin],
                ] as const
              ).map(([field, label, copyLabel, value]) => (
                <div className="access-credential" key={field}>
                  <label htmlFor={`access-${field}`}>{label}</label>
                  <div className="access-copy-input">
                    <input id={`access-${field}`} readOnly value={value} />
                    <button
                      type="button"
                      aria-label={copyLabel}
                      title={copied === field ? 'Copiado' : copyLabel}
                      onClick={() => void copyField(field, value)}
                    >
                      {copied === field ? (
                        <Check size={18} aria-hidden="true" />
                      ) : (
                        <Copy size={18} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <span className="sr-only" role="status">
              {copied === 'code'
                ? 'Código copiado.'
                : copied === 'pin'
                  ? 'PIN copiado.'
                  : ''}
            </span>
            <img
              className="access-qr"
              src={access.qr}
              alt="QR Code de acesso à jornada"
              width={180}
              height={180}
            />
            <p className="field-hint">
              A paciente pode ler o QR Code com a câmera do celular e informar o
              PIN recebido.
            </p>
            <label className="access-link-field">
              Link da paciente
              <input readOnly value={link} />
            </label>
            <a
              className="secondary-button"
              href={link}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink size={17} /> Abrir jornada
            </a>
          </>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button
          type="button"
          className={access ? 'secondary-button' : 'primary-button'}
          disabled={!online || busy}
          onClick={() => void generate()}
        >
          <KeyRound size={18} />{' '}
          {busy
            ? 'Gerando…'
            : access
              ? 'Gerar novo PIN'
              : 'Gerar PIN de acesso'}
        </button>
      </div>
    </Modal>
  )
}
