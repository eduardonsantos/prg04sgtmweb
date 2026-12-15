import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'
import { extrairLista, parametrosListagem } from '../../../infrastructure/api/resposta-api.js'

const RECURSO = '/imoveis'

export async function listarImoveis() {
  return extrairLista(
    await clienteHttp.get(`${RECURSO}/findall${parametrosListagem('inscricaoImobiliaria,asc')}`),
  )
}

export async function listarImoveisPorContribuinte(idContribuinte) {
  return extrairLista(await clienteHttp.get(`${RECURSO}/contribuinte/${idContribuinte}`))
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
