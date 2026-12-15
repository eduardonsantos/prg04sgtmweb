// Leitura do payload do JWT no navegador (sem validar assinatura), usada apenas
// para checar o prazo `exp` antes de fazer novas chamadas à API.

function base64UrlParaTexto(valor) {
  if (typeof atob === 'undefined') return ''

  const base64 = String(valor).replace(/-/g, '+').replace(/_/g, '/')
  const comPadding = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')

  try {
    const binario = atob(comPadding)
    const bytes = Uint8Array.from(binario, (caractere) => caractere.charCodeAt(0))
    return new TextDecoder().decode(bytes)
  } catch {
    return ''
  }
}

export function decodificarPayloadJwt(token) {
  const partes = String(token || '').split('.')
  if (partes.length < 2) return null

  const texto = base64UrlParaTexto(partes[1])
  if (!texto) return null

  try {
    const payload = JSON.parse(texto)
    return payload && typeof payload === 'object' ? payload : null
  } catch {
    return null
  }
}

/**
 * `true` quando o token possui `exp` e o prazo já passou.
 * Tokens sem `exp` legível são tratados como válidos; a API ainda responde 401.
 */
export function tokenExpirado(token, margemSegundos = 0) {
  const exp = Number(decodificarPayloadJwt(token)?.exp)
  if (!Number.isFinite(exp)) return false
  return exp * 1000 <= Date.now() + margemSegundos * 1000
}
