/**
 * Converte Date, "AAAA-MM-DD" ou data/hora ISO em uma Date local à meia-noite.
 * Datas só com dia ("AAAA-MM-DD") são lidas como locais, sem deslocar pelo fuso.
 * Retorna null para valores vazios ou inválidos.
 */
export function paraDataLocal(valor) {
  if (valor instanceof Date) {
    if (Number.isNaN(valor.getTime())) return null
    return new Date(valor.getFullYear(), valor.getMonth(), valor.getDate())
  }

  if (typeof valor !== 'string' && typeof valor !== 'number') return null

  const texto = String(valor).trim()
  if (!texto) return null

  const somenteData = texto.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (somenteData) {
    const data = new Date(
      Number(somenteData[1]),
      Number(somenteData[2]) - 1,
      Number(somenteData[3]),
    )
    return Number.isNaN(data.getTime()) ? null : data
  }

  const data = new Date(valor)
  if (Number.isNaN(data.getTime())) return null
  return new Date(data.getFullYear(), data.getMonth(), data.getDate())
}

export function dataParaIso(data = new Date()) {
  const referencia = paraDataLocal(data)
  if (!referencia) return ''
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
  const vencimento = paraDataLocal(dataVencimento)
  const hoje = paraDataLocal(referencia)
  if (!vencimento || !hoje) return 0

  const diferenca = Math.floor((hoje.getTime() - vencimento.getTime()) / 86400000)
  return diferenca > 0 ? diferenca : 0
}
