const CHAVE_SESSAO = 'sgtm_sessao'

export function lerSessaoLocal() {
  try {
    const sessao = JSON.parse(localStorage.getItem(CHAVE_SESSAO) || 'null')
    if (!sessao || typeof sessao !== 'object') return null
    return sessao
  } catch {
    return null
  }
}

export function salvarSessaoLocal(sessao) {
  localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao))
}

export function removerSessaoLocal() {
  localStorage.removeItem(CHAVE_SESSAO)
}

export { CHAVE_SESSAO }
