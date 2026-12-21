import { Check, CircleHelp } from 'lucide-react'
import { useId } from 'react'
import { getCareProgress } from '../lib/care-progress'
import type { Patient } from '../lib/team'

const stepLabels = {
  complete: 'registrada',
  current: 'etapa atual',
  pending: 'a seguir',
  unknown: 'a confirmar',
}

export default function CareProgress({
  patient,
  compact = false,
}: {
  patient: Pick<Patient, 'linha_cuidado' | 'etapa_atual' | 'indicador_janela'>
  compact?: boolean
}) {
  const progress = getCareProgress(patient)
  const id = useId()
  return (
    <div className={`care-progress ${compact ? 'care-progress-compact' : ''}`}>
      <p id={id} className="care-progress-summary">
        {progress?.summary ?? patient.etapa_atual}
      </p>
      {progress && (
        <ol
          role="list"
          aria-label="Etapas do cuidado"
          aria-describedby={id}
          className={`care-steps ${progress.kind === 'consultations' ? 'consultation-steps' : 'milestone-steps'}`}
        >
          {progress.steps.map((step, index) => (
            <li
              key={step.label}
              className={`care-step step-${step.state}`}
              aria-label={`${step.label}: ${stepLabels[step.state]}`}
              aria-current={step.state === 'current' ? 'step' : undefined}
            >
              <span className="step-marker" aria-hidden="true">
                {step.state === 'complete' ? (
                  <Check size={compact ? 10 : 12} strokeWidth={3} />
                ) : step.state === 'unknown' ? (
                  <CircleHelp size={compact ? 11 : 14} />
                ) : progress.kind === 'consultations' ? (
                  index + 1
                ) : (
                  <span />
                )}
              </span>
              {progress.kind === 'milestones' && (
                <span className="step-caption">
                  {step.label}
                  {step.state === 'unknown' && <small>A confirmar</small>}
                </span>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
