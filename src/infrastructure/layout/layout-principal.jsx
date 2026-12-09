import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAutenticacao } from '../auth/use-autenticacao.js'
import { ROTULOS_PERFIL } from '../auth/perfis.js'
import { urlApi } from '../api/cliente-http.js'
import { Brasao } from '../components/brasao.jsx'
import { Icone } from '../components/icone.jsx'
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
      { rota: '/impostos', rotulo: 'Impostos', icone: 'impostos', perfis: ['ADMIN', 'FISCAL'] },
    ],
  },
  {
    titulo: 'Tributação',
    itens: [
      { rota: '/lancamentos', rotulo: 'Lançamentos', icone: 'lancamentos', perfis: ['ADMIN', 'FISCAL'] },
      { rota: '/boletos', rotulo: 'Boletos', icone: 'boletos', perfis: ['ADMIN', 'FISCAL'] },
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

function ModalInformacoesSistema({ sessao, aoFechar }) {
  return (
    <div
      className="modal"
      role="presentation"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) aoFechar()
      }}
    >
      <div className="modal__caixa" role="dialog" aria-modal="true" aria-labelledby="titulo-info-sistema">
        <header className="modal__cabecalho">
          <div>
            <span className="modal__sobretitulo">SGTM</span>
            <h2 id="titulo-info-sistema">Informações do sistema</h2>
          </div>
          <button type="button" className="botao-icone" onClick={aoFechar} aria-label="Fechar">
            <Icone nome="fechar" tamanho={18} />
          </button>
        </header>

        <div className="modal__corpo">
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
            Central-BA. Front-end em React + Vite, organizado por funcionalidade (Package by
            Feature) e preparado para consumir a API REST do SGTM.
          </p>
        </div>
      </div>
    </div>
  )
}

export function LayoutPrincipal() {
  const { sessao, sair } = useAutenticacao()
  const [menuAberto, setMenuAberto] = useState(false)
  const [modalAberto, setModalAberto] = useState(false)
  const navegar = useNavigate()

  useEffect(() => {
    if (!modalAberto) return undefined

    function aoTeclar(evento) {
      if (evento.key === 'Escape') setModalAberto(false)
    }

    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [modalAberto])

  function aoSair() {
    sair()
    navegar('/login', { replace: true })
  }

  return (
    <div className="layout-principal">
      <aside className={`sidebar${menuAberto ? ' sidebar--aberta' : ''}`} aria-label="Menu principal">
        <div className="sidebar__marca">
          <Brasao tamanho={42} />
          <div>
            <strong>SGTM</strong>
            <span>Tributos municipais</span>
          </div>
        </div>

        <div className="sidebar__municipio">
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
                    onClick={() => setMenuAberto(false)}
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

      {menuAberto && (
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
              onClick={() => setMenuAberto((aberto) => !aberto)}
            >
              <Icone nome={menuAberto ? 'fechar' : 'menu'} tamanho={20} />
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
