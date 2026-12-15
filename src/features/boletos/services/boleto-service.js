import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'
import { extrairLista, parametrosListagem } from '../../../infrastructure/api/resposta-api.js'

const RECURSO = '/boletos'

export async function listarBoletos() {
  return extrairLista(
    await clienteHttp.get(`${RECURSO}/findall${parametrosListagem('dataVencimento,asc')}`),
  )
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

export function alterarStatusBoleto(id, status) {
  return clienteHttp.patch(`${RECURSO}/${id}/status`, { status })
}

export function excluirBoleto(id) {
  return clienteHttp.delete(`${RECURSO}/delete/${id}`)
}
