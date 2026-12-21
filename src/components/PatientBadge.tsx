import { priorityLabel, statusLabel } from '../lib/team'

export function PriorityBadge({ priority }: { priority: string }) {
  return (
    <span
      className={`badge priority ${priority === 'Alta' ? 'high' : priority === 'Media' ? 'medium' : 'low'}`}
    >
      <span className="tiny-dot" />
      {priorityLabel(priority)}
    </span>
  )
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`badge status ${status === 'Atendimento concluido' ? 'complete' : ''}`}
    >
      {statusLabel(status)}
    </span>
  )
}
