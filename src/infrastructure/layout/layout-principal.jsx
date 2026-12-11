import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAutenticacao } from '../auth/use-autenticacao.js'
import { ROTULOS_PERFIL } from '../auth/perfis.js'
import { urlApi } from '../api/cliente-http.js'
import { Brasao } from '../components/brasao.jsx'
import { Icone } from '../components/icone.jsx'
import { Modal } from '../components/modal.jsx'
import './layout-principal.css'

const ITENS_NAVEGACAO = [
  { rota: '/', rotulo: 'Painel Geral', icone: 'painel', fim: true },
  { rota: '/contribuintes', rotulo: 'Contribuintes', icone: 'contribuintes' },
  { rota: '/imoveis', rotulo: 'Imóveis', icone: 'imoveis' },
  { rota: '/impostos', rotulo: 'Impostos', icone: 'impostos' },
  { rota: '/lancamentos', rotulo: 'Lançamentos', icone: 'lancamentos' },
  { rota: '/boletos', rotulo: 'Boletos / DAM', icone: 'boletos' },
  { rota: '/pagamentos', rotulo: 'Pagamentos', icone: 'pagamentos' },
  { rota: '/mapa-servicos', rotulo: 'Mapa de Serviços', icone: 'mapa' },
  { rota: '/usuarios', rotulo: 'Usuários', icone: 'usuarios', perfis: ['ADMIN'] },
]

const CONSULTA_MOBILE = '(max-width: 768px)'

function useEhMobile() {
  const [ehMobile, setEhMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(CONSULTA_MOBILE).matches,
  )

  useEffect(() => {
    const consulta = window.matchMedia(CONSULTA_MOBILE)

    function aoMudar(evento) {
      setEhMobile(evento.matches)
    }

    consulta.addEventListener('change', aoMudar)
    return () => consulta.removeEventListener('change', aoMudar)
  }, [])

  return ehMobile
}

function ModalInformacoesSistema({ sessao, aoFechar }) {
  return (
    <Modal titulo="Informações do sistema" sobretitulo="SGTM" aoFechar={aoFechar}>
      <div className="informacoes-sistema__identidade">
        <Brasao tamanho={56} />
        <div>
          <strong>SGTM</strong>
          <span>Sistema de Gerenciamento de Tributos Municipais</span>
          <span>Prefeitura Municipal de Central · Bahia</span>
        </div>
      </div>

      <dl className="lista-informacoes">
        <div>
          <dt>Município</dt>
          <dd>Central · Bahia</dd>
        </div>
        <div>
          <dt>Versão</dt>
          <dd>1.2.4</dd>
        </div>
        <div>
          <dt>Perfil da sessão</dt>
          <dd>{ROTULOS_PERFIL[sessao?.nivelAcesso] || sessao?.nivelAcesso || '—'}</dd>
        </div>
        <div>
          <dt>Modo</dt>
          <dd>{sessao?.demonstracao ? 'Demonstração local (offline)' : 'Conectado à API'}</dd>
        </div>
        <div>
          <dt>API</dt>
          <dd>
            <code>{urlApi}</code>
          </dd>
        </div>
      </dl>

      <p className="modal__nota">
        Sistema de Gestão de Tributos Municipais (IPTU) para a administração tributária de
        Central-BA. Front-end em React + Vite, organizado por funcionalidade (Package by Feature)
        e preparado para consumir a API REST do SGTM.
      </p>
    </Modal>
  )
}

export function LayoutPrincipal() {
  const { sessao, sair } = useAutenticacao()
  const ehMobile = useEhMobile()
  const [menuAberto, setMenuAberto] = useState(false)
  const [sidebarRecolhida, setSidebarRecolhida] = useState(false)
  const [modalAberto, setModalAberto] = useState(false)
  const navegar = useNavigate()

  const recolhidaVisivel = !ehMobile && sidebarRecolhida
  const itensVisiveis = ITENS_NAVEGACAO.filter(
    (item) => !item.perfis || item.perfis.includes(sessao?.nivelAcesso),
  )

  const rotuloBotaoMenu = ehMobile
    ? menuAberto
      ? 'Fechar menu'
      : 'Abrir menu'
    : sidebarRecolhida
      ? 'Expandir menu lateral'
      : 'Recolher menu lateral'
  const iconeBotaoMenu = ehMobile && menuAberto ? 'fechar' : 'menu'

  function alternarMenuLateral() {
    if (ehMobile) {
      setMenuAberto((aberto) => !aberto)
    } else {
      setMenuAberto(false)
      setSidebarRecolhida((recolhida) => !recolhida)
    }
  }

  function aoSair() {
    setMenuAberto(false)
    sair()
    navegar('/login', { replace: true })
  }

  return (
    <div
      className={`layout-principal${recolhidaVisivel ? ' layout-principal--recolhido' : ''}`}
    >
      <header className="topbar-institucional">
        <div className="topbar-institucional__conteudo">
          <div className="topbar-institucional__marca">
            <Brasao tamanho={54} />
            <div className="topbar-institucional__textos">
              <span className="topbar-institucional__orgao">
                Prefeitura Municipal de Central · Bahia
              </span>
              <p className="topbar-institucional__titulo">
                SGTM <span>— Sistema de Gerenciamento de Tributos Municipais</span>
              </p>
              <p className="topbar-institucional__secretaria">
                Secretaria Municipal da Fazenda | Departamento de Tributação e Arrecadação
              </p>
            </div>
          </div>

          <div className="topbar-institucional__usuario">
            <div className="usuario-institucional">
              <div className="usuario-institucional__dados">
                <strong>{sessao?.nome || 'Servidor municipal'}</strong>
                <span>{ROTULOS_PERFIL[sessao?.nivelAcesso] || sessao?.nivelAcesso}</span>
              </div>
              <button type="button" className="botao botao--claro" onClick={aoSair}>
                Sair
              </button>
            </div>

            <button
              type="button"
              className="botao botao--menu"
              aria-expanded={menuAberto}
              aria-controls="menu-lateral"
              onClick={() => setMenuAberto(true)}
            >
              <Icone nome="menu" tamanho={18} />
              Menu
            </button>
          </div>
        </div>
        <div className="topbar-institucional__faixa" />
      </header>

      <div className="layout-principal__corpo">
        <aside
          id="menu-lateral"
          className={`sidebar${ehMobile && menuAberto ? ' sidebar--aberta' : ''}${
            recolhidaVisivel ? ' sidebar--recolhida' : ''
          }`}
          aria-label="Menu principal"
        >
          <div className="sidebar__topo">
            <button
              type="button"
              className="sidebar__botao-menu botao-icone"
              aria-label={rotuloBotaoMenu}
              aria-expanded={ehMobile ? menuAberto : !sidebarRecolhida}
              title={rotuloBotaoMenu}
              onClick={alternarMenuLateral}
            >
              <Icone nome={iconeBotaoMenu} tamanho={19} />
            </button>

            <div className="sidebar__marca">
              <Brasao tamanho={recolhidaVisivel ? 26 : 40} />
              <div>
                <strong>SGTM</strong>
                <span>Tributos municipais</span>
              </div>
            </div>
          </div>

          <nav className="sidebar__navegacao">
            {itensVisiveis.map((item) => (
              <NavLink
                key={item.rota}
                to={item.rota}
                end={item.fim}
                title={item.rotulo}
                onClick={() => {
                  if (ehMobile) setMenuAberto(false)
                }}
                className={({ isActive }) =>
                  `sidebar__link${isActive ? ' sidebar__link--ativo' : ''}`
                }
              >
                <Icone nome={item.icone} tamanho={18} />
                <span>{item.rotulo}</span>
              </NavLink>
            ))}
          </nav>

          <div className="sidebar__usuario">
            <div className="sidebar__usuario-dados">
              <strong>{sessao?.nome || 'Servidor municipal'}</strong>
              <span>{ROTULOS_PERFIL[sessao?.nivelAcesso] || sessao?.nivelAcesso}</span>
            </div>
            <button type="button" className="botao botao--claro" onClick={aoSair}>
              <Icone nome="sair" tamanho={15} />
              Sair
            </button>
          </div>

          <div className="sidebar__rodape">
            <span>SGTM v1.2.4</span>
            <span>Central-BA</span>
          </div>
        </aside>

        {ehMobile && menuAberto && (
          <button
            type="button"
            className="layout-principal__sobreposicao"
            aria-label="Fechar menu"
            onClick={() => setMenuAberto(false)}
          />
        )}

        <main className="layout-principal__conteudo">
          <Outlet />
        </main>
      </div>

      <footer className="rodape-institucional">
        <div className="rodape-institucional__conteudo">
          <button
            type="button"
            className="rodape-institucional__versao"
            title="Informações do sistema"
            onClick={() => setModalAberto(true)}
          >
            SGTM v1.2.4
          </button>
          <span>Prefeitura Municipal de Central · Bahia — Secretaria da Fazenda</span>
        </div>
      </footer>

      {modalAberto && (
        <ModalInformacoesSistema sessao={sessao} aoFechar={() => setModalAberto(false)} />
      )}
    </div>
  )
}
