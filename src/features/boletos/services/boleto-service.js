import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'
import { extrairLista, parametrosListagem } from '../../../infrastructure/api/resposta-api.js'
import { comFallbackDemonstracao } from '../../../infrastructure/demonstracao/apoio-demonstracao.js'
import { bancoDemonstracao } from '../../../infrastructure/demonstracao/banco-demonstracao.js'
import { calcularValorAtualizadoBoleto } from '../../../infrastructure/utils/calculo-tributario.js'

const RECURSO = '/boletos'
const STATUS_MANUAIS = ['PENDENTE', 'VENCIDO']

export function listarBoletos() {
  return comFallbackDemonstracao(
    async () =>
      extrairLista(
        await clienteHttp.get(`${RECURSO}/findall${parametrosListagem('dataVencimento,asc')}`),
      ),
    () => bancoDemonstracao.boletos.listar(),
  )
}

export function listarBoletosPendentes() {
  return comFallbackDemonstracao(
    async () => extrairLista(await clienteHttp.get(`${RECURSO}/pendentes`)),
    () =>
      bancoDemonstracao.boletos
        .listar()
        .filter((boleto) => boleto.ativo !== false && boleto.status === 'PENDENTE'),
  )
}

export function listarBoletosPorLancamento(idLancamento) {
  return comFallbackDemonstracao(
    async () => extrairLista(await clienteHttp.get(`${RECURSO}/lancamento/${idLancamento}`)),
    () =>
      bancoDemonstracao.boletos
        .listar()
        .filter(
          (boleto) =>
            boleto.ativo !== false &&
            String(boleto.lancamentoId) === String(idLancamento),
        ),
  )
}

export function obterValorAtualizado(id) {
  return comFallbackDemonstracao(
    () => clienteHttp.get(`${RECURSO}/${id}/valor-atualizado`),
    () => {
      const boleto = bancoDemonstracao.boletos.buscar(id)
      if (!boleto || boleto.ativo === false) throw new Error('Boleto não encontrado.')
      return calcularValorAtualizadoBoleto(boleto)
    },
  )
}

export function alterarStatusBoleto(id, status) {
  return comFallbackDemonstracao(
    () => clienteHttp.patch(`${RECURSO}/${id}/status`, { status }),
    () => {
      const boleto = bancoDemonstracao.boletos.buscar(id)
      if (!boleto || boleto.ativo === false) throw new Error('Boleto não encontrado.')
      if (boleto.status === 'PAGO') {
        throw new Error('Boleto já pago. Para revertê-lo utilize o estorno de pagamento.')
      }
      if (status === 'PAGO') {
        throw new Error('O status PAGO só pode ser definido pelo fluxo de pagamento.')
      }
      if (!STATUS_MANUAIS.includes(status)) {
        throw new Error('Status inválido. Valores aceitos: PENDENTE ou VENCIDO.')
      }
      return bancoDemonstracao.boletos.atualizar({ id, status })
    },
  )
}

export function excluirBoleto(id) {
  return comFallbackDemonstracao(
    () => clienteHttp.delete(`${RECURSO}/delete/${id}`),
    () => {
      const boleto = bancoDemonstracao.boletos.buscar(id)
      if (!boleto || boleto.ativo === false) throw new Error('Boleto não encontrado.')
      if (boleto.status === 'PAGO') {
        throw new Error('Não é possível excluir um boleto pago. Utilize o estorno de pagamento.')
      }
      bancoDemonstracao.boletos.atualizar({ id, ativo: false })
      return { mensagem: 'Boleto inativado com sucesso.' }
    },
  )
}
