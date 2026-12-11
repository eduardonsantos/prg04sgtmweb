import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'
import { extrairLista } from '../../../infrastructure/api/resposta-api.js'
import { lerSessaoLocal } from '../../../infrastructure/auth/sessao-local.js'
import { comFallbackDemonstracao } from '../../../infrastructure/demonstracao/apoio-demonstracao.js'
import { bancoDemonstracao } from '../../../infrastructure/demonstracao/banco-demonstracao.js'
import {
  arredondar,
  calcularValorAtualizadoBoleto,
} from '../../../infrastructure/utils/calculo-tributario.js'
import { dataDeIso, hojeIso } from '../../../infrastructure/utils/datas.js'
import { formatarMoeda } from '../../../infrastructure/utils/formatadores.js'

const RECURSO = '/pagamentos'

export function listarPagamentos() {
  return comFallbackDemonstracao(
    async () => extrairLista(await clienteHttp.get(`${RECURSO}/findall`)),
    () => bancoDemonstracao.pagamentos.listar(),
  )
}

export function listarPagamentosPorUsuario(idUsuario) {
  return comFallbackDemonstracao(
    async () => extrairLista(await clienteHttp.get(`${RECURSO}/usuario/${idUsuario}`)),
    () =>
      bancoDemonstracao.pagamentos
        .listar()
        .filter(
          (pagamento) =>
            pagamento.ativo !== false &&
            String(pagamento.usuarioId) === String(idUsuario),
        ),
  )
}

export function registrarPagamento(dados) {
  return comFallbackDemonstracao(
    () => clienteHttp.post(`${RECURSO}/save`, dados),
    () => registrarPagamentoDemonstracao(dados),
  )
}

export function estornarPagamento(id) {
  return comFallbackDemonstracao(
    () => clienteHttp.delete(`${RECURSO}/delete/${id}`),
    () => estornarPagamentoDemonstracao(id),
  )
}

function registrarPagamentoDemonstracao(dados) {
  const boleto = bancoDemonstracao.boletos.buscar(dados.boletoId)
  if (!boleto || boleto.ativo === false) throw new Error('Boleto não encontrado.')
  if (boleto.status === 'PAGO') throw new Error('Este boleto já está pago.')
  if (!['PENDENTE', 'VENCIDO'].includes(boleto.status)) {
    throw new Error(`Somente boletos PENDENTES ou VENCIDOS podem ser pagos. Status atual: ${boleto.status}.`)
  }

  const valorAtualizado = calcularValorAtualizadoBoleto(boleto)
  if (arredondar(Number(dados.valorPago)) !== valorAtualizado.valorTotal) {
    throw new Error(
      `Valor pago divergente. Total atualizado do boleto: ${formatarMoeda(valorAtualizado.valorTotal)}.`,
    )
  }

  const sessao = lerSessaoLocal()
  const pagamento = bancoDemonstracao.pagamentos.criar({
    dataPagamento: dados.dataPagamento || hojeIso(),
    valorPago: valorAtualizado.valorTotal,
    status: 'APROVADO',
    ativo: true,
    boletoId: boleto.id,
    usuarioId: sessao?.usuarioId ?? 0,
    usuarioNome: sessao?.nome || 'Operador local',
  })

  bancoDemonstracao.boletos.atualizar({ id: boleto.id, status: 'PAGO' })
  return pagamento
}

function estornarPagamentoDemonstracao(id) {
  const pagamento = bancoDemonstracao.pagamentos.buscar(id)
  if (!pagamento || pagamento.ativo === false || pagamento.status === 'ESTORNADO') {
    throw new Error('Este pagamento já foi estornado anteriormente.')
  }

  const boleto = bancoDemonstracao.boletos.buscar(pagamento.boletoId)
  bancoDemonstracao.pagamentos.atualizar({ id, ativo: false, status: 'ESTORNADO' })

  if (boleto) {
    const vencimento = dataDeIso(boleto.dataVencimento)
    const agora = new Date()
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate())
    const vencido = vencimento && vencimento < hoje
    bancoDemonstracao.boletos.atualizar({
      id: boleto.id,
      status: vencido ? 'VENCIDO' : 'PENDENTE',
    })
  }

  return { mensagem: 'Pagamento estornado com sucesso.' }
}
