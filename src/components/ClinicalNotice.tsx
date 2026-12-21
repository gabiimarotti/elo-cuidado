import { ShieldAlert } from 'lucide-react'

export default function ClinicalNotice() {
  return (
    <aside className="clinical-notice" role="note">
      <ShieldAlert size={25} />
      <div>
        <strong>Sinais de alerta · SAMU 192</strong>
        <p>
          Estas informações são apenas educativas, não realizam diagnóstico e
          não substituem a avaliação de um profissional de saúde. Em caso de
          sinais de alerta, procure imediatamente uma UBS, maternidade, UPA ou
          ligue para o SAMU (192).
        </p>
      </div>
    </aside>
  )
}
