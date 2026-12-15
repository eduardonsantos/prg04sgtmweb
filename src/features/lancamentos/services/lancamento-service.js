import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'
import { extrairLista, parametrosListagem } from '../../../infrastructure/api/resposta-api.js'

const RECURSO = '/lancamentos'

export async function listarLancamentos() {
  return extrairLista(
    await clienteHttp.get(`${RECURSO}/findall${parametrosListagem('dataLancamento,desc')}`),
  )
}

export async function listarLancamentosPorImovel(idImovel) {
  return extrairLista(await clienteHttp.get(`${RECURSO}/imovel/${idImovel}`))
}

export function criarLancamento(dados) {
  return clienteHttp.post(`${RECURSO}/save`, dados)
}

export function atualizarLancamento(dados) {
  return clienteHttp.put(`${RECURSO}/update`, dados)
}

export function excluirLancamento(id) {
  return clienteHttp.delete(`${RECURSO}/delete/${id}`)
}
