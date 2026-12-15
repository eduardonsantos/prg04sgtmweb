import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'
import { extrairLista, parametrosListagem } from '../../../infrastructure/api/resposta-api.js'

const RECURSO = '/impostos'

export async function listarImpostos() {
  return extrairLista(
    await clienteHttp.get(`${RECURSO}/findall${parametrosListagem('descricao,asc')}`),
  )
}

export function criarImposto(dados) {
  return clienteHttp.post(`${RECURSO}/save`, dados)
}

export function atualizarImposto(dados) {
  return clienteHttp.put(`${RECURSO}/update`, dados)
}

export function excluirImposto(id) {
  return clienteHttp.delete(`${RECURSO}/delete/${id}`)
}
