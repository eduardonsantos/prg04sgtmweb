import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'
import { comFallbackDemonstracao } from '../../../infrastructure/demonstracao/apoio-demonstracao.js'
import { bancoDemonstracao } from '../../../infrastructure/demonstracao/banco-demonstracao.js'

const RECURSO = '/usuarios'

export function listarUsuarios() {
  return comFallbackDemonstracao(
    () => clienteHttp.get(`${RECURSO}/findall`),
    () => bancoDemonstracao.usuarios.listar(),
  )
}

export function criarUsuario(dados) {
  return comFallbackDemonstracao(
    () => clienteHttp.post(`${RECURSO}/save`, dados),
    () => bancoDemonstracao.usuarios.criar(dados),
  )
}

export function atualizarUsuario(dados) {
  return comFallbackDemonstracao(
    () => clienteHttp.put(`${RECURSO}/update`, dados),
    () => bancoDemonstracao.usuarios.atualizar(dados),
  )
}

export function excluirUsuario(id) {
  return comFallbackDemonstracao(
    () => clienteHttp.delete(`${RECURSO}/delete/${id}`),
    () => bancoDemonstracao.usuarios.excluir(id),
  )
}
