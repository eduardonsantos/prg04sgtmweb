/**
 * Gera o código de barras simulado de 44 dígitos no mesmo layout do back-end:
 * órgão (3) + lançamento (12) + parcela (2) + ano (4) + imóvel (10) +
 * imposto (4) + sequência (8) + dígito verificador (1).
 */
function calcularDigitoVerificador(base) {
  let soma = 0
  let peso = 2

  for (let indice = base.length - 1; indice >= 0; indice -= 1) {
    soma += Number(base.charAt(indice)) * peso
    peso = peso === 9 ? 2 : peso + 1
  }

  const resto = soma % 11
  const digito = 11 - resto
  return String(digito >= 10 ? 0 : digito)
}

export function gerarCodigoBarras({
  lancamentoId = 0,
  parcela = 1,
  ano = new Date().getFullYear(),
  imovelId = 0,
  impostoId = 0,
  sequencia = 0,
}) {
  const base =
    String(1).padStart(3, '0') +
    String(lancamentoId).padStart(12, '0') +
    String(parcela).padStart(2, '0') +
    String(ano).padStart(4, '0') +
    String(imovelId).padStart(10, '0') +
    String(impostoId).padStart(4, '0') +
    String(sequencia).padStart(8, '0')

  return base + calcularDigitoVerificador(base)
}
