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
      usuarioId: dados.usuarioId ?? null,
    }
    salvarSessaoLocal(novaSessao)
    setSessao(novaSessao)
    return novaSessao
  }, [])

  const sair = useCallback(() => {
    removerSessaoLocal()
    setSessao(null)
  }, [])

  const valor = useMemo(
    () => ({
      sessao,
      autenticado: Boolean(sessao),
      entrar,
      sair,
    }),
    [sessao, entrar, sair],
  )

  return <ContextoAutenticacao.Provider value={valor}>{children}</ContextoAutenticacao.Provider>
}
