import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAutenticacao } from './use-autenticacao.js'
import { tokenExpirado } from './token-jwt.js'
import { AcessoNegado } from '../components/acesso-negado.jsx'

/**
 * Protege rotas autenticadas.
 * Sem `perfis`, exige apenas uma sessão válida.
 * Com `perfis`, também bloqueia por nível de acesso (ADMIN, FISCAL, ATENDENTE).
 */
export function RotaProtegida({ perfis }) {
  const { sessao, sair } = useAutenticacao()
  const localizacao = useLocation()
  const expirada = Boolean(sessao?.token) && tokenExpirado(sessao.token)

  useEffect(() => {
    if (expirada) sair()
  }, [expirada, sair])

  if (!sessao || expirada) {
    return <Navigate to="/login" replace state={{ de: localizacao }} />
  }

  if (perfis?.length && !perfis.includes(sessao.nivelAcesso)) {
    return <AcessoNegado perfis={perfis} />
  }

  return <Outlet />
}
