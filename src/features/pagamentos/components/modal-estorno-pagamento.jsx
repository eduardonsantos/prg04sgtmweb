import { useState } from 'react'
import { Modal } from '../../../infrastructure/components/modal.jsx'
import { formatarData, formatarMoeda } from '../../../infrastructure/utils/formatadores.js'

export function ModalEstornoPagamento({ pagamento, aoFechar, aoEstornar }) {
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  async function aoEnviar(evento) {
    evento.preventDefault()
    setErro('')

    if (motivo.trim().length < 5) {
      setErro('Informe o motivo do estorno com pelo menos 5 caracteres.')
      return
    }

    setSalvando(true)
    try {
      await aoEstornar(pagamento.id, motivo.trim())
      aoFechar()
    } catch (error) {
      setErro(error.message || 'Não foi possível estornar o pagamento.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Modal
      titulo="Estornar pagamento"
      sobretitulo={`Recibo #${pagamento.id}`}
      aoFechar={aoFechar}
      largura="compacta"
    >
      {erro && (
        <div className="alerta alerta--erro" role="alert">
          {erro}
        </div>
      )}

      <div className="estorno-resumo">
        <div>
          <span>Boleto</span>
          <strong>#{pagamento.boletoId ?? '—'}</strong>
        </div>
        <div>
          <span>Valor pago</span>
          <strong>{formatarMoeda(pagamento.valorPago)}</strong>
        </div>
        <div>
          <span>Data do pagamento</span>
          <strong>{formatarData(pagamento.dataPagamento)}</strong>
        </div>
      </div>

      <form className="formulario" onSubmit={aoEnviar}>
        <label className="grupo-campo">
          <span className="rotulo">Motivo do estorno *</span>
          <textarea
            className="campo"
            rows={3}
            value={motivo}
            onChange={(evento) => setMotivo(evento.target.value)}
            placeholder="Descreva o motivo do estorno (mínimo 5 caracteres)"
            autoFocus
          />
        </label>

        <p className="formulario__dica">
          O motivo será registrado junto com o seu nome e a data/hora do estorno. O boleto
          vinculado será reaberto como PENDENTE ou VENCIDO.
        </p>

        <div className="formulario__acoes">
          <button type="button" className="botao botao--secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="botao botao--perigo" disabled={salvando}>
            {salvando ? 'Estornando...' : 'Confirmar estorno'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
