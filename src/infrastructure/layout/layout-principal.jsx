import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAutenticacao } from '../auth/use-autenticacao.js'
import { ROTULOS_PERFIL } from '../auth/perfis.js'
import { urlApi } from '../api/cliente-http.js'
import { Brasao } from '../components/brasao.jsx'
import { Icone } from '../components/icone.jsx'
import { Modal } from '../components/modal.jsx'
import './layout-principal.css'

const GRUPOS_NAVEGACAO = [
  {
    titulo: 'Visão geral',
    itens: [{ rota: '/', rotulo: 'Painel geral', icone: 'painel', fim: true }],
  },
  {
    titulo: 'Cadastros',
    itens: [
      { rota: '/contribuintes', rotulo: 'Contribuintes', icone: 'contribuintes' },
      { rota: '/imoveis', rotulo: 'Imóveis', icone: 'imoveis' },
      { rota: '/impostos', rotulo: 'Impostos', icone: 'impostos' },
    ],
  },
  {
    titulo: 'Tributação',
    itens: [
      { rota: '/lancamentos', rotulo: 'Lançamentos', icone: 'lancamentos' },
      { rota: '/boletos', rotulo: 'Boletos', icone: 'boletos' },
      { rota: '/pagamentos', rotulo: 'Pagamentos', icone: 'pagamentos' },
    ],
  },
  {
    titulo: 'Serviços',
    itens: [{ rota: '/mapa-servicos', rotulo: 'Mapa de serviços', icone: 'mapa' }],
  },
  {
    titulo: 'Administração',
    itens: [{ rota: '/usuarios', rotulo: 'Usuários', icone: 'usuarios', perfis: ['ADMIN'] }],
  },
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
      <dl className="lista-informacoes">
        <div>
          <dt>Município</dt>
          <dd>Central · Bahia</dd>
        </div>
        <div>
          <dt>Versão</dt>
          <dd>1.0.0 · etapa inicial</dd>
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

  const sidebarRecolhidaVisivel = !ehMobile && sidebarRecolhida

  function aoSair() {
    sair()
    navegar('/login', { replace: true })
  }

  function alternarMenuLateral() {
    if (ehMobile) {
      setMenuAberto((aberto) => !aberto)
    } else {
      setSidebarRecolhida((recolhida) => !recolhida)
    }
  }

  const rotuloBotaoMenu = ehMobile
    ? menuAberto
      ? 'Fechar menu'
      : 'Abrir menu'
    : sidebarRecolhida
      ? 'Expandir menu lateral'
      : 'Recolher menu lateral'
  const iconeBotaoMenu = ehMobile && menuAberto ? 'fechar' : 'menu'

  return (
    <div
      className={`layout-principal${sidebarRecolhidaVisivel ? ' layout-principal--recolhido' : ''}`}
    >
      <aside
        className={`sidebar${ehMobile && menuAberto ? ' sidebar--aberta' : ''}${
          sidebarRecolhidaVisivel ? ' sidebar--recolhida' : ''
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
            <Icone nome={iconeBotaoMenu} tamanho={20} />
          </button>

          <div className="sidebar__marca">
            <Brasao tamanho={sidebarRecolhidaVisivel ? 26 : 42} />
            <div>
              <strong>SGTM</strong>
              <span>Tributos municipais</span>
            </div>
          </div>
        </div>

        <div className="sidebar__municipio" title="Central · Bahia">
          <Icone nome="local" tamanho={15} />
          <span>Central · Bahia</span>
        </div>

        <nav className="sidebar__navegacao">
          {GRUPOS_NAVEGACAO.map((grupo) => {
            const itens = grupo.itens.filter(
              (item) => !item.perfis || item.perfis.includes(sessao?.nivelAcesso),
            )
            if (itens.length === 0) return null

            return (
              <div className="sidebar__grupo" key={grupo.titulo}>
                <span className="sidebar__grupo-titulo">{grupo.titulo}</span>
                {itens.map((item) => (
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
                    <Icone nome={item.icone} tamanho={19} />
                    <span>{item.rotulo}</span>
                  </NavLink>
                ))}
              </div>
            )
          })}
        </nav>

        <div className="sidebar__rodape">
          <span>Versão 1.0.0</span>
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

      <div className="layout-principal__conteudo">
        <header className="cabecalho-principal">
          <div className="cabecalho-principal__inicio">
            <button
              type="button"
              className="cabecalho-principal__menu botao-icone"
              aria-label="Abrir menu"
              aria-expanded={menuAberto}
              onClick={() => setMenuAberto(true)}
            >
              <Icone nome="menu" tamanho={20} />
            </button>

            <div className="cabecalho-principal__saudacao">
              <span>
                Olá, <strong>{sessao?.nome || 'servidor'}</strong>
              </span>
              <div className="cabecalho-principal__etiquetas">
                <span className="etiqueta-perfil">
                  {ROTULOS_PERFIL[sessao?.nivelAcesso] || sessao?.nivelAcesso}
                </span>
                {sessao?.demonstracao && <span className="etiqueta-demonstracao">Demonstração</span>}
              </div>
            </div>
          </div>

          <div className="cabecalho-principal__acoes">
            <button
              type="button"
              className="botao botao--fantasma"
              onClick={() => setModalAberto(true)}
            >
              <Icone nome="info" tamanho={18} />
              <span className="cabecalho-principal__rotulo-acao">Informações</span>
            </button>
            <button type="button" className="botao botao--secundario" onClick={aoSair}>
              <Icone nome="sair" tamanho={18} />
              <span>Sair</span>
            </button>
          </div>
        </header>

        <main className="layout-principal__pagina">
          <Outlet />
        </main>

        <footer className="layout-principal__rodape">
          <span>SGTM · Sistema de Gestão de Tributos Municipais</span>
          <span>Prefeitura Municipal de Central · Bahia</span>
        </footer>
      </div>

      {modalAberto && (
        <ModalInformacoesSistema sessao={sessao} aoFechar={() => setModalAberto(false)} />
      )}
    </div>
  )
}
