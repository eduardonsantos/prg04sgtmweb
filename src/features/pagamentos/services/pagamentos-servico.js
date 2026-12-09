import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'

const RECURSO = '/pagamentos'

export function listarPagamentos() {
  return clienteHttp.get(`${RECURSO}/findall`)
}

export function buscarPagamento(id) {
  return clienteHttp.get(`${RECURSO}/${id}`)
}

export function listarPagamentosPorUsuario(idUsuario) {
  return clienteHttp.get(`${RECURSO}/usuario/${idUsuario}`)
}

export function registrarPagamento(dados) {
  return clienteHttp.post(`${RECURSO}/save`, dados)
}

export function atualizarPagamento(dados) {
  return clienteHttp.put(`${RECURSO}/update`, dados)
}

export function estornarPagamento(id) {
  return clienteHttp.delete(`${RECURSO}/delete/${id}`)
}
