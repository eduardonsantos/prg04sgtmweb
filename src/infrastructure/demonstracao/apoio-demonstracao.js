import { lerSessaoLocal } from '../auth/sessao-local.js'

export function estaEmModoDemonstracao() {
  return lerSessaoLocal()?.demonstracao === true
}

/**
 * Executa a operação real na API. A implementação mockada só é usada quando
 * a sessão local está explicitamente em modo demonstração (demonstracao: true).
 * Em sessões reais, falhas de rede são propagadas para a interface.
 */
export async function comFallbackDemonstracao(operacaoApi, operacaoDemonstracao) {
  if (estaEmModoDemonstracao()) {
    return operacaoDemonstracao()
  }

  try {
    return await operacaoApi()
  } catch (erro) {
    if (erro?.semConexao) {
      const erroConexao = new Error('Não foi possível conectar à API.')
      erroConexao.semConexao = true
      throw erroConexao
    }
    throw erro
  }
}
