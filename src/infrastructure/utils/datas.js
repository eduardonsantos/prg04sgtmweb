export function dataParaIso(data = new Date()) {
  const referencia = data instanceof Date ? data : new Date(data)
  const ano = referencia.getFullYear()
  const mes = String(referencia.getMonth() + 1).padStart(2, '0')
  const dia = String(referencia.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

export function hojeIso() {
  return dataParaIso(new Date())
}

/** Dias corridos de atraso a partir da data de vencimento (0 se ainda não venceu). */
export function diasDeAtraso(dataVencimento, referencia = new Date()) {
  if (!dataVencimento) return 0
  const texto = String(dataVencimento).slice(0, 10)
  const partes = texto.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!partes) return 0

  const vencimento = new Date(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3]))
  const hoje = new Date(referencia.getFullYear(), referencia.getMonth(), referencia.getDate())
  const diferenca = Math.floor((hoje.getTime() - vencimento.getTime()) / 86400000)
  return diferenca > 0 ? diferenca : 0
}
