import { useState } from 'react'
import { ErroCampo } from '../../../infrastructure/components/erro-campo.jsx'
import { Modal } from '../../../infrastructure/components/modal.jsx'
import { ROTULOS_PERFIL } from '../../../infrastructure/auth/perfis.js'
import { useValidacaoFormulario } from '../../../infrastructure/hooks/use-validacao-formulario.js'

const PERFIS = ['ADMIN', 'GERENTE', 'FISCAL', 'ATENDENTE']

export function ModalUsuario({ usuario, ehProprioUsuario = false, aoFechar, aoSalvar }) {
  const editando = Boolean(usuario?.id)
  const [formulario, setFormulario] = useState({
    nome: usuario?.nome || '',
    login: usuario?.login || '',
    nivelAcesso: usuario?.nivelAcesso || 'ATENDENTE',
    senha: '',
  })
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const {
    containerRef,
    erros,
    validar,
    marcarErro,
    limparErro,
  } = useValidacaoFormulario()

  function alterar(campo, valor) {
    limparErro(campo)
    setFormulario((atual) => ({ ...atual, [campo]: valor }))
  }

  async function aoEnviar(evento) {
    evento.preventDefault()
    setErro('')

    const mensagemValidacao = validar([
      formulario.nome.trim().length < 3 && {
        campo: 'nome',
        mensagem: 'Informe pelo menos 3 caracteres',
      },
      formulario.login.trim().length < 4 && {
        campo: 'login',
        mensagem: 'Informe pelo menos 4 caracteres',
      },
      !editando &&
        !formulario.senha && {
          campo: 'senha',
          mensagem: 'Informe a senha',
        },
      formulario.senha &&
        !/^(?=.*[A-Za-z])(?=.*\d).{6,}$/.test(formulario.senha) && {
          campo: 'senha',
          mensagem: 'Mínimo de 6 caracteres, com letra e número',
        },
    ])

    if (mensagemValidacao) {
      setErro(mensagemValidacao)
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
      if (Number(error.status) === 400) {
        marcarErro('nivelAcesso', 'Ajuste o perfil de acesso')
      }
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

      <form className="formulario" onSubmit={aoEnviar} ref={containerRef} noValidate>
        <div className="formulario__grade">
          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">Nome completo *</span>
            <input
              className={`campo${erros.nome ? ' campo--invalido' : ''}`}
              data-campo="nome"
              type="text"
              value={formulario.nome}
              onChange={(evento) => alterar('nome', evento.target.value)}
              placeholder="ex.: Maria da Silva"
              maxLength={100}
              autoFocus
            />
            <ErroCampo mensagem={erros.nome} />
          </label>

          <label className="grupo-campo">
            <span className="rotulo">Login de acesso *</span>
            <input
              className={`campo${erros.login ? ' campo--invalido' : ''}`}
              data-campo="login"
              type="text"
              value={formulario.login}
              onChange={(evento) => alterar('login', evento.target.value)}
              placeholder="ex.: maria.silva"
              maxLength={30}
              autoComplete="off"
            />
            <ErroCampo mensagem={erros.login} />
          </label>

          <label className="grupo-campo">
            <span className="rotulo">Perfil de acesso *</span>
            <select
              className={`campo${erros.nivelAcesso ? ' campo--invalido' : ''}`}
              data-campo="nivelAcesso"
              value={formulario.nivelAcesso}
              disabled={ehProprioUsuario}
              onChange={(evento) => alterar('nivelAcesso', evento.target.value)}
            >
              {PERFIS.map((perfil) => (
                <option key={perfil} value={perfil}>
                  {ROTULOS_PERFIL[perfil] || perfil}
                </option>
              ))}
            </select>
            <ErroCampo mensagem={erros.nivelAcesso} />
            {ehProprioUsuario && (
              <span className="formulario__dica">
                Você não pode alterar o próprio perfil nem desativar a própria conta.
              </span>
            )}
          </label>

          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">
              {editando ? 'Nova senha (deixe em branco para manter a atual)' : 'Senha *'}
            </span>
            <input
              className={`campo${erros.senha ? ' campo--invalido' : ''}`}
              data-campo="senha"
              type="password"
              value={formulario.senha}
              onChange={(evento) => alterar('senha', evento.target.value)}
              placeholder={editando ? 'Deixe em branco para manter a senha atual' : 'Mínimo de 6 caracteres'}
              autoComplete="new-password"
            />
            <ErroCampo mensagem={erros.senha} />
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
