import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'

const RECURSO = '/imoveis'

export function listarImoveis() {
  return clienteHttp.get(`${RECURSO}/findall`)
}

export function buscarImovel(id) {
  return clienteHttp.get(`${RECURSO}/${id}`)
}

export function listarImoveisPorContribuinte(idContribuinte) {
  return clienteHttp.get(`${RECURSO}/contribuinte/${idContribuinte}`)
}

export function criarImovel(dados) {
  return clienteHttp.post(`${RECURSO}/save`, dados)
}

export function atualizarImovel(dados) {
  return clienteHttp.put(`${RECURSO}/update`, dados)
}

export function excluirImovel(id) {
  return clienteHttp.delete(`${RECURSO}/delete/${id}`)
}
