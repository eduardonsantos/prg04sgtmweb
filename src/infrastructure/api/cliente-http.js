/**
 * Cliente HTTP único do SGTM.
 * Centraliza a URL da API, o token JWT e o tratamento de erros/401.
 */
const URL_API = import.meta.env.VITE_API_URL || 'http://localhost:8080'
const CHAVE_SESSAO = 'sgtm_sessao'

function obterToken() {
  try {
    const sessao = JSON.parse(localStorage.getItem(CHAVE_SESSAO) || 'null')
    return sessao?.token || null
  } catch {
    return null
  }
}

function redirecionarParaLogin() {
  localStorage.removeItem(CHAVE_SESSAO)
  if (window.location.pathname !== '/login') {
    window.location.assign('/login')
  }
}

function converterResposta(texto) {
  if (!texto) return null
  try {
    return JSON.parse(texto)
  } catch {
    return texto
  }
}

async function requisitar(caminho, opcoes = {}) {
  const { corpo, headers, ...resto } = opcoes
  const cabecalhos = {
    Accept: 'application/json',
    ...headers,
  }

  if (corpo !== undefined && corpo !== null) {
    cabecalhos['Content-Type'] = 'application/json'
  }

  const token = obterToken()
  if (token) {
    cabecalhos.Authorization = `Bearer ${token}`
  }

  let resposta
  try {
    resposta = await fetch(`${URL_API}${caminho}`, {
      ...resto,
      headers: cabecalhos,
      body: corpo !== undefined && corpo !== null ? JSON.stringify(corpo) : undefined,
    })
  } catch {
    throw new Error('Não foi possível conectar à API do SGTM. Verifique sua conexão.')
  }

  if (resposta.status === 401) {
    redirecionarParaLogin()
    throw new Error('Sessão expirada. Faça login novamente.')
  }

  const dados = converterResposta(await resposta.text())

  if (!resposta.ok) {
    throw new Error(dados?.mensagem || 'Erro na requisição')
  }

  return dados
}

export const clienteHttp = {
  get: (caminho, opcoes) => requisitar(caminho, { ...opcoes, method: 'GET' }),
  post: (caminho, corpo, opcoes) => requisitar(caminho, { ...opcoes, method: 'POST', corpo }),
  put: (caminho, corpo, opcoes) => requisitar(caminho, { ...opcoes, method: 'PUT', corpo }),
  patch: (caminho, corpo, opcoes) => requisitar(caminho, { ...opcoes, method: 'PATCH', corpo }),
  delete: (caminho, opcoes) => requisitar(caminho, { ...opcoes, method: 'DELETE' }),
}

export const urlApi = URL_API
