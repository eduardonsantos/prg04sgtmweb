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

export function dataDeIso(valor) {
  if (!valor) return null
  const [ano, mes, dia] = String(valor).slice(0, 10).split('-').map(Number)
  if (!ano || !mes || !dia) return null
  return new Date(ano, mes - 1, dia)
}

export function somarMeses(dataIso, meses) {
  const data = dataDeIso(dataIso)
  if (!data) return dataIso
  const diaOriginal = data.getDate()
  data.setDate(1)
  data.setMonth(data.getMonth() + Number(meses))
  const ultimoDiaDoMes = new Date(data.getFullYear(), data.getMonth() + 1, 0).getDate()
  data.setDate(Math.min(diaOriginal, ultimoDiaDoMes))
  return dataParaIso(data)
}

export function diferencaEmDias(dataInicial, dataFinal = new Date()) {
  const inicio = dataInicial instanceof Date ? dataInicial : dataDeIso(dataInicial)
  const fim = dataFinal instanceof Date ? dataFinal : dataDeIso(dataFinal)
  if (!inicio || !fim) return 0
  const inicioDia = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate())
  const fimDia = new Date(fim.getFullYear(), fim.getMonth(), fim.getDate())
  const umDia = 24 * 60 * 60 * 1000
  return Math.floor((fimDia - inicioDia) / umDia)
}
