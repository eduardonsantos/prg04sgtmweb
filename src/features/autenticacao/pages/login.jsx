import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAutenticacao } from '../../../infrastructure/auth/use-autenticacao.js'
import { Brasao } from '../../../infrastructure/components/brasao.jsx'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { Modal } from '../../../infrastructure/components/modal.jsx'
import { autenticar } from '../services/autenticacao-servico.js'
import '../styles/login.css'

export function Login() {
  const { sessao, entrar } = useAutenticacao()
  const localizacao = useLocation()
  const [login, setLogin] = useState('')
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [avisoSenhaAberto, setAvisoSenhaAberto] = useState(false)

  if (sessao) {
    return <Navigate to={localizacao.state?.de?.pathname || '/'} replace />
  }

  async function aoEnviar(evento) {
    evento.preventDefault()
    setErro('')

    if (!login.trim() || !senha) {
      setErro('Informe o login e a senha para continuar.')
      return
    }

    setEnviando(true)
    try {
      const resposta = await autenticar({ login: login.trim(), senha })
      entrar({
        token: resposta.token,
        nome: resposta.nome,
        nivelAcesso: resposta.nivelAcesso,
        usuarioId: resposta.usuarioId ?? resposta.id ?? resposta.usuario?.id,
      })
    } catch (error) {
      setErro(error.message || 'Não foi possível entrar. Tente novamente.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="login">
      <section className="login__apresentacao">
        <div className="login__marca">
          <Brasao tamanho={52} />
          <div>
            <strong>SGTM</strong>
            <span>Sistema de Gestão de Tributos Municipais</span>
          </div>
        </div>

        <div className="login__titulo">
          <p className="login__sobretitulo">Prefeitura Municipal de Central · Bahia</p>
          <h1>
            Tributação municipal com <span>gestão simples</span> e transparente.
          </h1>
          <p>
            Administre IPTU, contribuintes, imóveis, lançamentos, boletos e pagamentos em um único
            ambiente.
          </p>
          <ul className="login__destaques">
            <li>
              <Icone nome="escudo" tamanho={15} /> Acesso por perfil
            </li>
            <li>
              <Icone nome="documento" tamanho={15} /> Boletos digitais
            </li>
            <li>
              <Icone nome="cidade" tamanho={15} /> Central-BA
            </li>
          </ul>
        </div>

        <p className="login__rodape">SGTM · Secretaria Municipal de Finanças · Central-BA</p>
      </section>

      <section className="login__painel">
        <div className="login__cartao">
          <header className="login__cabecalho">
            <span className="login__selo">
              <Icone nome="escudo" tamanho={14} /> Ambiente institucional
            </span>
            <h2>Acessar o sistema</h2>
            <p>Entre com suas credenciais municipais para continuar.</p>
          </header>

          {erro && (
            <div className="alerta alerta--erro login__erro" role="alert">
              <Icone nome="alerta" tamanho={18} />
              <span>{erro}</span>
            </div>
          )}

          <form className="login__formulario" onSubmit={aoEnviar}>
            <label className="grupo-campo">
              <span className="rotulo">Login</span>
              <input
                className="campo"
                type="text"
                value={login}
                onChange={(evento) => setLogin(evento.target.value)}
                placeholder="ex.: admin"
                autoComplete="username"
                autoFocus
              />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Senha</span>
              <span className="login__campo-senha">
                <input
                  className="campo"
                  type={mostrarSenha ? 'text' : 'password'}
                  value={senha}
                  onChange={(evento) => setSenha(evento.target.value)}
                  placeholder="Digite sua senha"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="login__mostrar-senha"
                  onClick={() => setMostrarSenha((visivel) => !visivel)}
                  aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  <Icone nome={mostrarSenha ? 'olho-fechado' : 'olho'} tamanho={18} />
                </button>
              </span>
            </label>

            <button type="submit" className="botao botao--primario botao--bloco" disabled={enviando}>
              {enviando ? (
                'Entrando...'
              ) : (
                <>
                  Entrar <Icone nome="seta" tamanho={17} />
                </>
              )}
            </button>

            <button
              type="button"
              className="botao botao--fantasma login__esqueci"
              onClick={() => setAvisoSenhaAberto(true)}
            >
              <Icone nome="bloqueado" tamanho={14} />
              Esqueci minha senha
            </button>
          </form>

          <p className="login__nota">
            <Icone nome="bloqueado" tamanho={14} /> Acesso restrito à equipe autorizada.
          </p>
        </div>
      </section>

      {avisoSenhaAberto && (
        <Modal
          titulo="Recuperação de senha"
          sobretitulo="Aviso institucional"
          largura="compacta"
          aoFechar={() => setAvisoSenhaAberto(false)}
        >
          <div className="alerta alerta--info">
            <Icone nome="escudo" tamanho={18} />
            <span>
              Por segurança cadastral, a redefinição de credenciais esquecidas é realizada
              exclusivamente pelo Administrador do Setor (ADMIN).
            </span>
          </div>

          <p className="modal__nota">
            Após o acesso, cada servidor pode alterar a própria senha a qualquer momento no menu
            superior, no botão <strong>Alterar senha</strong>.
          </p>

          <div className="formulario__acoes">
            <button
              type="button"
              className="botao botao--primario"
              onClick={() => setAvisoSenhaAberto(false)}
            >
              Entendi
            </button>
          </div>
        </Modal>
      )}
    </main>
  )
}
