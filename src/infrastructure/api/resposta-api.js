const TOTAL_REGISTROS = Symbol.for('sgtm.totalElements')

/**
 * Preserva o totalElements da resposta paginada da API na própria lista,
 * como propriedade não enumerável (não aparece em map/spread/json).
 */
export function extrairLista(dados) {
  if (Array.isArray(dados)) return dados
  if (dados && Array.isArray(dados.content)) {
    const lista = dados.content
    const total = Number(dados.totalElements)
    if (Number.isFinite(total)) {
      Object.defineProperty(lista, TOTAL_REGISTROS, {
        value: total,
        configurable: true,
      })
    }
    return lista
  }
  return []
}

export function obterTotalRegistros(lista) {
  if (!Array.isArray(lista)) return 0
  const total = lista[TOTAL_REGISTROS]
  return Number.isFinite(total) ? total : lista.length
}

/** Texto de aviso quando a API tem mais registros do que os retornados. */
export function descreverTotalRegistros(lista) {
  if (!Array.isArray(lista)) return ''
  const exibidos = lista.length
  const total = obterTotalRegistros(lista)
  return total > exibidos ? `Exibindo ${exibidos} de ${total} registros` : ''
}

/** Parâmetros padrão das listagens: página ampla e ordenação estável. */
export function parametrosListagem(ordenacao) {
  const parametros = new URLSearchParams({ size: '200' })
  if (ordenacao) parametros.set('sort', ordenacao)
  return `?${parametros.toString()}`
}
