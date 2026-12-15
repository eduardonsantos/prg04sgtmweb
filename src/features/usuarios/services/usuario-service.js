import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'
import { extrairLista, parametrosListagem } from '../../../infrastructure/api/resposta-api.js'

const RECURSO = '/usuarios'

export async function listarUsuarios() {
  return extrairLista(await clienteHttp.get(`${RECURSO}/findall${parametrosListagem('nome,asc')}`))
}

export function criarUsuario(dados) {
  return clienteHttp.post(`${RECURSO}/save`, dados)
}

export function atualizarUsuario(dados) {
  return clienteHttp.put(`${RECURSO}/update`, dados)
}

export function excluirUsuario(id) {
  return clienteHttp.delete(`${RECURSO}/delete/${id}`)
}
