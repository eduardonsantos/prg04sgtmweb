import { useEffect, useMemo, useState } from 'react'
import { useAutenticacao } from '../../../infrastructure/auth/use-autenticacao.js'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { descreverTotalRegistros } from '../../../infrastructure/api/resposta-api.js'
import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'
import { Selo } from '../../../infrastructure/components/selo.jsx'
import { TabelaFiscal } from '../../../infrastructure/components/tabela-fiscal.jsx'
import { useConfirmacao } from '../../../infrastructure/hooks/use-confirmacao.jsx'
import { normalizarTexto } from '../../../infrastructure/utils/texto.js'
import { ModalUsuario } from '../components/modal-usuario.jsx'
import {
  atualizarUsuario,
  criarUsuario,
  excluirUsuario,
  listarUsuarios,
} from '../services/usuario-service.js'
import '../styles/usuarios.css'

export function GerenciarUsuarios() {
  const { sessao } = useAutenticacao()
  const { confirmar, elementoConfirmacao } = useConfirmacao()
  const [usuarios, setUsuarios] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [busca, setBusca] = useState('')
  const [modalAberto, setModalAberto] = useState(false)
  const [usuarioEmEdicao, setUsuarioEmEdicao] = useState(null)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    let ativo = true

    listarUsuarios()
      .then((dados) => {
        if (!ativo) return
        setUsuarios(Array.isArray(dados) ? dados : [])
        setErro('')
      })
      .catch((error) => {
        if (ativo) setErro(error.message || 'Não foi possível carregar os usuários.')
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [versao])

  const usuariosAtivos = useMemo(
    () =>
      usuarios
        .filter((usuario) => usuario.ativo !== false)
        .sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR')),
    [usuarios],
  )

  const usuariosFiltrados = useMemo(() => {
    const termo = normalizarTexto(busca.trim())
    if (!termo) return usuariosAtivos

    return usuariosAtivos.filter((usuario) =>
      normalizarTexto(`${usuario.nome} ${usuario.login} ${usuario.nivelAcesso}`).includes(termo),
    )
  }, [busca, usuariosAtivos])

  function ehUsuarioLogado(usuario) {
    if (!usuario || !sessao) return false
    if (sessao.usuarioId !== null && sessao.usuarioId !== undefined) {
      return String(usuario.id) === String(sessao.usuarioId)
    }
    return Boolean(sessao.nome) && usuario.nome === sessao.nome
  }

  function recarregar() {
    setCarregando(true)
    setVersao((atual) => atual + 1)
  }

  async function salvarUsuario(dados) {
    if (dados.id) {
      await atualizarUsuario(dados)
      setSucesso('Usuário atualizado com sucesso.')
    } else {
      await criarUsuario(dados)
      setSucesso('Usuário criado com sucesso.')
    }
    setErro('')
    recarregar()
  }

  async function inativarUsuario(usuario) {
    const confirmado = await confirmar({
      titulo: 'Inativar usuário',
      mensagem: `Inativar o usuário "${usuario.nome}"?`,
      detalhe: 'Ele perderá o acesso ao sistema até ser reativado.',
    })
    if (!confirmado) return

    setErro('')
    setSucesso('')
    try {
      await excluirUsuario(usuario.id)
      setSucesso('Usuário inativado com sucesso.')
      recarregar()
    } catch (error) {
      setErro(error.message || 'Não foi possível inativar o usuário.')
    }
  }

  const alerta = (
    <>
      {erro && (
        <div className="alerta alerta--erro" role="alert">
          {erro}
        </div>
      )}
      {sucesso && (
        <div className="alerta alerta--sucesso" role="status">
          {sucesso}
        </div>
      )}
    </>
  )

  return (
    <>
      <PaginaModulo
        titulo="Usuários"
        descricao="Gerencie a equipe municipal, os logins e os níveis de acesso ao SGTM."
        icone="usuarios"
        trilha={['Início', 'Administração', 'Usuários']}
        resumo={`Usuários ativos: ${usuariosFiltrados.length}`}
        avisoRegistros={descreverTotalRegistros(usuarios)}
        acaoCabecalho={
          <button
            type="button"
            className="botao botao--primario"
            onClick={() => {
              setUsuarioEmEdicao(null)
              setModalAberto(true)
            }}
          >
            <Icone nome="mais" tamanho={18} />
            Novo usuário
          </button>
        }
        ferramentas={
          <>
            <label className="modulo__busca">
              <Icone nome="busca" tamanho={18} />
              <input
                type="search"
                value={busca}
                onChange={(evento) => setBusca(evento.target.value)}
                placeholder="Buscar por nome, login ou perfil..."
                aria-label="Buscar usuários"
              />
            </label>
            <span className="modulo__contagem">
              <strong>{usuariosFiltrados.length}</strong> usuário(s) ativo(s)
            </span>
            <button type="button" className="botao botao--primario" onClick={recarregar}>
              <Icone nome="filtro" tamanho={15} />
              Filtrar
            </button>
            <button
              type="button"
              className="botao botao--secundario"
              onClick={() => setBusca('')}
            >
              <Icone nome="fechar" tamanho={15} />
              Limpar
            </button>
          </>
        }
        alerta={alerta}
        conteudo={
          <TabelaFiscal
            colunas={[
              {
                chave: 'nome',
                rotulo: 'Nome',
                renderizar: (usuario) => (
                  <div className="usuario-info">
                    <strong>{usuario.nome}</strong>
                    <span>ID {usuario.id}</span>
                  </div>
                ),
              },
              { chave: 'login', rotulo: 'Login' },
              {
                chave: 'nivelAcesso',
                rotulo: 'Perfil',
                renderizar: (usuario) => (
                  <span
                    className={`perfil-badge perfil-badge--${String(usuario.nivelAcesso).toLowerCase()}`}
                  >
                    {usuario.nivelAcesso}
                  </span>
                ),
              },
              {
                chave: 'ativo',
                rotulo: 'Situação',
                renderizar: (usuario) => (
                  <Selo tom={usuario.ativo === false ? 'vencido' : 'pago'}>
                    {usuario.ativo === false ? 'Inativo' : 'Ativo'}
                  </Selo>
                ),
              },
            ]}
            linhas={usuariosFiltrados}
            carregando={carregando}
            mensagemVazia="Nenhum usuário ativo encontrado."
            iconeVazio="usuarios"
            tituloCard={(usuario) => `#${usuario.id} · ${usuario.nome}`}
            acoes={(usuario) => [
              {
                rotulo: 'Editar',
                icone: 'lapis',
                onClick: () => {
                  setUsuarioEmEdicao(usuario)
                  setModalAberto(true)
                },
              },
              {
                rotulo: 'Inativar',
                icone: 'bloqueado',
                variante: 'perigo',
                desabilitado: ehUsuarioLogado(usuario),
                titulo: ehUsuarioLogado(usuario)
                  ? 'Você não pode desativar a própria conta.'
                  : undefined,
                onClick: () => inativarUsuario(usuario),
              },
            ]}
          />
        }
        aviso="Somente usuários ADMIN acessam este módulo. A listagem exibe apenas os usuários ativos."
      />

      {modalAberto && (
        <ModalUsuario
          usuario={usuarioEmEdicao}
          ehProprioUsuario={ehUsuarioLogado(usuarioEmEdicao)}
          aoFechar={() => {
            setModalAberto(false)
            setUsuarioEmEdicao(null)
          }}
          aoSalvar={salvarUsuario}
        />
      )}

      {elementoConfirmacao}
    </>
  )
}
