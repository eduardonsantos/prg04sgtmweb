import { useEffect, useMemo, useState } from 'react'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'
import { Selo } from '../../../infrastructure/components/selo.jsx'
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
    if (!window.confirm(`Inativar o usuário "${usuario.nome}"?`)) return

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
          </>
        }
        alerta={alerta}
        conteudo={
          <div className="modulo__tabela-wrapper">
            {carregando ? (
              <div className="modulo__vazio">
                <p>Carregando usuários...</p>
              </div>
            ) : usuariosFiltrados.length === 0 ? (
              <div className="modulo__vazio">
                <span className="modulo__vazio-icone">
                  <Icone nome="usuarios" tamanho={26} />
                </span>
                <p>Nenhum usuário ativo encontrado.</p>
              </div>
            ) : (
              <table className="modulo__tabela">
                <thead>
                  <tr>
                    <th scope="col">Nome</th>
                    <th scope="col">Login</th>
                    <th scope="col">Perfil</th>
                    <th scope="col">Situação</th>
                    <th scope="col" className="modulo__acoes-coluna">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {usuariosFiltrados.map((usuario) => (
                    <tr key={usuario.id}>
                      <td>
                        <div className="usuario-info">
                          <strong>{usuario.nome}</strong>
                          <span>ID {usuario.id}</span>
                        </div>
                      </td>
                      <td>{usuario.login}</td>
                      <td>
                        <span
                          className={`perfil-badge perfil-badge--${String(usuario.nivelAcesso).toLowerCase()}`}
                        >
                          {usuario.nivelAcesso}
                        </span>
                      </td>
                      <td>
                        <Selo tom={usuario.ativo === false ? 'vencido' : 'pago'}>
                          {usuario.ativo === false ? 'Inativo' : 'Ativo'}
                        </Selo>
                      </td>
                      <td className="modulo__acoes-coluna">
                        <div className="acoes-tabela">
                          <button
                            type="button"
                            className="botao-icone"
                            title="Editar usuário"
                            aria-label={`Editar ${usuario.nome}`}
                            onClick={() => {
                              setUsuarioEmEdicao(usuario)
                              setModalAberto(true)
                            }}
                          >
                            <Icone nome="lapis" tamanho={16} />
                          </button>
                          <button
                            type="button"
                            className="botao-icone"
                            title="Inativar usuário"
                            aria-label={`Inativar ${usuario.nome}`}
                            onClick={() => inativarUsuario(usuario)}
                          >
                            <Icone nome="bloqueado" tamanho={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        }
        aviso="Somente usuários ADMIN acessam este módulo. A listagem consome GET /usuarios/findall e exibe apenas os usuários ativos."
      />

      {modalAberto && (
        <ModalUsuario
          usuario={usuarioEmEdicao}
          aoFechar={() => {
            setModalAberto(false)
            setUsuarioEmEdicao(null)
          }}
          aoSalvar={salvarUsuario}
        />
      )}
    </>
  )
}
