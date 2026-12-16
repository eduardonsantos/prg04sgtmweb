import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'
import { extrairLista, parametrosListagem } from '../../../infrastructure/api/resposta-api.js'

const RECURSO = '/contribuintes'

export async function listarContribuintes() {
  return extrairLista(
    await clienteHttp.get(`${RECURSO}/findall${parametrosListagem('nome,asc')}`),
  )
}

export function obterContribuinte(id) {
  return clienteHttp.get(`${RECURSO}/${id}`)
}

export function criarContribuinte(dados) {
  return clienteHttp.post(`${RECURSO}/save`, dados)
}

export function atualizarContribuinte(dados) {
  return clienteHttp.put(`${RECURSO}/update`, dados)
}

export function excluirContribuinte(id) {
  return clienteHttp.delete(`${RECURSO}/delete/${id}`)
}
