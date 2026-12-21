import {
  ArrowRight,
  BookOpenText,
  FileHeart,
  Stethoscope,
  HeartHandshake,
  HeartPulse,
  CalendarHeart,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import PublicLayout from '../components/PublicLayout'

export default function Home() {
  return (
    <PublicLayout>
      <section className="home-hero">
        <div className="hero-copy">
          <h1>Elo Cuidado</h1>
          <p className="hero-title">
            O cuidado continua.
            <br />
            Onde você estiver.
          </p>
          <p className="hero-description">
            Conectando pessoas, equipes de saúde e a comunidade para acompanhar
            a saúde da mulher de perto.
          </p>
        </div>
        <div className="hero-visual">
          <div className="hero-photo">
            <img
              src="/images/acolhimento.jpg"
              alt="Mãos que se acolhem em um gesto de cuidado e apoio."
              width="512"
              height="288"
            />
            <svg
              className="hero-motion"
              viewBox="0 0 512 288"
              aria-hidden="true"
            >
              <path d="M 0 100 C 40 90, 47 42, 105 39 S 119 -25, 165 -17 S 195 -4, 210 0" />
              <path d="M 338 0 C 380 35, 425 28, 452 8 S 523 -16, 528 36 S 523 78, 512 102" />
              <path d="M 512 207 C 465 189, 435 230, 425 260 S 382 308, 345 301 S 325 294, 316 288" />
              <path d="M 0 182 C -27 203, -19 260, 28 265 S 95 229, 135 239 S 184 269, 183 288" />
            </svg>
          </div>
          <span className="hero-care-icon hero-care-top" aria-hidden="true">
            <HeartHandshake size={36} strokeWidth={1.75} />
          </span>
          <span className="hero-care-icon hero-care-right" aria-hidden="true">
            <HeartPulse size={33} strokeWidth={1.75} />
          </span>
          <span className="hero-care-icon hero-care-bottom" aria-hidden="true">
            <CalendarHeart size={33} strokeWidth={1.75} />
          </span>
        </div>
      </section>
      <section className="access-section">
        <div className="section-heading">
          <div>
            <h2>Como podemos ajudar hoje?</h2>
          </div>
        </div>
        <div className="access-grid">
          <Link to="/equipe" className="access-card access-primary">
            <span className="access-icon">
              <Stethoscope size={27} strokeWidth={1.7} />
            </span>
            <div>
              <h3>Sou da equipe UBS / ACS</h3>
              <p>Acompanhe prioridades e registre o cuidado no território.</p>
            </div>
            <span className="access-arrow">
              <ArrowRight size={20} />
            </span>
          </Link>
          <Link to="/paciente" className="access-card">
            <span className="access-icon rose">
              <FileHeart size={27} strokeWidth={1.7} />
            </span>
            <div>
              <h3>Sou paciente</h3>
              <p>Consulte sua jornada e suas próximas etapas de cuidado.</p>
            </div>
            <span className="access-arrow">
              <ArrowRight size={20} />
            </span>
          </Link>
          <Link to="/guias" className="access-card access-guides">
            <span className="access-icon amber">
              <BookOpenText size={27} strokeWidth={1.7} />
            </span>
            <div>
              <h3>Guias de saúde da mulher</h3>
              <p>Conteúdos educativos de acesso livre, inclusive offline.</p>
            </div>
            <span className="access-arrow">
              <ArrowRight size={20} />
            </span>
          </Link>
        </div>
      </section>
    </PublicLayout>
  )
}
