import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'

const RECURSO = '/impostos'

export function listarImpostos() {
  return clienteHttp.get(`${RECURSO}/findall`)
}

export function buscarImposto(id) {
  return clienteHttp.get(`${RECURSO}/${id}`)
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
