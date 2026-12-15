import { useCallback, useMemo, useState } from 'react'
import { ContextoAutenticacao } from './contexto.js'
import { lerSessaoLocal, removerSessaoLocal, salvarSessaoLocal } from './sessao-local.js'

function lerSessaoInicial() {
  const sessao = lerSessaoLocal()
  if (!sessao?.token || !sessao?.nivelAcesso) return null
  return sessao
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
    salvarSessaoLocal(novaSessao)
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
    removerSessaoLocal()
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
