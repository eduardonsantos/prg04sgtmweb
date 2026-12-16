import { diasDeAtraso } from './datas.js'

const STATUS_ENCERRADOS = ['CANCELADO', 'ESTORNADO']

/**
 * Situação efetiva do boleto para a interface: além do status gravado,
 * considera PENDENTE com vencimento já passado como "em atraso".
 * Não recalcula multa/juros; para valores atualizados use a API.
 */
export function boletoEmAtraso(boleto, referencia) {
  if (!boleto || STATUS_ENCERRADOS.includes(boleto.status)) return false
  if (boleto.status === 'VENCIDO') return true
  return boleto.status === 'PENDENTE' && diasDeAtraso(boleto.dataVencimento, referencia) > 0
}

export function boletoAtivo(boleto) {
  return (
    Boolean(boleto) &&
    boleto.ativo !== false &&
    boleto.estornado !== true &&
    !STATUS_ENCERRADOS.includes(boleto.status)
  )
}
