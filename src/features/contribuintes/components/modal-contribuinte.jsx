import { useState } from 'react'
import { ErroCampo } from '../../../infrastructure/components/erro-campo.jsx'
import { Modal } from '../../../infrastructure/components/modal.jsx'
import { useValidacaoFormulario } from '../../../infrastructure/hooks/use-validacao-formulario.js'
import {
  formatarCep,
  formatarCpfCnpj,
  formatarTelefone,
  somenteDigitos,
} from '../../../infrastructure/utils/formatadores.js'

const ENDERECO_INICIAL = {
  logradouro: '',
  numero: '',
  complemento: '',
  bairro: '',
  cidade: 'Central',
  estado: 'BA',
  cep: '',
}

function enderecoDoContribuinte(contribuinte) {
  return {
    ...ENDERECO_INICIAL,
    logradouro: contribuinte?.endereco?.logradouro || '',
    numero: contribuinte?.endereco?.numero || '',
    complemento: contribuinte?.endereco?.complemento || '',
    bairro: contribuinte?.endereco?.bairro || '',
    cidade: contribuinte?.endereco?.cidade || 'Central',
    estado: contribuinte?.endereco?.estado || 'BA',
    cep: formatarCep(contribuinte?.endereco?.cep || ''),
  }
}

export function ModalContribuinte({ contribuinte, aoFechar, aoSalvar }) {
  const editando = Boolean(contribuinte?.id)
  const [formulario, setFormulario] = useState({
    nome: contribuinte?.nome || '',
    cpfCnpj: formatarCpfCnpj(contribuinte?.cpfCnpj || ''),
    telefone: formatarTelefone(contribuinte?.telefone || ''),
    email: contribuinte?.email || '',
    endereco: enderecoDoContribuinte(contribuinte),
  })
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const {
    containerRef,
    erros,
    validar: validarCampos,
    limparErro,
  } = useValidacaoFormulario()

  function alterar(campo, valor) {
    limparErro(campo)
    setFormulario((atual) => ({ ...atual, [campo]: valor }))
  }

  function alterarEndereco(campo, valor) {
    limparErro(`endereco.${campo}`)
    setFormulario((atual) => ({
      ...atual,
      endereco: { ...atual.endereco, [campo]: valor },
    }))
  }

  function validar() {
    const documento = somenteDigitos(formulario.cpfCnpj)

    return validarCampos([
      formulario.nome.trim().length < 3 && {
        campo: 'nome',
        mensagem: 'Informe o nome do contribuinte',
      },
      ![11, 14].includes(documento.length) && {
        campo: 'cpfCnpj',
        mensagem: 'Informe um CPF ou CNPJ válido',
      },
      somenteDigitos(formulario.telefone).length < 10 && {
        campo: 'telefone',
        mensagem: 'Informe o telefone com DDD',
      },
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formulario.email.trim()) && {
        campo: 'email',
        mensagem: 'Informe um e-mail válido',
      },
      !formulario.endereco.logradouro.trim() && {
        campo: 'endereco.logradouro',
        mensagem: 'Informe o logradouro',
      },
      !formulario.endereco.numero.trim() && {
        campo: 'endereco.numero',
        mensagem: 'Informe o número',
      },
      !formulario.endereco.bairro.trim() && {
        campo: 'endereco.bairro',
        mensagem: 'Informe o bairro',
      },
      !formulario.endereco.cidade.trim() && {
        campo: 'endereco.cidade',
        mensagem: 'Informe a cidade',
      },
      formulario.endereco.estado.trim().length !== 2 && {
        campo: 'endereco.estado',
        mensagem: 'Informe a UF com 2 letras',
      },
      somenteDigitos(formulario.endereco.cep).length !== 8 && {
        campo: 'endereco.cep',
        mensagem: 'Informe um CEP com 8 dígitos',
      },
    ])
  }

  async function aoEnviar(evento) {
    evento.preventDefault()
    const mensagemValidacao = validar()
    if (mensagemValidacao) {
      setErro(mensagemValidacao)
      return
    }

    setErro('')
    setSalvando(true)

    try {
      const dados = {
        nome: formulario.nome.trim(),
        cpfCnpj: somenteDigitos(formulario.cpfCnpj),
        telefone: somenteDigitos(formulario.telefone),
        email: formulario.email.trim(),
        endereco: {
          logradouro: formulario.endereco.logradouro.trim(),
          numero: formulario.endereco.numero.trim(),
          complemento: formulario.endereco.complemento.trim(),
          bairro: formulario.endereco.bairro.trim(),
          cidade: formulario.endereco.cidade.trim(),
          estado: formulario.endereco.estado.trim().toUpperCase(),
          cep: somenteDigitos(formulario.endereco.cep),
        },
      }

      if (editando) dados.id = contribuinte.id

      await aoSalvar(dados)
      aoFechar()
    } catch (error) {
      setErro(error.message || 'Não foi possível salvar o contribuinte.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Modal
      titulo={editando ? 'Editar contribuinte' : 'Novo contribuinte'}
      sobretitulo="Cadastro municipal"
      aoFechar={aoFechar}
      largura="ampla"
    >
      {erro && (
        <div className="alerta alerta--erro" role="alert">
          {erro}
        </div>
      )}

      <form className="formulario" onSubmit={aoEnviar} ref={containerRef} noValidate>
        <div className="formulario__grade">
          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">Nome / Razão social *</span>
            <input
              className={`campo${erros.nome ? ' campo--invalido' : ''}`}
              data-campo="nome"
              type="text"
              value={formulario.nome}
              onChange={(evento) => alterar('nome', evento.target.value)}
              placeholder="ex.: Maria das Graças Oliveira"
              maxLength={150}
              autoFocus
            />
            <ErroCampo mensagem={erros.nome} />
          </label>

          <label className="grupo-campo">
            <span className="rotulo">CPF / CNPJ *</span>
            <input
              className={`campo${erros.cpfCnpj ? ' campo--invalido' : ''}`}
              data-campo="cpfCnpj"
              type="text"
              inputMode="numeric"
              value={formulario.cpfCnpj}
              onChange={(evento) => alterar('cpfCnpj', formatarCpfCnpj(evento.target.value))}
              placeholder="000.000.000-00"
              maxLength={18}
            />
            <ErroCampo mensagem={erros.cpfCnpj} />
          </label>

          <label className="grupo-campo">
            <span className="rotulo">Telefone *</span>
            <input
              className={`campo${erros.telefone ? ' campo--invalido' : ''}`}
              data-campo="telefone"
              type="tel"
              inputMode="numeric"
              value={formulario.telefone}
              onChange={(evento) => alterar('telefone', formatarTelefone(evento.target.value))}
              placeholder="(75) 99999-9999"
              maxLength={15}
            />
            <ErroCampo mensagem={erros.telefone} />
          </label>

          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">E-mail *</span>
            <input
              className={`campo${erros.email ? ' campo--invalido' : ''}`}
              data-campo="email"
              type="email"
              value={formulario.email}
              onChange={(evento) => alterar('email', evento.target.value)}
              placeholder="contribuinte@email.com"
              maxLength={150}
            />
            <ErroCampo mensagem={erros.email} />
          </label>
        </div>

        <div className="formulario__secao">
          <span className="formulario__secao-titulo">Endereço</span>
          <div className="formulario__grade">
            <label className="grupo-campo">
              <span className="rotulo">CEP *</span>
              <input
                className={`campo${erros['endereco.cep'] ? ' campo--invalido' : ''}`}
                data-campo="endereco.cep"
                type="text"
                inputMode="numeric"
                value={formulario.endereco.cep}
                onChange={(evento) => alterarEndereco('cep', formatarCep(evento.target.value))}
                placeholder="00000-000"
                maxLength={9}
              />
              <ErroCampo mensagem={erros['endereco.cep']} />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Logradouro *</span>
              <input
                className={`campo${erros['endereco.logradouro'] ? ' campo--invalido' : ''}`}
                data-campo="endereco.logradouro"
                type="text"
                value={formulario.endereco.logradouro}
                onChange={(evento) => alterarEndereco('logradouro', evento.target.value)}
                placeholder="Rua, avenida..."
              />
              <ErroCampo mensagem={erros['endereco.logradouro']} />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Número *</span>
              <input
                className={`campo${erros['endereco.numero'] ? ' campo--invalido' : ''}`}
                data-campo="endereco.numero"
                type="text"
                value={formulario.endereco.numero}
                onChange={(evento) => alterarEndereco('numero', evento.target.value)}
                placeholder="ex.: 45"
              />
              <ErroCampo mensagem={erros['endereco.numero']} />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Complemento</span>
              <input
                className="campo"
                type="text"
                value={formulario.endereco.complemento}
                onChange={(evento) => alterarEndereco('complemento', evento.target.value)}
                placeholder="Casa, loja, apto..."
              />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Bairro *</span>
              <input
                className={`campo${erros['endereco.bairro'] ? ' campo--invalido' : ''}`}
                data-campo="endereco.bairro"
                type="text"
                value={formulario.endereco.bairro}
                onChange={(evento) => alterarEndereco('bairro', evento.target.value)}
                placeholder="ex.: Centro"
              />
              <ErroCampo mensagem={erros['endereco.bairro']} />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Cidade *</span>
              <input
                className={`campo${erros['endereco.cidade'] ? ' campo--invalido' : ''}`}
                data-campo="endereco.cidade"
                type="text"
                value={formulario.endereco.cidade}
                onChange={(evento) => alterarEndereco('cidade', evento.target.value)}
                placeholder="Central"
              />
              <ErroCampo mensagem={erros['endereco.cidade']} />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">UF *</span>
              <input
                className={`campo${erros['endereco.estado'] ? ' campo--invalido' : ''}`}
                data-campo="endereco.estado"
                type="text"
                value={formulario.endereco.estado}
                onChange={(evento) =>
                  alterarEndereco('estado', evento.target.value.toUpperCase().slice(0, 2))
                }
                placeholder="BA"
                maxLength={2}
              />
              <ErroCampo mensagem={erros['endereco.estado']} />
            </label>
          </div>
        </div>

        <p className="formulario__dica">
          CPF/CNPJ e CEP são enviados à API somente com os dígitos. A máscara é aplicada apenas na
          exibição.
        </p>

        <div className="formulario__acoes">
          <button type="button" className="botao botao--secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="botao botao--primario" disabled={salvando}>
            {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Criar contribuinte'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
