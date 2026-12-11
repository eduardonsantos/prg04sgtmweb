import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'
import { extrairLista } from '../../../infrastructure/api/resposta-api.js'
import { comFallbackDemonstracao } from '../../../infrastructure/demonstracao/apoio-demonstracao.js'
import { bancoDemonstracao } from '../../../infrastructure/demonstracao/banco-demonstracao.js'

const RECURSO = '/imoveis'

export function listarImoveis() {
  return comFallbackDemonstracao(
    async () => extrairLista(await clienteHttp.get(`${RECURSO}/findall`)),
    () => bancoDemonstracao.imoveis.listar(),
  )
}

export function listarImoveisPorContribuinte(idContribuinte) {
  return comFallbackDemonstracao(
    async () => extrairLista(await clienteHttp.get(`${RECURSO}/contribuinte/${idContribuinte}`)),
    () =>
      bancoDemonstracao.imoveis
        .listar()
        .filter((imovel) => String(imovel.contribuinteId) === String(idContribuinte)),
  )
}

export function criarImovel(dados) {
  return comFallbackDemonstracao(
    () => clienteHttp.post(`${RECURSO}/save`, dados),
    () => {
      const contribuinte = bancoDemonstracao.contribuintes.buscar(dados.contribuinteId)
      return bancoDemonstracao.imoveis.criar({
        ...dados,
        contribuinteNome: contribuinte?.nome || 'Contribuinte não identificado',
      })
    },
  )
}

export function atualizarImovel(dados) {
  return comFallbackDemonstracao(
    () => clienteHttp.put(`${RECURSO}/update`, dados),
    () => {
      const contribuinte = bancoDemonstracao.contribuintes.buscar(dados.contribuinteId)
      return bancoDemonstracao.imoveis.atualizar({
        ...dados,
        contribuinteNome: contribuinte?.nome || 'Contribuinte não identificado',
      })
    },
  )
}

export function excluirImovel(id) {
  return comFallbackDemonstracao(
    () => clienteHttp.delete(`${RECURSO}/delete/${id}`),
    () => bancoDemonstracao.imoveis.excluir(id),
  )
}
