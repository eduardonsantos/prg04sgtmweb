import { Icone } from '../../../infrastructure/components/icone.jsx'

export function CardIndicador({ rotulo, valor, nota, icone, variante = 'padrao' }) {
  return (
    <article className={`kpi kpi--${variante}`}>
      <div className="kpi__topo">
        <span className="kpi__rotulo">{rotulo}</span>
        <span className="kpi__icone">
          <Icone nome={icone} tamanho={18} />
        </span>
      </div>
      <strong className="kpi__valor">{valor}</strong>
      <span className="kpi__nota">{nota}</span>
    </article>
  )
}
