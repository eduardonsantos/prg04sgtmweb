import { useState } from 'react'
import { Modal } from '../../../infrastructure/components/modal.jsx'

const PERFIS = ['ADMIN', 'FISCAL', 'ATENDENTE']

export function ModalUsuario({ usuario, aoFechar, aoSalvar }) {
  const editando = Boolean(usuario?.id)
  const [formulario, setFormulario] = useState({
    nome: usuario?.nome || '',
    login: usuario?.login || '',
    nivelAcesso: usuario?.nivelAcesso || 'ATENDENTE',
    senha: '',
  })
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  function alterar(campo, valor) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }))
  }

  async function aoEnviar(evento) {
    evento.preventDefault()
    setErro('')

    if (formulario.nome.trim().length < 3) {
      setErro('O nome do usuário deve ter pelo menos 3 caracteres.')
      return
    }

    if (formulario.login.trim().length < 4) {
      setErro('O login deve ter entre 4 e 30 caracteres.')
      return
    }

    if (!editando && !formulario.senha) {
      setErro('A senha é obrigatória na criação do usuário.')
      return
    }

    if (formulario.senha && !/^(?=.*[A-Za-z])(?=.*\d).{6,}$/.test(formulario.senha)) {
      setErro('A senha deve ter no mínimo 6 caracteres, com pelo menos uma letra e um número.')
      return
    }

    setSalvando(true)
    try {
      const dados = {
        nome: formulario.nome.trim(),
        login: formulario.login.trim().toLowerCase(),
        nivelAcesso: formulario.nivelAcesso,
      }

      if (editando) {
        dados.id = usuario.id
        if (formulario.senha) dados.senha = formulario.senha
      } else {
        dados.senha = formulario.senha
      }

      await aoSalvar(dados)
      aoFechar()
    } catch (error) {
      setErro(error.message || 'Não foi possível salvar o usuário.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Modal
      titulo={editando ? 'Editar usuário' : 'Novo usuário'}
      sobretitulo="Equipe municipal"
      aoFechar={aoFechar}
    >
      {erro && (
        <div className="alerta alerta--erro" role="alert">
          {erro}
        </div>
      )}

      <form className="formulario" onSubmit={aoEnviar}>
        <div className="formulario__grade">
          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">Nome completo *</span>
            <input
              className="campo"
              type="text"
              value={formulario.nome}
              onChange={(evento) => alterar('nome', evento.target.value)}
              placeholder="ex.: Maria da Silva"
              maxLength={100}
              autoFocus
            />
          </label>

          <label className="grupo-campo">
            <span className="rotulo">Login de acesso *</span>
            <input
              className="campo"
              type="text"
              value={formulario.login}
              onChange={(evento) => alterar('login', evento.target.value)}
              placeholder="ex.: maria.silva"
              maxLength={30}
              autoComplete="off"
            />
          </label>

          <label className="grupo-campo">
            <span className="rotulo">Perfil de acesso *</span>
            <select
              className="campo"
              value={formulario.nivelAcesso}
              onChange={(evento) => alterar('nivelAcesso', evento.target.value)}
            >
              {PERFIS.map((perfil) => (
                <option key={perfil} value={perfil}>
                  {perfil}
                </option>
              ))}
            </select>
          </label>

          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">Senha {editando ? '(opcional)' : '*'}</span>
            <input
              className="campo"
              type="password"
              value={formulario.senha}
              onChange={(evento) => alterar('senha', evento.target.value)}
              placeholder={editando ? 'Deixe em branco para manter a senha atual' : 'Mínimo de 6 caracteres'}
              autoComplete="new-password"
            />
          </label>
        </div>

        <p className="formulario__dica">
          A senha deve ter no mínimo 6 caracteres, contendo pelo menos uma letra e um número.
          {editando && ' Na edição, preencha a senha apenas se quiser alterá-la.'}
        </p>

        <div className="formulario__acoes">
          <button type="button" className="botao botao--secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="botao botao--primario" disabled={salvando}>
            {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Criar usuário'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
