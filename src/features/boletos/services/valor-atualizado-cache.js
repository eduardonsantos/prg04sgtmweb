import { obterValorAtualizado } from './boleto-service.js'

/**
 * Cache em memória do valor atualizado por boleto.
 * Evita repetir a chamada de multa/juros quando o operador abre DAM,
 * pagamento e extrato do mesmo boleto na mesma sessão.
 */
const cache = new Map()

export function obterValorAtualizadoEmCache(id) {
  const chave = String(id)

  if (!cache.has(chave)) {
    const promessa = obterValorAtualizado(id).catch((erro) => {
      cache.delete(chave)
      throw erro
    })
    cache.set(chave, promessa)
  }

  return cache.get(chave)
}

export function limparValorAtualizadoEmCache(id) {
  cache.delete(String(id))
}
