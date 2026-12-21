import {
  ArrowLeft,
  Baby,
  BookOpenText,
  CalendarCheck,
  ClipboardCheck,
  ClipboardList,
  PackageCheck,
  ShieldAlert,
  Stethoscope,
  Hand,
  TestTubeDiagonal,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import ClinicalNotice from '../components/ClinicalNotice'
import PublicLayout from '../components/PublicLayout'
import { useAuth } from '../lib/auth-context'

export default function Guides() {
  const { profile } = useAuth()
  return (
    <PublicLayout theme="guides">
      <div className="guides-page">
        <Link
          to={profile ? (profile.role === 'gestora' ? '/ubs' : '/acs') : '/'}
          className="back-link"
        >
          <ArrowLeft size={18} />
          {profile ? 'Voltar ao painel' : 'Voltar ao início'}
        </Link>
        <div className="page-heading">
          <div>
            <p className="eyebrow muted">ACESSO LIVRE</p>
            <h1>Guias de saúde da mulher</h1>
            <p>
              Orientações educativas para conversar com a sua equipe de saúde.
            </p>
          </div>
          <span className="access-icon amber">
            <BookOpenText size={30} strokeWidth={1.7} aria-hidden="true" />
          </span>
        </div>
        <ClinicalNotice />
        <section className="guide-card">
          <div className="guide-heading">
            <span className="care-icon guide-topic-icon">
              <TestTubeDiagonal
                size={25}
                strokeWidth={1.7}
                aria-hidden="true"
              />
            </span>
            <div>
              <h2>Teste DNA-HPV e autocoleta</h2>
              <p>Prevenção e rastreamento</p>
            </div>
          </div>
          <p>
            O teste molecular ajuda a identificar a presença do HPV relacionado
            ao câncer do colo do útero. O rastreamento é oferecido dos 25 aos 64
            anos para quem já iniciou a vida sexual. A equipe da UBS orienta o
            rastreamento e, em situações previstas pelo protocolo, pode oferecer
            a autocoleta.
          </p>
          <ol className="guide-steps" role="list">
            <li>
              <Stethoscope aria-hidden="true" />
              <div>
                <strong>Converse com a UBS</strong>
                <p>
                  Confirme se a autocoleta é indicada para você e receba as
                  instruções da equipe.
                </p>
              </div>
            </li>
            <li>
              <PackageCheck aria-hidden="true" />
              <div>
                <strong>Receba o kit e a orientação</strong>
                <p>
                  Leia as instruções do kit entregue pela equipe. Lave as mãos e
                  abra a embalagem, segurando o coletor pela haste.
                </p>
              </div>
            </li>
            <li>
              <Hand aria-hidden="true" />
              <div>
                <strong>Escolha um local reservado</strong>
                <p>
                  Fique em uma posição confortável e evite tocar na ponta de
                  coleta.
                </p>
              </div>
            </li>
            <li>
              <TestTubeDiagonal aria-hidden="true" />
              <div>
                <strong>Faça a autocoleta</strong>
                <p>
                  Use o coletor na vagina conforme as instruções específicas do
                  seu kit. Guarde a amostra no recipiente indicado pela equipe.
                </p>
              </div>
            </li>
            <li>
              <ClipboardCheck aria-hidden="true" />
              <div>
                <strong>Entregue a amostra e acompanhe</strong>
                <p>
                  Devolva a amostra conforme combinado e confirme com a UBS como
                  receber o resultado.
                </p>
              </div>
            </li>
          </ol>
          <a
            className="source-link"
            href="https://www.gov.br/inca/pt-br/assuntos/gestor-e-profissional-de-saude/controle-do-cancer-do-colo-do-utero/acoes/deteccao-precoce"
            target="_blank"
            rel="noreferrer"
          >
            Fonte: INCA — rastreamento e autocoleta
          </a>
          <a
            className="source-link"
            href="https://www.ribeiraopreto.sp.gov.br/portal/pdf/saude632.pdf#page=40"
            target="_blank"
            rel="noreferrer"
          >
            Orientações de autocoleta — Secretaria Municipal de Saúde de
            Ribeirão Preto
          </a>
        </section>
        <section className="guide-card">
          <div className="guide-heading">
            <span className="care-icon guide-topic-icon">
              <Baby size={25} aria-hidden="true" />
            </span>
            <div>
              <h2>Pré-natal e puerpério</h2>
              <p>Marcos da Rede Alyne</p>
            </div>
          </div>
          <ul className="guide-milestones" role="list">
            <li>
              <CalendarCheck aria-hidden="true" />
              <div>
                <strong>Até 12 semanas</strong>
                <p>Iniciar o pré-natal na UBS.</p>
              </div>
            </li>
            <li>
              <ClipboardList aria-hidden="true" />
              <div>
                <strong>7 consultas ou mais</strong>
                <p>Manter o acompanhamento conforme orientação da equipe.</p>
              </div>
            </li>
            <li>
              <Baby aria-hidden="true" />
              <div>
                <strong>Até o 7º dia pós-parto</strong>
                <p>Acompanhar a puérpera e o bebê com visita da equipe.</p>
              </div>
            </li>
          </ul>
          <a
            className="source-link"
            href="https://bvsms.saude.gov.br/bvs/saudelegis/gm/2024/prt5350_13_09_2024.html"
            target="_blank"
            rel="noreferrer"
          >
            Fonte: Ministério da Saúde — Rede Alyne
          </a>
        </section>
        <section className="guide-card alert-guide">
          <div className="guide-heading">
            <span className="metric-icon red">
              <ShieldAlert size={25} aria-hidden="true" />
            </span>
            <div>
              <h2>Sinais de alerta</h2>
              <p>Gestação e puerpério</p>
            </div>
          </div>
          <ClinicalNotice />
          <ul>
            <li>Dor de cabeça forte ou persistente.</li>
            <li>Alterações repentinas na visão.</li>
            <li>Inchaço súbito importante.</li>
            <li>Sangramento vaginal ou febre.</li>
            <li>
              Na gestação, perceber que o bebê está se movimentando menos.
            </li>
          </ul>
          <a
            className="source-link"
            href="https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/s/saude-da-mulher/publicacoes/caderneta-brasileira-da-gestante.pdf"
            target="_blank"
            rel="noreferrer"
          >
            Fonte: Ministério da Saúde — Caderneta Brasileira da Gestante
          </a>
        </section>
      </div>
    </PublicLayout>
  )
}
