import { useState } from 'react'
import { ErroCampo } from '../../../infrastructure/components/erro-campo.jsx'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { Modal } from '../../../infrastructure/components/modal.jsx'
import { useValidacaoFormulario } from '../../../infrastructure/hooks/use-validacao-formulario.js'
import { alterarMinhaSenha } from '../services/usuario-service.js'

const REGEX_SENHA = /^(?=.*[A-Za-z])(?=.*\d).{6,}$/

/**
 * Alteração da própria senha pelo servidor autenticado.
 * Fica disponível no cabeçalho institucional, ao lado de "Sair".
 */
export function ModalAlterarSenha({ aoFechar }) {
  const [formulario, setFormulario] = useState({
    senhaAtual: '',
    novaSenha: '',
    confirmacao: '',
  })
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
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
    setErro('')
    setSucesso('')
    setFormulario((atual) => ({ ...atual, [campo]: valor }))
  }

  async function aoEnviar(evento) {
    evento.preventDefault()
    setErro('')
    setSucesso('')

    const mensagemValidacao = validar([
      !formulario.senhaAtual && {
        campo: 'senhaAtual',
        mensagem: 'Informe a senha atual',
      },
      !formulario.novaSenha && {
        campo: 'novaSenha',
        mensagem: 'Informe a nova senha',
      },
      formulario.novaSenha &&
        !REGEX_SENHA.test(formulario.novaSenha) && {
          campo: 'novaSenha',
          mensagem: 'Mínimo de 6 caracteres, com letra e número',
        },
      formulario.novaSenha &&
        formulario.novaSenha === formulario.senhaAtual && {
          campo: 'novaSenha',
          mensagem: 'A nova senha deve ser diferente da senha atual',
        },
      formulario.confirmacao !== formulario.novaSenha && {
        campo: 'confirmacao',
        mensagem: 'A confirmação não confere com a nova senha',
      },
    ])

    if (mensagemValidacao) {
      setErro(mensagemValidacao)
      return
    }

    setSalvando(true)
    try {
      await alterarMinhaSenha({
        senhaAtual: formulario.senhaAtual,
        novaSenha: formulario.novaSenha,
      })
      setFormulario({ senhaAtual: '', novaSenha: '', confirmacao: '' })
      setSucesso('Senha alterada com sucesso. Utilize a nova senha no próximo acesso.')
    } catch (error) {
      setErro(error.message || 'Não foi possível alterar a senha.')

      const camposInvalidos = error.camposInvalidos || {}
      if (camposInvalidos.senhaAtual) {
        marcarErro('senhaAtual', camposInvalidos.senhaAtual)
      }
      if (camposInvalidos.novaSenha) {
        marcarErro('novaSenha', camposInvalidos.novaSenha)
      }
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Modal
      titulo="Alterar minha senha"
      sobretitulo="Segurança do acesso"
      aoFechar={aoFechar}
      largura="compacta"
    >
      {erro && (
        <div className="alerta alerta--erro" role="alert">
          <Icone nome="alerta" tamanho={18} />
          <span>{erro}</span>
        </div>
      )}

      {sucesso && (
        <div className="alerta alerta--sucesso" role="status">
          <Icone nome="check" tamanho={18} />
          <span>{sucesso}</span>
        </div>
      )}

      {!sucesso && (
      <form className="formulario" onSubmit={aoEnviar} ref={containerRef} noValidate>
        <div className="formulario__grade">
          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">Senha atual *</span>
            <input
              className={`campo${erros.senhaAtual ? ' campo--invalido' : ''}`}
              data-campo="senhaAtual"
              type="password"
              value={formulario.senhaAtual}
              onChange={(evento) => alterar('senhaAtual', evento.target.value)}
              placeholder="Digite sua senha atual"
              autoComplete="current-password"
              autoFocus
            />
            <ErroCampo mensagem={erros.senhaAtual} />
          </label>

          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">Nova senha *</span>
            <input
              className={`campo${erros.novaSenha ? ' campo--invalido' : ''}`}
              data-campo="novaSenha"
              type="password"
              value={formulario.novaSenha}
              onChange={(evento) => alterar('novaSenha', evento.target.value)}
              placeholder="Mínimo de 6 caracteres, com letra e número"
              autoComplete="new-password"
            />
            <ErroCampo mensagem={erros.novaSenha} />
          </label>

          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">Confirmar nova senha *</span>
            <input
              className={`campo${erros.confirmacao ? ' campo--invalido' : ''}`}
              data-campo="confirmacao"
              type="password"
              value={formulario.confirmacao}
              onChange={(evento) => alterar('confirmacao', evento.target.value)}
              placeholder="Repita a nova senha"
              autoComplete="new-password"
            />
            <ErroCampo mensagem={erros.confirmacao} />
          </label>
        </div>

        <p className="formulario__dica">
          A nova senha deve ter no mínimo 6 caracteres, contendo pelo menos uma letra e um número.
        </p>

        <div className="formulario__acoes">
          <button type="button" className="botao botao--secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="botao botao--primario" disabled={salvando}>
            {salvando ? 'Alterando...' : 'Alterar senha'}
          </button>
        </div>
      </form>
      )}

      {sucesso && (
        <div className="formulario__acoes">
          <button type="button" className="botao botao--primario" onClick={aoFechar}>
            Fechar
          </button>
        </div>
      )}
    </Modal>
  )
}
