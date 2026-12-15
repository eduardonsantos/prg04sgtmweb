import { Link } from 'react-router-dom'
import { Icone } from './icone.jsx'
import { ROTULOS_PERFIL } from '../auth/perfis.js'

export function AcessoNegado({ perfis = [] }) {
  return (
    <section className="acesso-negado">
      <span className="acesso-negado__icone">
        <Icone nome="bloqueado" tamanho={30} />
      </span>
      <h1>Acesso restrito</h1>
      <p>
        Seu perfil não tem permissão para acessar esta área.
        {perfis.length > 0 && (
          <>
            {' '}
            Perfis autorizados: <strong>{perfis.map((perfil) => ROTULOS_PERFIL[perfil] || perfil).join(', ')}</strong>.
          </>
        )}
      </p>
      <Link to="/" className="botao botao--primario">
        Voltar ao painel geral
      </Link>
    </section>
  )
}
