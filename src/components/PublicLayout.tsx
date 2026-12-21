import type { ReactNode } from 'react'
import Brand from './Brand'
import ConnectionStatus from './ConnectionStatus'

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="public-shell">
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
