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
