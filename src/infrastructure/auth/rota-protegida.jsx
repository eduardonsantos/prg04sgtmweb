import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAutenticacao } from './use-autenticacao.js'
import { AcessoNegado } from '../components/acesso-negado.jsx'

/**
 * Protege rotas autenticadas.
 * Sem `perfis`, exige apenas uma sessão válida.
 * Com `perfis`, também bloqueia por nível de acesso (ADMIN, FISCAL, ATENDENTE).
 */
export function RotaProtegida({ perfis }) {
  const { sessao } = useAutenticacao()
  const localizacao = useLocation()

  if (!sessao) {
    return <Navigate to="/login" replace state={{ de: localizacao }} />
  }

  if (perfis?.length && !perfis.includes(sessao.nivelAcesso)) {
    return <AcessoNegado perfis={perfis} />
  }

  return <Outlet />
}
