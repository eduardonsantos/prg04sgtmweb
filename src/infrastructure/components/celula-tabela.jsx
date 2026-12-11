import { Selo } from './selo.jsx'
import { formatarData, formatarMoeda, formatarNumero } from '../utils/formatadores.js'
import { tomDoStatus } from '../utils/status.js'

export function CelulaTabela({ linha, coluna }) {
  const bruto = linha[coluna.chave]

  if (coluna.renderizar) return coluna.renderizar(linha)

  switch (coluna.tipo) {
    case 'moeda':
      return formatarMoeda(bruto)
    case 'data':
      return formatarData(bruto)
    case 'numero':
      return formatarNumero(bruto)
    case 'status':
      return <Selo tom={tomDoStatus(bruto)}>{bruto}</Selo>
    case 'destaque':
      return <strong className="tabela__destaque">{bruto}</strong>
    case 'documento':
      return <span className="tabela__documento">{bruto}</span>
    default:
      return bruto ?? '—'
  }
}
