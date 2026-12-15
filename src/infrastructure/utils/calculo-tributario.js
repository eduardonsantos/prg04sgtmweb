const VALOR_M2_TERRENO = 500
const VALOR_M2_CONSTRUCAO = 800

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
