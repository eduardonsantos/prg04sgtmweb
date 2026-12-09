import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'

const RECURSO = '/contribuintes'

export function listarContribuintes() {
  return clienteHttp.get(`${RECURSO}/findall`)
}

export function buscarContribuinte(id) {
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
