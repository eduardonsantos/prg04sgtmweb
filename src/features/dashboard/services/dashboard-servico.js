import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'
import { estaEmModoDemonstracao } from '../../../infrastructure/demonstracao/apoio-demonstracao.js'
import { bancoDemonstracao } from '../../../infrastructure/demonstracao/banco-demonstracao.js'
import { arredondar } from '../../../infrastructure/utils/calculo-tributario.js'

/**
 * Recalcula os indicadores a partir do estado mockado compartilhado.
 * Assim o painel reflete lançamentos, pagamentos e estornos feitos nas demais telas.
 */
export function calcularResumoDemonstracao() {
  const lancamentos = bancoDemonstracao.lancamentos
    .listar()
    .filter((lancamento) => lancamento.ativo !== false)
  const boletos = bancoDemonstracao.boletos
    .listar()
    .filter((boleto) => boleto.ativo !== false)
  const pagamentos = bancoDemonstracao.pagamentos
    .listar()
    .filter((pagamento) => pagamento.ativo !== false && pagamento.status === 'APROVADO')

  const totalLancado = arredondar(
    lancamentos.reduce((soma, item) => soma + (Number(item.valorTotalCalculado) || 0), 0),
  )
  const totalArrecadado = arredondar(
    pagamentos.reduce((soma, item) => soma + (Number(item.valorPago) || 0), 0),
  )
  const emAberto = boletos.filter((boleto) => ['PENDENTE', 'VENCIDO'].includes(boleto.status))
  const totalEmAberto = arredondar(
    emAberto.reduce((soma, item) => soma + (Number(item.valorBoleto) || 0), 0),
  )
  const totalVencido = arredondar(
    boletos
      .filter((boleto) => boleto.status === 'VENCIDO')
      .reduce((soma, item) => soma + (Number(item.valorBoleto) || 0), 0),
  )

  const boletosPorStatus = boletos.reduce((contagem, boleto) => {
    contagem[boleto.status] = (contagem[boleto.status] || 0) + 1
    return contagem
  }, {})

  return { totalLancado, totalArrecadado, totalEmAberto, totalVencido, boletosPorStatus }
}

export async function obterResumoDashboard() {
  if (estaEmModoDemonstracao()) {
    return { resumo: calcularResumoDemonstracao(), origem: 'demonstracao' }
  }

  try {
    return { resumo: await clienteHttp.get('/dashboard/resumo'), origem: 'api' }
  } catch (erro) {
    if (erro?.semConexao) {
      return { resumo: calcularResumoDemonstracao(), origem: 'fallback' }
    }
    throw erro
  }
}
