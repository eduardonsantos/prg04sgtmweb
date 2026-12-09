import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'

const RECURSO = '/usuarios'

export function listarUsuarios() {
  return clienteHttp.get(`${RECURSO}/findall`)
}

export function buscarUsuario(id) {
  return clienteHttp.get(`${RECURSO}/${id}`)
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
