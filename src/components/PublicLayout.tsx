import type { ReactNode } from 'react'
import Brand from './Brand'
import ConnectionStatus from './ConnectionStatus'

export default function PublicLayout({
  children,
  theme = 'patient',
}: {
  children: ReactNode
  theme?: 'patient' | 'team'
}) {
  return (
    <div
      className={`public-shell ${theme === 'patient' ? 'patient-theme' : 'team-theme'}`}
    >
      <header className="public-header">
        <div className="public-header-inner">
          <Brand />
          <ConnectionStatus />
        </div>
      </header>
      <main className="public-content">{children}</main>
      <footer className="public-footer">
        Protótipo demonstrativo com dados 100% fictícios. Este aplicativo não
        realiza diagnóstico e não substitui um profissional de saúde.
      </footer>
    </div>
  )
}
