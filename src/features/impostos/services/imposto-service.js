import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'
import { extrairLista, parametrosListagem } from '../../../infrastructure/api/resposta-api.js'
import { comFallbackDemonstracao } from '../../../infrastructure/demonstracao/apoio-demonstracao.js'
import { bancoDemonstracao } from '../../../infrastructure/demonstracao/banco-demonstracao.js'

const RECURSO = '/impostos'

export function listarImpostos() {
  return comFallbackDemonstracao(
    async () =>
      extrairLista(
        await clienteHttp.get(`${RECURSO}/findall${parametrosListagem('descricao,asc')}`),
      ),
    () => bancoDemonstracao.impostos.listar(),
  )
}

export function criarImposto(dados) {
  return comFallbackDemonstracao(
    () => clienteHttp.post(`${RECURSO}/save`, dados),
    () => bancoDemonstracao.impostos.criar(dados),
  )
}

export function atualizarImposto(dados) {
  return comFallbackDemonstracao(
    () => clienteHttp.put(`${RECURSO}/update`, dados),
    () => bancoDemonstracao.impostos.atualizar(dados),
  )
}

export function excluirImposto(id) {
  return comFallbackDemonstracao(
    () => clienteHttp.delete(`${RECURSO}/delete/${id}`),
    () => bancoDemonstracao.impostos.excluir(id),
  )
}
