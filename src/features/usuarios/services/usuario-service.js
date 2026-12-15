import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'
import { extrairLista, parametrosListagem } from '../../../infrastructure/api/resposta-api.js'

const RECURSO = '/usuarios'

export async function listarUsuarios() {
  return extrairLista(await clienteHttp.get(`${RECURSO}/findall${parametrosListagem('nome,asc')}`))
}

export function criarUsuario(dados) {
  return clienteHttp.post(`${RECURSO}/save`, dados)
}

export function atualizarUsuario(dados) {
  const { senha, ...resto } = dados || {}
  const corpo = { ...resto }

  // A senha só é enviada quando realmente informada (redefinição pelo ADMIN).
  if (typeof senha === 'string' && senha.trim()) {
    corpo.senha = senha
  }

  return clienteHttp.put(`${RECURSO}/update`, corpo)
}

export function alterarMinhaSenha({ senhaAtual, novaSenha }) {
  return clienteHttp.patch(`${RECURSO}/minha-senha`, { senhaAtual, novaSenha })
}

export function excluirUsuario(id) {
  return clienteHttp.delete(`${RECURSO}/delete/${id}`)
}
