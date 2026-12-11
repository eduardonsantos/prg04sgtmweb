import { useState } from 'react'
import { Modal } from '../../../infrastructure/components/modal.jsx'
import {
  formatarCep,
  formatarCpfCnpj,
  formatarMoeda,
  somenteDigitos,
} from '../../../infrastructure/utils/formatadores.js'

const VALOR_M2_TERRENO = 500
const VALOR_M2_CONSTRUCAO = 800

const ENDERECO_INICIAL = {
  logradouro: '',
  numero: '',
  complemento: '',
  bairro: '',
  cidade: 'Central',
  estado: 'BA',
  cep: '',
}

function enderecoDoImovel(imovel) {
  return {
    ...ENDERECO_INICIAL,
    logradouro: imovel?.endereco?.logradouro || '',
    numero: imovel?.endereco?.numero || '',
    complemento: imovel?.endereco?.complemento || '',
    bairro: imovel?.endereco?.bairro || '',
    cidade: imovel?.endereco?.cidade || 'Central',
    estado: imovel?.endereco?.estado || 'BA',
    cep: formatarCep(imovel?.endereco?.cep || ''),
  }
}

export function ModalImovel({
  imovel,
  contribuintes,
  possuiDebitosEmAberto = false,
  podeAlterarContribuinte = true,
  aoFechar,
  aoSalvar,
}) {
  const editando = Boolean(imovel?.id)
  const [formulario, setFormulario] = useState({
    inscricaoImobiliaria: imovel?.inscricaoImobiliaria || '',
    areaTerreno: imovel?.areaTerreno ?? '',
    areaConstruida: imovel?.areaConstruida ?? '',
    valorVenalManual: imovel?.valorVenal ?? '',
    contribuinteId: imovel?.contribuinteId ? String(imovel.contribuinteId) : '',
    endereco: enderecoDoImovel(imovel),
  })
  const [transferirComDebitos, setTransferirComDebitos] = useState(false)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  const areaTerreno = Number(formulario.areaTerreno) || 0
  const areaConstruida = Number(formulario.areaConstruida) || 0
  const valorCalculado = areaTerreno * VALOR_M2_TERRENO + areaConstruida * VALOR_M2_CONSTRUCAO
  const valorManual = Number(formulario.valorVenalManual) || 0
  const valorEfetivo = valorManual > 0 ? valorManual : valorCalculado
  const contribuinteAlterado =
    editando &&
    String(formulario.contribuinteId) !== String(imovel?.contribuinteId ?? '')
  const exibirConfirmacaoDebitos =
    contribuinteAlterado && possuiDebitosEmAberto && podeAlterarContribuinte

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
    if (!formulario.inscricaoImobiliaria.trim()) return 'Informe a inscrição imobiliária.'
    if (!formulario.contribuinteId) return 'Selecione o contribuinte proprietário.'
    if (areaTerreno <= 0) return 'A área do terreno deve ser maior que zero.'
    if (areaConstruida < 0) return 'A área construída não pode ser negativa.'
    if (valorManual <= 0 && valorCalculado <= 0) {
      return 'Informe o valor venal ou ao menos uma área maior que zero.'
    }
    if (!formulario.endereco.logradouro.trim()) return 'Informe o logradouro do imóvel.'
    if (!formulario.endereco.numero.trim()) return 'Informe o número do imóvel.'
    if (!formulario.endereco.bairro.trim()) return 'Informe o bairro do imóvel.'
    if (!formulario.endereco.cidade.trim()) return 'Informe a cidade do imóvel.'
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
        inscricaoImobiliaria: formulario.inscricaoImobiliaria.trim(),
        areaTerreno,
        areaConstruida,
        valorVenal: valorManual > 0 ? valorManual : null,
        contribuinteId: Number(formulario.contribuinteId),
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

      if (editando) dados.id = imovel.id
      if (exibirConfirmacaoDebitos && transferirComDebitos) {
        dados.transferirComDebitos = true
      }

      await aoSalvar(dados)
      aoFechar()
    } catch (error) {
      setErro(error.message || 'Não foi possível salvar o imóvel.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Modal
      titulo={editando ? 'Editar imóvel' : 'Novo imóvel'}
      sobretitulo="Cadastro imobiliário"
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
            <span className="rotulo">Inscrição imobiliária *</span>
            <input
              className="campo"
              type="text"
              value={formulario.inscricaoImobiliaria}
              onChange={(evento) => alterar('inscricaoImobiliaria', evento.target.value)}
              placeholder="ex.: 01.002.003.0001"
              autoFocus
            />
          </label>

          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">Contribuinte proprietário *</span>
            <select
              className="campo"
              value={formulario.contribuinteId}
              onChange={(evento) => alterar('contribuinteId', evento.target.value)}
              disabled={editando && !podeAlterarContribuinte}
            >
              <option value="">Selecione um contribuinte ativo...</option>
              {contribuintes.map((contribuinte) => (
                <option key={contribuinte.id} value={contribuinte.id}>
                  {contribuinte.nome} · {formatarCpfCnpj(contribuinte.cpfCnpj)}
                </option>
              ))}
            </select>
            {editando && !podeAlterarContribuinte && (
              <span className="formulario__dica">
                Somente perfis ADMIN ou FISCAL podem alterar o proprietário do imóvel.
              </span>
            )}
            {contribuintes.length === 0 && (
              <span className="formulario__dica">
                Nenhum contribuinte ativo disponível. Cadastre um contribuinte antes de criar o
                imóvel.
              </span>
            )}
          </label>

          {exibirConfirmacaoDebitos && (
            <div className="confirmacao-debitos formulario__campo--largo">
              <label>
                <input
                  type="checkbox"
                  checked={transferirComDebitos}
                  onChange={(evento) => setTransferirComDebitos(evento.target.checked)}
                />
                <span>
                  Este imóvel possui débitos em aberto. Confirmo a transferência de propriedade
                  mesmo assim.
                </span>
              </label>
              <p className="formulario__dica">
                O back-end exige <code>transferirComDebitos=true</code> quando há boletos em
                aberto para o imóvel.
              </p>
            </div>
          )}

          <label className="grupo-campo">
            <span className="rotulo">Área do terreno (m²) *</span>
            <input
              className="campo"
              type="number"
              min="0.01"
              step="0.01"
              value={formulario.areaTerreno}
              onChange={(evento) => alterar('areaTerreno', evento.target.value)}
              placeholder="0,00"
            />
          </label>

          <label className="grupo-campo">
            <span className="rotulo">Área construída (m²) *</span>
            <input
              className="campo"
              type="number"
              min="0"
              step="0.01"
              value={formulario.areaConstruida}
              onChange={(evento) => alterar('areaConstruida', evento.target.value)}
              placeholder="0,00"
            />
          </label>

          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">Valor venal manual (opcional)</span>
            <input
              className="campo"
              type="number"
              min="0"
              step="0.01"
              value={formulario.valorVenalManual}
              onChange={(evento) => alterar('valorVenalManual', evento.target.value)}
              placeholder="Deixe em branco para o back-end calcular via PGV"
            />
          </label>
        </div>

        <div className="previa-valor" aria-live="polite">
          <div className="previa-valor__linha">
            <span className="previa-valor__rotulo">
              {valorManual > 0 ? 'Valor venal informado' : 'Valor venal estimado (PGV)'}
            </span>
            <strong className="previa-valor__valor">{formatarMoeda(valorEfetivo)}</strong>
          </div>
          <p>
            Cálculo estimado: área do terreno × R$ 500,00 + área construída × R$ 800,00 ={' '}
            {formatarMoeda(valorCalculado)}
          </p>
          {valorManual > 0 ? (
            <span className="previa-valor__manual">
              O valor manual prevalece sobre o cálculo automático.
            </span>
          ) : (
            <span className="previa-valor__manual">
              Sem valor manual, a API calcula o valor venal pelas áreas (PGV por m²).
            </span>
          )}
        </div>

        <div className="formulario__secao">
          <span className="formulario__secao-titulo">Endereço do imóvel</span>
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
          Os campos seguem exatamente o contrato da API: inscricaoImobiliaria, areaTerreno,
          areaConstruida, valorVenal, contribuinteId e endereco.
        </p>

        <div className="formulario__acoes">
          <button type="button" className="botao botao--secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="botao botao--primario" disabled={salvando}>
            {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Criar imóvel'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
