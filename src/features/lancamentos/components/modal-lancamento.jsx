import { useState } from 'react'
import { Modal } from '../../../infrastructure/components/modal.jsx'
import { calcularValorImposto } from '../../../infrastructure/utils/calculo-tributario.js'
import { formatarMoeda } from '../../../infrastructure/utils/formatadores.js'

export function ModalLancamento({ lancamento, imoveis, impostos, aoFechar, aoSalvar }) {
  const editando = Boolean(lancamento?.id)
  const [formulario, setFormulario] = useState({
    imovelId: lancamento?.imovelId ? String(lancamento.imovelId) : '',
    impostoId: lancamento?.impostoId ? String(lancamento.impostoId) : '',
    quantidadeParcelas: lancamento?.quantidadeBoletos || 1,
  })
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  const imovelSelecionado = imoveis.find(
    (imovel) => String(imovel.id) === String(formulario.imovelId),
  )
  const impostoSelecionado = impostos.find(
    (imposto) => String(imposto.id) === String(formulario.impostoId),
  )
  const valorEstimado =
    imovelSelecionado && impostoSelecionado
      ? calcularValorImposto(imovelSelecionado, impostoSelecionado)
      : 0

  function alterar(campo, valor) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }))
  }

  async function aoEnviar(evento) {
    evento.preventDefault()
    setErro('')

    const parcelas = Number(formulario.quantidadeParcelas)
    if (!formulario.imovelId) {
      setErro('Selecione um imóvel ativo.')
      return
    }
    if (!formulario.impostoId) {
      setErro('Selecione um imposto ativo do exercício corrente.')
      return
    }
    if (!Number.isInteger(parcelas) || parcelas < 1 || parcelas > 12) {
      setErro('A quantidade de parcelas deve ser entre 1 e 12.')
      return
    }

    setSalvando(true)
    try {
      const dados = {
        imovelId: Number(formulario.imovelId),
        impostoId: Number(formulario.impostoId),
        quantidadeParcelas: parcelas,
      }
      if (editando) dados.id = lancamento.id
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

      <form className="formulario" onSubmit={aoEnviar}>
        <div className="formulario__grade">
          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">Imóvel ativo *</span>
            <select
              className="campo"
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
            {imoveis.length === 0 && (
              <span className="formulario__dica">Nenhum imóvel ativo disponível.</span>
            )}
          </label>

          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">Imposto ativo do exercício *</span>
            <select
              className="campo"
              value={formulario.impostoId}
              onChange={(evento) => alterar('impostoId', evento.target.value)}
            >
              <option value="">Selecione um imposto...</option>
              {impostos.map((imposto) => (
                <option key={imposto.id} value={imposto.id}>
                  {imposto.descricao} · {imposto.anoExercicio}
                </option>
              ))}
            </select>
            {impostos.length === 0 && (
              <span className="formulario__dica">
                Nenhum imposto ativo do exercício corrente disponível.
              </span>
            )}
          </label>

          <label className="grupo-campo">
            <span className="rotulo">Quantidade de parcelas *</span>
            <input
              className="campo"
              type="number"
              min="1"
              max="12"
              step="1"
              value={formulario.quantidadeParcelas}
              onChange={(evento) => alterar('quantidadeParcelas', evento.target.value)}
            />
          </label>

          <div className="grupo-campo">
            <span className="rotulo">Valor estimado do lançamento</span>
            <div className="lancamento-preview">
              <strong>{formatarMoeda(valorEstimado)}</strong>
              <span>
                {imovelSelecionado && impostoSelecionado
                  ? `${formulario.quantidadeParcelas}x de ${formatarMoeda(
                      valorEstimado / Math.max(1, Number(formulario.quantidadeParcelas) || 1),
                    )} (aprox.)`
                  : 'Selecione imóvel e imposto para calcular.'}
              </span>
            </div>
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
          Ao salvar, o SGTM calcula o valor total e gera automaticamente as parcelas do boleto.
          {editando &&
            ' Em lançamentos já emitidos, a API pode exigir a inativação e a criação de um novo lançamento.'}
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
