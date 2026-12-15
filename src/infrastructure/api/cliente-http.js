import { lerSessaoLocal, removerSessaoLocal } from '../auth/sessao-local.js'
import { tokenExpirado } from '../auth/token-jwt.js'

/**
 * Cliente HTTP único do SGTM.
 * Centraliza a URL da API, o token JWT e o tratamento de erros/401.
 */
const urlConfigurada = import.meta.env.VITE_API_URL?.trim() || ''

if (import.meta.env.PROD && !urlConfigurada) {
  console.error(
    '[SGTM] Variável de ambiente VITE_API_URL não configurada no build de produção. Configure-a antes de publicar o front-end.',
  )
}

const URL_API = urlConfigurada || (import.meta.env.PROD ? '' : 'http://localhost:8080')

const ROTA_LOGIN = '/usuarios/login'

const ROTULOS_CAMPOS = {
  nome: 'Nome',
  login: 'Login',
  senha: 'Senha',
  nivelAcesso: 'Nível de acesso',
  cpfCnpj: 'CPF/CNPJ',
  telefone: 'Telefone',
  email: 'E-mail',
  inscricaoImobiliaria: 'Inscrição imobiliária',
  areaTerreno: 'Área do terreno',
  areaConstruida: 'Área construída',
  valorVenal: 'Valor venal',
  contribuinteId: 'Contribuinte',
  'endereco.logradouro': 'Logradouro',
  'endereco.numero': 'Número',
  'endereco.complemento': 'Complemento',
  'endereco.bairro': 'Bairro',
  'endereco.cidade': 'Cidade',
  'endereco.estado': 'UF',
  'endereco.cep': 'CEP',
}

function obterToken() {
  return lerSessaoLocal()?.token || null
}

function redirecionarParaLogin() {
  removerSessaoLocal()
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

function formatarCamposInvalidos(camposInvalidos) {
  if (!camposInvalidos || typeof camposInvalidos !== 'object') return ''

  return Object.entries(camposInvalidos)
    .map(([campo, mensagem]) => {
      const rotulo = ROTULOS_CAMPOS[campo] || campo
      return `• ${rotulo}: ${mensagem}`
    })
    .join('\n')
}

async function requisitar(caminho, opcoes = {}) {
  if (!URL_API) {
    console.error(
      '[SGTM] VITE_API_URL não configurada no build de produção. Defina a URL da API nas variáveis de ambiente.',
    )
    throw new Error('Não foi possível conectar ao sistema. Tente novamente em instantes.')
  }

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
    if (tokenExpirado(token)) {
      redirecionarParaLogin()
      const erro = new Error('Sessão expirada. Faça login novamente.')
      erro.status = 401
      throw erro
    }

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
    const erro = new Error('Não foi possível conectar ao sistema. Tente novamente em instantes.')
    erro.semConexao = true
    throw erro
  }

  if (resposta.status === 401 && !caminho.startsWith(ROTA_LOGIN)) {
    redirecionarParaLogin()
    const erro = new Error('Sessão expirada. Faça login novamente.')
    erro.status = 401
    throw erro
  }

  const dados = converterResposta(await resposta.text())

  if (!resposta.ok) {
    const mensagemPrincipal = dados?.message || 'Erro na requisição'
    const detalhes = formatarCamposInvalidos(dados?.camposInvalidos)
    const erro = new Error(detalhes ? `${mensagemPrincipal}\n${detalhes}` : mensagemPrincipal)
    erro.status = resposta.status
    erro.camposInvalidos = dados?.camposInvalidos || null
    throw erro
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

export const urlApi = URL_API || 'Não configurado'
