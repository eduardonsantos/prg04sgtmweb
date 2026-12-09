export function formatarMoeda(valor) {
  if (valor === null || valor === undefined || valor === '') return '—'
  const numero = typeof valor === 'number' ? valor : Number(valor)
  if (Number.isNaN(numero)) return String(valor)
  return numero.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export function formatarData(valor) {
  if (!valor) return '—'
  const texto = String(valor)
  const iso = texto.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`
  const data = new Date(valor)
  if (Number.isNaN(data.getTime())) return texto
  return data.toLocaleDateString('pt-BR')
}

export function formatarNumero(valor) {
  if (valor === null || valor === undefined || valor === '') return '—'
  const numero = typeof valor === 'number' ? valor : Number(valor)
  if (Number.isNaN(numero)) return String(valor)
  return numero.toLocaleString('pt-BR')
}
