import { Modal } from './modal.jsx'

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
      {mensagem && <p className="modal__nota">{mensagem}</p>}
      {detalhe && <p className="formulario__dica">{detalhe}</p>}

      <div className="formulario__acoes">
        <button type="button" className="botao botao--secundario" onClick={aoFechar}>
          {rotuloCancelar}
        </button>
        <button
          type="button"
          className={`botao botao--${variante}`}
          onClick={aoConfirmar}
          autoFocus
        >
          {rotuloConfirmar}
        </button>
      </div>
    </Modal>
  )
}
