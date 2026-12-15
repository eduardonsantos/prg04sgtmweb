import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'
import { extrairLista, parametrosListagem } from '../../../infrastructure/api/resposta-api.js'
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
const MEIOS_PAGAMENTO = ['PIX', 'BOLETO', 'DINHEIRO', 'CARTAO', 'TRANSFERENCIA', 'BALCAO']

export function listarPagamentos() {
  return comFallbackDemonstracao(
    async () =>
      extrairLista(
        await clienteHttp.get(`${RECURSO}/findall${parametrosListagem('dataPagamento,desc')}`),
      ),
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
  // O backend aceita somente a data local de hoje (yyyy-MM-dd), sem UTC.
  const dadosNormalizados = { ...dados, dataPagamento: hojeIso() }

  return comFallbackDemonstracao(
    () => clienteHttp.post(`${RECURSO}/save`, dadosNormalizados),
    () => registrarPagamentoDemonstracao(dadosNormalizados),
  )
}

export function estornarPagamento(id, motivo) {
  return comFallbackDemonstracao(
    () =>
      clienteHttp.delete(
        `${RECURSO}/delete/${id}?motivo=${encodeURIComponent(motivo || '')}`,
      ),
    () => estornarPagamentoDemonstracao(id, motivo),
  )
}

function parcelasOrdenadas(lancamentoId) {
  return bancoDemonstracao.boletos
    .listar()
    .filter(
      (boleto) =>
        boleto.ativo !== false && String(boleto.lancamentoId) === String(lancamentoId),
    )
    .sort(
      (a, b) =>
        Number(a.numeroParcela ?? 999) - Number(b.numeroParcela ?? 999) ||
        String(a.dataVencimento).localeCompare(String(b.dataVencimento)) ||
        Number(a.id) - Number(b.id),
    )
}

function indiceDaParcela(parcelas, boletoId) {
  const indice = parcelas.findIndex((parcela) => String(parcela.id) === String(boletoId))
  return indice >= 0 ? indice : 0
}

function validarOrdemPagamento(boleto) {
  if (!boleto.lancamentoId) return
  const parcelas = parcelasOrdenadas(boleto.lancamentoId)
  const indiceAtual = indiceDaParcela(parcelas, boleto.id)
  const anteriorEmAberto = parcelas
    .slice(0, indiceAtual)
    .some((parcela) => ['PENDENTE', 'VENCIDO'].includes(parcela.status))

  if (anteriorEmAberto) {
    throw new Error(
      'Existe parcela anterior em aberto. Quite as parcelas na ordem de vencimento.',
    )
  }
}

function validarOrdemEstorno(boleto) {
  if (!boleto.lancamentoId) return
  const parcelas = parcelasOrdenadas(boleto.lancamentoId)
  const indiceAtual = indiceDaParcela(parcelas, boleto.id)
  const posteriorPaga = parcelas
    .slice(indiceAtual + 1)
    .some((parcela) => parcela.status === 'PAGO')

  if (posteriorPaga) {
    throw new Error(
      'Existe parcela posterior paga. Estorne da última parcela paga para a primeira.',
    )
  }
}

function registrarPagamentoDemonstracao(dados) {
  const boleto = bancoDemonstracao.boletos.buscar(dados.boletoId)
  if (!boleto || boleto.ativo === false) throw new Error('Boleto não encontrado.')
  if (boleto.status === 'PAGO') throw new Error('Este boleto já está pago.')
  if (!['PENDENTE', 'VENCIDO'].includes(boleto.status)) {
    throw new Error(
      `Somente boletos PENDENTES ou VENCIDOS podem ser pagos. Status atual: ${boleto.status}.`,
    )
  }

  validarOrdemPagamento(boleto)

  if (
    bancoDemonstracao.pagamentos
      .listar()
      .some(
        (pagamento) =>
          pagamento.ativo !== false && String(pagamento.boletoId) === String(boleto.id),
      )
  ) {
    throw new Error('Este boleto já possui um pagamento ativo registrado.')
  }

  const dataPagamento = dados.dataPagamento || hojeIso()
  if (dataPagamento > hojeIso()) throw new Error('A data do pagamento não pode ser futura.')

  const meioPagamento = String(dados.meioPagamento || 'BALCAO').trim().toUpperCase()
  if (!MEIOS_PAGAMENTO.includes(meioPagamento)) {
    throw new Error(
      `Meio de pagamento inválido. Valores aceitos: ${MEIOS_PAGAMENTO.join(', ')}.`,
    )
  }

  const codigoAutenticacao = String(dados.codigoAutenticacao || '').trim()
  if (codigoAutenticacao.length > 100) {
    throw new Error('O código de autenticação deve ter no máximo 100 caracteres.')
  }

  const valorAtualizado = calcularValorAtualizadoBoleto(boleto)
  if (arredondar(Number(dados.valorPago)) !== valorAtualizado.valorTotal) {
    throw new Error(
      `Valor pago divergente. Total atualizado do boleto: ${formatarMoeda(valorAtualizado.valorTotal)}.`,
    )
  }

  const sessao = lerSessaoLocal()
  const pagamento = bancoDemonstracao.pagamentos.criar({
    dataPagamento,
    valorPago: valorAtualizado.valorTotal,
    status: 'APROVADO',
    ativo: true,
    boletoId: boleto.id,
    usuarioId: sessao?.usuarioId ?? 0,
    usuarioNome: sessao?.nome || 'Operador local',
    meioPagamento,
    codigoAutenticacao: codigoAutenticacao || null,
  })

  bancoDemonstracao.boletos.atualizar({ id: boleto.id, status: 'PAGO' })
  return pagamento
}

function estornarPagamentoDemonstracao(id, motivo) {
  const motivoNormalizado = String(motivo || '').trim()
  if (motivoNormalizado.length < 5) {
    throw new Error('Informe o motivo do estorno com pelo menos 5 caracteres.')
  }

  const pagamento = bancoDemonstracao.pagamentos.buscar(id)
  if (!pagamento || pagamento.ativo === false || pagamento.status === 'ESTORNADO') {
    throw new Error('Este pagamento já foi estornado anteriormente.')
  }

  const boleto = bancoDemonstracao.boletos.buscar(pagamento.boletoId)
  if (!boleto) throw new Error('Boleto do pagamento não encontrado.')

  validarOrdemEstorno(boleto)

  const sessao = lerSessaoLocal()
  bancoDemonstracao.pagamentos.atualizar({
    id,
    ativo: false,
    status: 'ESTORNADO',
    motivoEstorno: motivoNormalizado,
    estornadoPor: sessao?.nome || 'Operador local',
    estornadoEm: new Date().toISOString(),
  })

  const vencimento = dataDeIso(boleto.dataVencimento)
  const agora = new Date()
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate())
  const vencido = vencimento && vencimento < hoje
  bancoDemonstracao.boletos.atualizar({
    id: boleto.id,
    status: vencido ? 'VENCIDO' : 'PENDENTE',
  })

  return { mensagem: 'Pagamento estornado com sucesso.' }
}
