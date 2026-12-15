// Geração local dos dados impressos no DAM: PIX Copia e Cola (EMVCo) e
// código de barras ITF (Interleaved 2 of 5) em SVG.

const CHAVE_PIX_PADRAO = 'tributos@central.ba.gov.br'
const RECEBEDOR_PIX = 'PREF MUNICIPAL DE CENTRAL'
const CIDADE_PIX = 'CENTRAL'

function campoEmv(id, valor) {
  const texto = String(valor ?? '')
  return `${id}${String(texto.length).padStart(2, '0')}${texto}`
}

function calcularCrc16(payload) {
  let crc = 0xffff

  for (let i = 0; i < payload.length; i += 1) {
    crc ^= payload.charCodeAt(i) << 8
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1
      crc &= 0xffff
    }
  }

  return crc.toString(16).toUpperCase().padStart(4, '0')
}

/**
 * Monta o BR Code EMVCo estático do PIX com o valor total atualizado.
 * A chave pode ser configurada em VITE_PIX_CHAVE.
 */
export function gerarPixCopiaECola({ boletoId, valor, chave } = {}) {
  const chavePix = chave || import.meta.env.VITE_PIX_CHAVE || CHAVE_PIX_PADRAO
  const identificador =
    `DAM${String(boletoId ?? '').replace(/[^A-Za-z0-9]/g, '')}`.slice(0, 25) || 'DAM'
  const valorNumerico = Number(valor)

  const contaComerciante =
    campoEmv('00', 'br.gov.bcb.pix') + campoEmv('01', chavePix)

  const payloadSemCrc = [
    campoEmv('00', '01'),
    campoEmv('26', contaComerciante),
    campoEmv('52', '0000'),
    campoEmv('53', '986'),
    Number.isFinite(valorNumerico) && valorNumerico > 0
      ? campoEmv('54', valorNumerico.toFixed(2))
      : '',
    campoEmv('58', 'BR'),
    campoEmv('59', RECEBEDOR_PIX.slice(0, 25)),
    campoEmv('60', CIDADE_PIX),
    campoEmv('62', campoEmv('05', identificador)),
  ].join('')

  const payloadComCrc = `${payloadSemCrc}6304`
  return `${payloadComCrc}${calcularCrc16(payloadComCrc)}`
}

// Padrões ITF: 1 = módulo estreito, 2 = módulo largo.
const PADROES_ITF = {
  0: [1, 1, 2, 2, 1],
  1: [2, 1, 1, 1, 2],
  2: [1, 2, 1, 1, 2],
  3: [2, 2, 1, 1, 1],
  4: [1, 1, 2, 1, 2],
  5: [2, 1, 2, 1, 1],
  6: [1, 2, 2, 1, 1],
  7: [1, 1, 1, 2, 2],
  8: [2, 1, 1, 2, 1],
  9: [1, 2, 1, 2, 1],
}

function gerarModulosITF(valor) {
  const digitos = String(valor || '').replace(/\D/g, '')
  if (digitos.length < 2 || digitos.length % 2 !== 0) return null

  const modulos = []
  const adicionar = (largura, barra) => {
    for (let i = 0; i < largura; i += 1) modulos.push(barra)
  }

  adicionar(1, true)
  adicionar(1, false)
  adicionar(1, true)
  adicionar(1, false)

  for (let i = 0; i < digitos.length; i += 2) {
    const barras = PADROES_ITF[digitos[i]]
    const espacos = PADROES_ITF[digitos[i + 1]]
    if (!barras || !espacos) return null
    for (let j = 0; j < 5; j += 1) {
      adicionar(barras[j], true)
      adicionar(espacos[j], false)
    }
  }

  adicionar(2, true)
  adicionar(1, false)
  adicionar(1, true)

  return modulos
}

/** Devolve o SVG do código de barras ou string vazia quando não há 44 dígitos válidos. */
export function gerarSvgCodigoBarras(linhaDigitavel, { altura = 64, unidade = 2 } = {}) {
  const modulos = gerarModulosITF(linhaDigitavel)
  if (!modulos) return ''

  const largura = modulos.length * unidade
  let x = 0
  const barras = []

  modulos.forEach((barra) => {
    if (barra) {
      barras.push(
        `<rect x="${x}" y="0" width="${unidade}" height="${altura}" fill="#000000" />`,
      )
    }
    x += unidade
  })

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}" role="img" aria-label="Código de barras do DAM">${barras.join('')}</svg>`
}

export function formatarLinhaDigitavel(valor) {
  const digitos = String(valor || '').replace(/\D/g, '')
  if (digitos.length !== 44) return String(valor || '')
  return `${digitos.slice(0, 11)} ${digitos.slice(11, 22)} ${digitos.slice(22, 33)} ${digitos.slice(33, 44)}`
}
