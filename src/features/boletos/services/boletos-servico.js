import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'

const RECURSO = '/boletos'

export function listarBoletos() {
  return clienteHttp.get(`${RECURSO}/findall`)
}

export function buscarBoleto(id) {
  return clienteHttp.get(`${RECURSO}/${id}`)
}

export function listarBoletosPendentes() {
  return clienteHttp.get(`${RECURSO}/pendentes`)
}

export function listarBoletosPorLancamento(idLancamento) {
  return clienteHttp.get(`${RECURSO}/lancamento/${idLancamento}`)
}

export function obterValorAtualizado(id) {
  return clienteHttp.get(`${RECURSO}/${id}/valor-atualizado`)
}

export function criarBoleto(dados) {
  return clienteHttp.post(`${RECURSO}/save`, dados)
}

export function atualizarBoleto(dados) {
  return clienteHttp.put(`${RECURSO}/update`, dados)
}

export function alterarStatusBoleto(id, dados) {
  return clienteHttp.patch(`${RECURSO}/${id}/status`, dados)
}

export function excluirBoleto(id) {
  return clienteHttp.delete(`${RECURSO}/delete/${id}`)
}
