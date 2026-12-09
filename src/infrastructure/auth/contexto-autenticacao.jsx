import { useCallback, useMemo, useState } from 'react'
import { ContextoAutenticacao } from './contexto.js'

const CHAVE_SESSAO = 'sgtm_sessao'

function lerSessaoInicial() {
  try {
    const sessao = JSON.parse(localStorage.getItem(CHAVE_SESSAO) || 'null')
    if (!sessao || typeof sessao !== 'object') return null
    if (!sessao.token || !sessao.nivelAcesso) return null
    return sessao
  } catch {
    return null
  }
}

export function ProvedorAutenticacao({ children }) {
  const [sessao, setSessao] = useState(lerSessaoInicial)

  const entrar = useCallback((dados) => {
    const novaSessao = {
      token: dados.token,
      nome: dados.nome,
      nivelAcesso: dados.nivelAcesso,
      demonstracao: Boolean(dados.demonstracao),
    }
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify(novaSessao))
    setSessao(novaSessao)
    return novaSessao
  }, [])

  const entrarEmDemonstracao = useCallback(() => {
    return entrar({
      token: 'demonstracao-local',
      nome: 'Visitante de Demonstração',
      nivelAcesso: 'ADMIN',
      demonstracao: true,
    })
  }, [entrar])

  const sair = useCallback(() => {
    localStorage.removeItem(CHAVE_SESSAO)
    setSessao(null)
  }, [])

  const valor = useMemo(
    () => ({
      sessao,
      autenticado: Boolean(sessao),
      demonstracao: Boolean(sessao?.demonstracao),
      entrar,
      entrarEmDemonstracao,
      sair,
    }),
    [sessao, entrar, entrarEmDemonstracao, sair],
  )

  return <ContextoAutenticacao.Provider value={valor}>{children}</ContextoAutenticacao.Provider>
}
