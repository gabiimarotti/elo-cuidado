import { ArrowRight, BookOpenText, FileHeart, Stethoscope } from 'lucide-react'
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
          <img
            src="/images/consulta.jpg"
            alt="Imagem ilustrativa de uma profissional de saúde conversando com uma mulher."
            width="1000"
            height="1500"
          />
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
          <Link to="/guias" className="access-card">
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
