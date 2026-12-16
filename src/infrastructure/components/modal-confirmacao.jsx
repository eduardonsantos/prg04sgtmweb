import { Modal } from './modal.jsx'
import './modal-confirmacao.css'

/**
 * Confirmação padrão do sistema, no lugar do window.confirm nativo.
 */
export function ModalConfirmacao({
  titulo = 'Confirmar ação',
  mensagem,
  detalhe,
  rotuloConfirmar = 'Confirmar',
  rotuloCancelar = 'Cancelar',
  variante = 'perigo',
  aoConfirmar,
  aoFechar,
}) {
  return (
    <Modal titulo={titulo} sobretitulo="Confirmação" aoFechar={aoFechar} largura="compacta">
      <div className="modal-confirmacao__corpo">
        {mensagem && <p className="modal-confirmacao__mensagem">{mensagem}</p>}
        {detalhe && <p className="modal-confirmacao__detalhe">{detalhe}</p>}
      </div>

      <div className="formulario__acoes">
        <button
          type="button"
          className="botao botao--secundario"
          onClick={aoFechar}
          autoFocus
        >
          {rotuloCancelar}
        </button>
        <button
          type="button"
          className={`botao botao--${variante}`}
          onClick={aoConfirmar}
        >
          {rotuloConfirmar}
        </button>
      </div>
    </Modal>
  )
}
