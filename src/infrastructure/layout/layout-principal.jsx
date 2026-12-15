import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAutenticacao } from '../auth/use-autenticacao.js'
import { ROTULOS_PERFIL } from '../auth/perfis.js'
import { urlApi } from '../api/cliente-http.js'
import { Brasao } from '../components/brasao.jsx'
import { Icone } from '../components/icone.jsx'
import { Modal } from '../components/modal.jsx'
import { ModalAlterarSenha } from '../../features/usuarios/components/modal-alterar-senha.jsx'
import './layout-principal.css'

const ITENS_NAVEGACAO = [
  { rota: '/', rotulo: 'Painel Geral', icone: 'painel', fim: true },
  { rota: '/contribuintes', rotulo: 'Contribuintes', icone: 'contribuintes' },
  { rota: '/imoveis', rotulo: 'Imóveis', icone: 'imoveis' },
  { rota: '/impostos', rotulo: 'Impostos', icone: 'impostos' },
  { rota: '/lancamentos', rotulo: 'Lançamentos', icone: 'lancamentos' },
  { rota: '/boletos', rotulo: 'Boletos / DAM', icone: 'boletos' },
  { rota: '/pagamentos', rotulo: 'Pagamentos', icone: 'pagamentos' },
  { rota: '/mapa-cadastral', rotulo: 'Mapa Cadastral', icone: 'mapa' },
  { rota: '/usuarios', rotulo: 'Usuários', icone: 'usuarios', perfis: ['ADMIN'] },
]

const CONSULTA_MENU = '(max-width: 1023px)'

function useMenuCompacto() {
  const [menuCompacto, setMenuCompacto] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(CONSULTA_MENU).matches,
  )

  useEffect(() => {
    const consulta = window.matchMedia(CONSULTA_MENU)

    function aoMudar(evento) {
      setMenuCompacto(evento.matches)
    }

    consulta.addEventListener('change', aoMudar)
    return () => consulta.removeEventListener('change', aoMudar)
  }, [])

  return menuCompacto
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
          <dd>Conectado ao sistema</dd>
        </div>
        <div>
          <dt>Endereço do sistema</dt>
          <dd>
            <code>{urlApi}</code>
          </dd>
        </div>
      </dl>

      <p className="modal__nota">
        Sistema de Gestão de Tributos Municipais (IPTU) para a administração tributária de
        Central-BA.
      </p>
    </Modal>
  )
}

export function LayoutPrincipal() {
  const { sessao, sair } = useAutenticacao()
  const menuCompacto = useMenuCompacto()
  const [menuAberto, setMenuAberto] = useState(false)
  const [modalAberto, setModalAberto] = useState(false)
  const [modalSenhaAberto, setModalSenhaAberto] = useState(false)
  const navegar = useNavigate()

  const itensVisiveis = ITENS_NAVEGACAO.filter(
    (item) => !item.perfis || item.perfis.includes(sessao?.nivelAcesso),
  )

  useEffect(() => {
    if (!menuAberto) return undefined

    function aoTeclar(evento) {
      if (evento.key === 'Escape') setMenuAberto(false)
    }

    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [menuAberto])

  function aoSair() {
    setMenuAberto(false)
    sair()
    navegar('/login', { replace: true })
  }

  return (
    <div className="layout-principal">
      <header className="topbar-institucional">
        <div className="topbar-institucional__conteudo">
          <div className="topbar-institucional__marca">
            <Brasao tamanho={52} />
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
              <span className="usuario-institucional__icone">
                <Icone nome="usuarios" tamanho={16} />
              </span>
              <div className="usuario-institucional__dados">
                <strong>{sessao?.nome || 'Servidor municipal'}</strong>
                <span>{ROTULOS_PERFIL[sessao?.nivelAcesso] || sessao?.nivelAcesso || 'Servidor'}</span>
              </div>
              <button
                type="button"
                className="botao botao--claro-discreto"
                onClick={() => setModalSenhaAberto(true)}
              >
                <Icone nome="bloqueado" tamanho={14} />
                Alterar senha
              </button>
              <button type="button" className="botao botao--claro" onClick={aoSair}>
                <Icone nome="sair" tamanho={15} />
                Sair
              </button>
            </div>

            <button
              type="button"
              className="botao-icone botao-icone--info"
              title="Informações do sistema"
              aria-label="Informações do sistema"
              onClick={() => setModalAberto(true)}
            >
              <Icone nome="info" tamanho={18} />
            </button>

            <button
              type="button"
              className="botao botao--menu"
              aria-expanded={menuAberto}
              aria-controls="menu-mobile"
              onClick={() => setMenuAberto((aberto) => !aberto)}
            >
              <Icone nome="menu" tamanho={17} />
              Menu
            </button>
          </div>
        </div>
        <div className="topbar-institucional__faixa" />
      </header>

      <nav className="navegacao-institucional" aria-label="Módulos do sistema">
        <div className="navegacao-institucional__conteudo">
          {itensVisiveis.map((item) => (
            <NavLink
              key={item.rota}
              to={item.rota}
              end={item.fim}
              className={({ isActive }) =>
                `navegacao-institucional__item${isActive ? ' navegacao-institucional__item--ativo' : ''}`
              }
            >
              <Icone nome={item.icone} tamanho={15} />
              <span>{item.rotulo}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      {menuCompacto && menuAberto && (
        <>
          <button
            type="button"
            className="drawer-overlay"
            aria-label="Fechar menu"
            onClick={() => setMenuAberto(false)}
          />
          <aside
            className="drawer-mobile"
            id="menu-mobile"
            role="dialog"
            aria-modal="true"
            aria-label="Menu de navegação"
          >
            <header className="drawer-mobile__cabecalho">
              <div className="drawer-mobile__marca">
                <Brasao tamanho={34} />
                <div>
                  <strong>SGTM</strong>
                  <span>Central · Bahia</span>
                </div>
              </div>
              <button
                type="button"
                className="botao-icone botao-icone--claro"
                aria-label="Fechar menu"
                onClick={() => setMenuAberto(false)}
              >
                <Icone nome="fechar" tamanho={18} />
              </button>
            </header>

            <nav className="drawer-mobile__navegacao" aria-label="Menu mobile">
              {itensVisiveis.map((item) => (
                <NavLink
                  key={item.rota}
                  to={item.rota}
                  end={item.fim}
                  onClick={() => setMenuAberto(false)}
                  className={({ isActive }) =>
                    `drawer-mobile__link${isActive ? ' drawer-mobile__link--ativo' : ''}`
                  }
                >
                  <Icone nome={item.icone} tamanho={17} />
                  <span>{item.rotulo}</span>
                </NavLink>
              ))}
            </nav>

            <div className="drawer-mobile__rodape">
              <div className="usuario-institucional usuario-institucional--drawer">
                <div className="usuario-institucional__dados">
                  <strong>{sessao?.nome || 'Servidor municipal'}</strong>
                  <span>{sessao?.nivelAcesso}</span>
                </div>
                <button
                  type="button"
                  className="botao botao--secundario"
                  onClick={() => setModalSenhaAberto(true)}
                >
                  <Icone nome="bloqueado" tamanho={15} />
                  Alterar senha
                </button>
                <button type="button" className="botao botao--secundario" onClick={aoSair}>
                  <Icone nome="sair" tamanho={15} />
                  Sair
                </button>
              </div>
            </div>
          </aside>
        </>
      )}

      <main className="layout-principal__conteudo">
        <Outlet />
      </main>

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

      {modalSenhaAberto && (
        <ModalAlterarSenha aoFechar={() => setModalSenhaAberto(false)} />
      )}
    </div>
  )
}
