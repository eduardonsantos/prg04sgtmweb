import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'

const RECURSO = '/lancamentos'

export function listarLancamentos() {
  return clienteHttp.get(`${RECURSO}/findall`)
}

export function buscarLancamento(id) {
  return clienteHttp.get(`${RECURSO}/${id}`)
}

export function listarLancamentosPorImovel(idImovel) {
  return clienteHttp.get(`${RECURSO}/imovel/${idImovel}`)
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
