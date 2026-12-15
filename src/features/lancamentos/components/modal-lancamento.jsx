import { useState } from 'react'
import { ErroCampo } from '../../../infrastructure/components/erro-campo.jsx'
import { Modal } from '../../../infrastructure/components/modal.jsx'
import { useValidacaoFormulario } from '../../../infrastructure/hooks/use-validacao-formulario.js'
import {
  arredondar,
  calcularValorImposto,
} from '../../../infrastructure/utils/calculo-tributario.js'
import { formatarMoeda } from '../../../infrastructure/utils/formatadores.js'

const ANO_ATUAL = new Date().getFullYear()
const PARCELA_MINIMA = 30
const DESCONTO_COTA_UNICA = 0.1

export function ModalLancamento({
  lancamento,
  imovelIdInicial,
  imoveis,
  impostos,
  aoFechar,
  aoSalvar,
}) {
  const editando = Boolean(lancamento?.id)
  const [formulario, setFormulario] = useState({
    imovelId: lancamento?.imovelId
      ? String(lancamento.imovelId)
      : imovelIdInicial
        ? String(imovelIdInicial)
        : '',
    impostoId: lancamento?.impostoId ? String(lancamento.impostoId) : '',
    quantidadeParcelas: lancamento?.quantidadeBoletos || 1,
    ano: lancamento?.ano ?? ANO_ATUAL,
  })
  const [cotaUnica, setCotaUnica] = useState(false)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const {
    containerRef,
    erros,
    validar: validarCampos,
    limparErro,
  } = useValidacaoFormulario()

  const impostosDoAno = impostos.filter(
    (imposto) => Number(imposto.anoExercicio) === Number(formulario.ano),
  )
  const imovelSelecionado = imoveis.find(
    (imovel) => String(imovel.id) === String(formulario.imovelId),
  )
  const impostoSelecionado = impostosDoAno.find(
    (imposto) => String(imposto.id) === String(formulario.impostoId),
  )
  const valorBase =
    imovelSelecionado && impostoSelecionado
      ? calcularValorImposto(imovelSelecionado, impostoSelecionado)
      : 0
  const valorEstimado = cotaUnica
    ? arredondar(valorBase * (1 - DESCONTO_COTA_UNICA))
    : valorBase
  const quantidadeParcelas = cotaUnica ? 1 : Number(formulario.quantidadeParcelas) || 1
  const valorParcela = valorEstimado / Math.max(1, quantidadeParcelas)
  const parcelaAbaixoDoMinimo =
    !cotaUnica && quantidadeParcelas > 1 && valorEstimado > 0 && valorParcela < PARCELA_MINIMA

  function alterar(campo, valor) {
    limparErro(campo)
    setFormulario((atual) => ({ ...atual, [campo]: valor }))
  }

  function alterarAno(valor) {
    limparErro('ano')
    limparErro('impostoId')
    setFormulario((atual) => {
      const impostoAtual = impostos.find(
        (imposto) => String(imposto.id) === String(atual.impostoId),
      )
      const manterImposto =
        impostoAtual && Number(impostoAtual.anoExercicio) === Number(valor)
      return { ...atual, ano: valor, impostoId: manterImposto ? atual.impostoId : '' }
    })
  }

  function alterarCotaUnica(marcada) {
    limparErro('quantidadeParcelas')
    setCotaUnica(marcada)
    if (marcada) alterar('quantidadeParcelas', 1)
  }

  async function aoEnviar(evento) {
    evento.preventDefault()
    setErro('')

    const parcelas = cotaUnica ? 1 : Number(formulario.quantidadeParcelas)
    const ano = Number(formulario.ano)

    const mensagemValidacao = validarCampos([
      (!Number.isInteger(ano) || ano < 2000) && {
        campo: 'ano',
        mensagem: 'Informe um ano válido',
      },
      !formulario.imovelId && {
        campo: 'imovelId',
        mensagem: 'Selecione um imóvel',
      },
      !formulario.impostoId && {
        campo: 'impostoId',
        mensagem: 'Selecione um imposto do exercício',
      },
      (!Number.isInteger(parcelas) || parcelas < 1 || parcelas > 12) && {
        campo: 'quantidadeParcelas',
        mensagem: 'Use de 1 a 12 parcelas',
      },
      parcelaAbaixoDoMinimo && {
        campo: 'quantidadeParcelas',
        mensagem: `Parcela abaixo do mínimo de ${formatarMoeda(PARCELA_MINIMA)}`,
      },
    ])

    if (mensagemValidacao) {
      setErro(mensagemValidacao)
      return
    }

    setSalvando(true)
    try {
      const dados = {
        imovelId: Number(formulario.imovelId),
        impostoId: Number(formulario.impostoId),
        quantidadeParcelas: parcelas,
      }

      if (editando) {
        dados.id = lancamento.id
      } else {
        dados.ano = ano
        dados.cotaUnica = cotaUnica
      }

      await aoSalvar(dados)
      aoFechar()
    } catch (error) {
      setErro(error.message || 'Não foi possível salvar o lançamento.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Modal
      titulo={editando ? 'Editar lançamento' : 'Novo lançamento'}
      sobretitulo="Lançamento tributário"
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
          <label className="grupo-campo">
            <span className="rotulo">Exercício (ano) *</span>
            <input
              className={`campo${erros.ano ? ' campo--invalido' : ''}`}
              data-campo="ano"
              type="number"
              min="2000"
              step="1"
              value={formulario.ano}
              disabled={editando}
              onChange={(evento) => alterarAno(evento.target.value)}
            />
            <ErroCampo mensagem={erros.ano} />
            {editando && (
              <span className="formulario__dica">
                O exercício não pode ser alterado depois do lançamento.
              </span>
            )}
          </label>

          <label className="grupo-campo">
            <span className="rotulo">Quantidade de parcelas *</span>
            <input
              className={`campo${erros.quantidadeParcelas ? ' campo--invalido' : ''}`}
              data-campo="quantidadeParcelas"
              type="number"
              min="1"
              max="12"
              step="1"
              value={cotaUnica ? 1 : formulario.quantidadeParcelas}
              disabled={cotaUnica}
              onChange={(evento) => alterar('quantidadeParcelas', evento.target.value)}
            />
            <ErroCampo mensagem={erros.quantidadeParcelas} />
          </label>

          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">Imóvel ativo *</span>
            <select
              className={`campo${erros.imovelId ? ' campo--invalido' : ''}`}
              data-campo="imovelId"
              value={formulario.imovelId}
              onChange={(evento) => alterar('imovelId', evento.target.value)}
            >
              <option value="">Selecione um imóvel...</option>
              {imoveis.map((imovel) => (
                <option key={imovel.id} value={imovel.id}>
                  {imovel.inscricaoImobiliaria} · {imovel.contribuinteNome}
                </option>
              ))}
            </select>
            <ErroCampo mensagem={erros.imovelId} />
            {imoveis.length === 0 && (
              <span className="formulario__dica">Nenhum imóvel ativo disponível.</span>
            )}
          </label>

          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">Imposto ativo do exercício *</span>
            <select
              className={`campo${erros.impostoId ? ' campo--invalido' : ''}`}
              data-campo="impostoId"
              value={formulario.impostoId}
              onChange={(evento) => alterar('impostoId', evento.target.value)}
            >
              <option value="">Selecione um imposto...</option>
              {impostosDoAno.map((imposto) => (
                <option key={imposto.id} value={imposto.id}>
                  {imposto.descricao} · {imposto.anoExercicio}
                </option>
              ))}
            </select>
            <ErroCampo mensagem={erros.impostoId} />
            {impostosDoAno.length === 0 && (
              <span className="formulario__dica">
                Nenhum imposto ativo cadastrado para o exercício {formulario.ano}.
              </span>
            )}
          </label>

          {!editando && (
            <label className="opcao-checkbox formulario__campo--largo">
              <input
                type="checkbox"
                checked={cotaUnica}
                onChange={(evento) => alterarCotaUnica(evento.target.checked)}
              />
              <span>
                <strong>Cota Única</strong> (10% de desconto à vista)
              </span>
            </label>
          )}

          <div className="grupo-campo formulario__campo--largo">
            <span className="rotulo">
              {cotaUnica ? 'Valor com desconto de cota única' : 'Valor estimado do lançamento'}
            </span>
            <div className="lancamento-preview">
              <strong>{formatarMoeda(valorEstimado)}</strong>
              <span>
                {imovelSelecionado && impostoSelecionado
                  ? cotaUnica
                    ? '1 parcela à vista com 10% de desconto.'
                    : `${quantidadeParcelas}x de ${formatarMoeda(valorParcela)} (aprox.)`
                  : 'Selecione imóvel e imposto para calcular.'}
              </span>
            </div>
            <span
              className={`formulario__dica${parcelaAbaixoDoMinimo ? ' formulario__dica--erro' : ''}`}
            >
              Piso mínimo de R$ 30,00 por parcela quando parcelado.
            </span>
          </div>
        </div>

        {imovelSelecionado && impostoSelecionado && (
          <div className="lancamento-resumo">
            <div>
              <span>Imóvel</span>
              <strong>{imovelSelecionado.inscricaoImobiliaria}</strong>
            </div>
            <div>
              <span>Valor venal</span>
              <strong>{formatarMoeda(imovelSelecionado.valorVenal)}</strong>
            </div>
            <div>
              <span>Alíquota aplicada</span>
              <strong>
                {Number(imovelSelecionado.areaConstruida) > 0
                  ? impostoSelecionado.aliquotaConstrucao
                  : impostoSelecionado.aliquotaTerreno}
                %
              </strong>
            </div>
          </div>
        )}

        <p className="formulario__dica">
          Ao salvar, o sistema calcula o valor total e gera automaticamente as parcelas do boleto.
          {editando &&
            ' Em lançamentos já emitidos, pode ser necessário inativar e criar um novo lançamento.'}
        </p>

        <div className="formulario__acoes">
          <button type="button" className="botao botao--secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="botao botao--primario" disabled={salvando}>
            {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Gerar lançamento'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
