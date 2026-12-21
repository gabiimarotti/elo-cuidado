import {
  ArrowRight,
  BookOpen,
  HeartHandshake,
  ShieldCheck,
  UsersRound,
  Stethoscope,
  Baby,
  HeartPulse,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import PublicLayout from '../components/PublicLayout'

export default function Home() {
  return (
    <PublicLayout>
      <section className="home-hero">
        <div className="hero-copy">
          <span className="eyebrow">
            <span className="tiny-dot" /> CUIDADO NO TERRITÓRIO
          </span>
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
          <div className="hero-tags">
            <span>
              <ShieldCheck size={16} /> Dados fictícios
            </span>
            <span>
              <HeartHandshake size={16} /> Atenção primária
            </span>
          </div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="hero-center">
            <HeartHandshake size={72} strokeWidth={1.4} />
          </div>
          <div className="orbit-node node-one">
            <Stethoscope size={26} />
          </div>
          <div className="orbit-node node-two">
            <Baby size={26} />
          </div>
          <div className="orbit-node node-three">
            <HeartPulse size={26} />
          </div>
        </div>
      </section>
      <section className="access-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow muted">ACESSO AO APLICATIVO</p>
            <h2>Como podemos ajudar hoje?</h2>
          </div>
        </div>
        <div className="access-grid">
          <Link to="/equipe" className="access-card access-primary">
            <span className="access-icon">
              <UsersRound size={27} />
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
              <HeartPulse size={27} />
            </span>
            <div>
              <h3>Sou paciente</h3>
              <p>Consulte sua jornada e suas próximas etapas de cuidado.</p>
            </div>
            <span className="access-arrow">
              <ArrowRight size={20} />
            </span>
          </Link>
          <Link to="/guias" className="access-card">
            <span className="access-icon amber">
              <BookOpen size={27} />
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
