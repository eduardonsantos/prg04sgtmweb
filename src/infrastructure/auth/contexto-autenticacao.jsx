import { useCallback, useEffect, useMemo, useState } from 'react'
import { ContextoAutenticacao } from './contexto.js'
import { lerSessaoLocal, removerSessaoLocal, salvarSessaoLocal } from './sessao-local.js'
import { tokenExpirado } from './token-jwt.js'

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

  // Encerra a sessão assim que o `exp` do JWT passar, mesmo sem novas chamadas.
  useEffect(() => {
    if (!sessao?.token) return undefined

    function verificarExpiracao() {
      if (tokenExpirado(sessao.token)) sair()
    }

    verificarExpiracao()
    const intervalo = window.setInterval(verificarExpiracao, 30_000)
    window.addEventListener('focus', verificarExpiracao)
    window.addEventListener('storage', verificarExpiracao)
    document.addEventListener('visibilitychange', verificarExpiracao)

    return () => {
      window.clearInterval(intervalo)
      window.removeEventListener('focus', verificarExpiracao)
      window.removeEventListener('storage', verificarExpiracao)
      document.removeEventListener('visibilitychange', verificarExpiracao)
    }
  }, [sessao, sair])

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
