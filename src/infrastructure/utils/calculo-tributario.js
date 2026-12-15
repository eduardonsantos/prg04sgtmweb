import { diferencaEmDias } from './datas.js'

export const VALOR_M2_TERRENO = 500
export const VALOR_M2_CONSTRUCAO = 800
export const MULTA_PERCENTUAL = 2
export const JUROS_MENSAL_PERCENTUAL = 1

export function arredondar(valor, casas = 2) {
  const fator = 10 ** casas
  const numero = Number(valor) * fator
  const piso = Math.floor(numero)
  const resto = numero - piso

  if (Math.abs(resto - 0.5) < 1e-9) {
    return (piso % 2 === 0 ? piso : piso + 1) / fator
  }

  return Math.round(numero) / fator
}

export function calcularValorVenalPorAreas(areaTerreno, areaConstruida) {
  const terreno = Number(areaTerreno) || 0
  const construcao = Number(areaConstruida) || 0
  return arredondar(terreno * VALOR_M2_TERRENO + construcao * VALOR_M2_CONSTRUCAO)
}

export function calcularValorImposto(imovel, imposto) {
  if (!imovel || !imposto) return 0

  const valorVenal =
    Number(imovel.valorVenal) > 0
      ? Number(imovel.valorVenal)
      : calcularValorVenalPorAreas(imovel.areaTerreno, imovel.areaConstruida)

  const aliquota =
    Number(imovel.areaConstruida) > 0
      ? Number(imposto.aliquotaConstrucao)
      : Number(imposto.aliquotaTerreno)

  return arredondar((valorVenal * (Number(aliquota) || 0)) / 100)
}

export function dividirParcelas(valorTotal, quantidadeParcelas) {
  const quantidade = Math.min(12, Math.max(1, Number(quantidadeParcelas) || 1))
  const totalCentavos = Math.round(Number(valorTotal) * 100)
  const base = Math.floor(totalCentavos / quantidade)
  const resto = totalCentavos - base * quantidade

  return Array.from({ length: quantidade }, (_, indice) =>
    (base + (indice === 0 ? resto : 0)) / 100,
  )
}

/**
 * Mesma regra do BoletoValorService do back-end: multa única de 2% e juros
 * simples de 1% ao mês pro rata dia (mês de 30 dias), com arredondamento
 * HALF_EVEN para duas casas.
 */
export function calcularValorAtualizadoBoleto(boleto, dataReferencia = new Date()) {
  const valorOriginal = arredondar(Number(boleto?.valorBoleto) || 0)
  const diasAtraso = Math.max(0, diferencaEmDias(boleto?.dataVencimento, dataReferencia))

  let multa = 0
  let juros = 0

  if (diasAtraso > 0) {
    multa = arredondar((valorOriginal * MULTA_PERCENTUAL) / 100)
    const jurosPorDia = (valorOriginal * JUROS_MENSAL_PERCENTUAL) / 100 / 30
    juros = arredondar(jurosPorDia * diasAtraso)
  }

  const valorTotal = arredondar(valorOriginal + multa + juros)

  return {
    boletoId: boleto?.id,
    valorOriginal,
    multa,
    juros,
    valorTotal,
    diasAtraso,
    dataVencimento: boleto?.dataVencimento,
    status: boleto?.status,
  }
}
