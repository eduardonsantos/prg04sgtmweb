import { useState } from 'react'
import { Modal } from '../../../infrastructure/components/modal.jsx'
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

  function alterar(campo, valor) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }))
  }

  function alterarEndereco(campo, valor) {
    setFormulario((atual) => ({
      ...atual,
      endereco: { ...atual.endereco, [campo]: valor },
    }))
  }

  function validar() {
    const documento = somenteDigitos(formulario.cpfCnpj)

    if (formulario.nome.trim().length < 3) return 'Informe o nome do contribuinte.'
    if (![11, 14].includes(documento.length)) return 'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.'
    if (somenteDigitos(formulario.telefone).length < 10) return 'Informe um telefone com DDD.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formulario.email.trim())) return 'Informe um e-mail válido.'
    if (!formulario.endereco.logradouro.trim()) return 'Informe o logradouro do endereço.'
    if (!formulario.endereco.numero.trim()) return 'Informe o número do endereço.'
    if (!formulario.endereco.bairro.trim()) return 'Informe o bairro do endereço.'
    if (!formulario.endereco.cidade.trim()) return 'Informe a cidade do endereço.'
    if (formulario.endereco.estado.trim().length !== 2) return 'Informe a UF com 2 caracteres.'
    if (somenteDigitos(formulario.endereco.cep).length !== 8) return 'Informe um CEP com 8 dígitos.'
    return ''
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

      <form className="formulario" onSubmit={aoEnviar}>
        <div className="formulario__grade">
          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">Nome / Razão social *</span>
            <input
              className="campo"
              type="text"
              value={formulario.nome}
              onChange={(evento) => alterar('nome', evento.target.value)}
              placeholder="ex.: Maria das Graças Oliveira"
              maxLength={150}
              autoFocus
            />
          </label>

          <label className="grupo-campo">
            <span className="rotulo">CPF / CNPJ *</span>
            <input
              className="campo"
              type="text"
              inputMode="numeric"
              value={formulario.cpfCnpj}
              onChange={(evento) => alterar('cpfCnpj', formatarCpfCnpj(evento.target.value))}
              placeholder="000.000.000-00"
              maxLength={18}
            />
          </label>

          <label className="grupo-campo">
            <span className="rotulo">Telefone *</span>
            <input
              className="campo"
              type="tel"
              inputMode="numeric"
              value={formulario.telefone}
              onChange={(evento) => alterar('telefone', formatarTelefone(evento.target.value))}
              placeholder="(75) 99999-9999"
              maxLength={15}
            />
          </label>

          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">E-mail *</span>
            <input
              className="campo"
              type="email"
              value={formulario.email}
              onChange={(evento) => alterar('email', evento.target.value)}
              placeholder="contribuinte@email.com"
              maxLength={150}
            />
          </label>
        </div>

        <div className="formulario__secao">
          <span className="formulario__secao-titulo">Endereço</span>
          <div className="formulario__grade">
            <label className="grupo-campo">
              <span className="rotulo">CEP *</span>
              <input
                className="campo"
                type="text"
                inputMode="numeric"
                value={formulario.endereco.cep}
                onChange={(evento) => alterarEndereco('cep', formatarCep(evento.target.value))}
                placeholder="00000-000"
                maxLength={9}
              />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Logradouro *</span>
              <input
                className="campo"
                type="text"
                value={formulario.endereco.logradouro}
                onChange={(evento) => alterarEndereco('logradouro', evento.target.value)}
                placeholder="Rua, avenida..."
              />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Número *</span>
              <input
                className="campo"
                type="text"
                value={formulario.endereco.numero}
                onChange={(evento) => alterarEndereco('numero', evento.target.value)}
                placeholder="ex.: 45"
              />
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
                className="campo"
                type="text"
                value={formulario.endereco.bairro}
                onChange={(evento) => alterarEndereco('bairro', evento.target.value)}
                placeholder="ex.: Centro"
              />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Cidade *</span>
              <input
                className="campo"
                type="text"
                value={formulario.endereco.cidade}
                onChange={(evento) => alterarEndereco('cidade', evento.target.value)}
                placeholder="Central"
              />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">UF *</span>
              <input
                className="campo"
                type="text"
                value={formulario.endereco.estado}
                onChange={(evento) =>
                  alterarEndereco('estado', evento.target.value.toUpperCase().slice(0, 2))
                }
                placeholder="BA"
                maxLength={2}
              />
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
