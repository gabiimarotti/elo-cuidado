import { HeartPulse } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Brand() {
  return (
    <Link className="brand" to="/" aria-label="Elo Cuidado, início">
      <span className="brand-mark">
        <HeartPulse size={24} aria-hidden="true" />
      </span>
      <span>
        <strong>Elo Cuidado</strong>
        <small>Saúde da mulher</small>
      </span>
    </Link>
  )
}
