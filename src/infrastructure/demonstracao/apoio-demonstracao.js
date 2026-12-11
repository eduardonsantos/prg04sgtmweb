import { lerSessaoLocal } from '../auth/sessao-local.js'

export function estaEmModoDemonstracao() {
  return Boolean(lerSessaoLocal()?.demonstracao)
}

/**
 * Executa a operação real na API e, em modo demonstração ou sem conexão,
 * delega para a implementação mockada. Erros de negócio (400, 403, 404...)
 * continuam sendo propagados para a interface.
 */
export async function comFallbackDemonstracao(operacaoApi, operacaoDemonstracao) {
  if (estaEmModoDemonstracao()) {
    return operacaoDemonstracao()
  }

  try {
    return await operacaoApi()
  } catch (erro) {
    if (erro?.semConexao) {
      return operacaoDemonstracao()
    }
    throw erro
  }
}
