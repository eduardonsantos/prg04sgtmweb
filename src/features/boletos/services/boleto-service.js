import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'
import { listarTodasAsPaginas } from '../../../infrastructure/api/paginacao.js'
import { extrairLista, parametrosListagem } from '../../../infrastructure/api/resposta-api.js'

const RECURSO = '/boletos'

export async function listarBoletos() {
  return extrairLista(
    await clienteHttp.get(`${RECURSO}/findall${parametrosListagem('dataVencimento,asc')}`),
  )
}

/** Todas as páginas: usado em agregações do painel e no extrato do contribuinte. */
export function listarTodosBoletos() {
  return listarTodasAsPaginas(RECURSO, { ordenacao: 'dataVencimento,asc' })
}

export async function listarBoletosPendentes() {
  return extrairLista(await clienteHttp.get(`${RECURSO}/pendentes`))
}

export async function listarBoletosPorLancamento(idLancamento) {
  return extrairLista(await clienteHttp.get(`${RECURSO}/lancamento/${idLancamento}`))
}

export function obterValorAtualizado(id) {
  return clienteHttp.get(`${RECURSO}/${id}/valor-atualizado`)
}
