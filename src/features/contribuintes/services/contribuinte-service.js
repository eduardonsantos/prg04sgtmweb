import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'
import { extrairLista, parametrosListagem } from '../../../infrastructure/api/resposta-api.js'
import { comFallbackDemonstracao } from '../../../infrastructure/demonstracao/apoio-demonstracao.js'
import { bancoDemonstracao } from '../../../infrastructure/demonstracao/banco-demonstracao.js'

const RECURSO = '/contribuintes'

export function listarContribuintes() {
  return comFallbackDemonstracao(
    async () =>
      extrairLista(await clienteHttp.get(`${RECURSO}/findall${parametrosListagem('nome,asc')}`)),
    () => bancoDemonstracao.contribuintes.listar(),
  )
}

export function criarContribuinte(dados) {
  return comFallbackDemonstracao(
    () => clienteHttp.post(`${RECURSO}/save`, dados),
    () => bancoDemonstracao.contribuintes.criar(dados),
  )
}

export function atualizarContribuinte(dados) {
  return comFallbackDemonstracao(
    () => clienteHttp.put(`${RECURSO}/update`, dados),
    () => bancoDemonstracao.contribuintes.atualizar(dados),
  )
}

export function excluirContribuinte(id) {
  return comFallbackDemonstracao(
    () => clienteHttp.delete(`${RECURSO}/delete/${id}`),
    () => bancoDemonstracao.contribuintes.excluir(id),
  )
}
