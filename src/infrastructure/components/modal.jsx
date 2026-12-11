import { useEffect, useId } from 'react'
import { Icone } from './icone.jsx'
import './modal.css'

export function Modal({
  titulo,
  sobretitulo,
  aoFechar,
  children,
  largura = 'media',
  className = '',
}) {
  const idTitulo = useId()

  useEffect(() => {
    function aoTeclar(evento) {
      if (evento.key === 'Escape') aoFechar()
    }

    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [aoFechar])

  return (
    <div
      className="modal"
      role="presentation"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) aoFechar()
      }}
    >
      <div
        className={`modal__caixa modal__caixa--${largura} ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
      >
        <header className="modal__cabecalho">
          <div>
            {sobretitulo && <span className="modal__sobretitulo">{sobretitulo}</span>}
            <h2 id={idTitulo}>{titulo}</h2>
          </div>
          <button type="button" className="botao-icone" onClick={aoFechar} aria-label="Fechar">
            <Icone nome="fechar" tamanho={18} />
          </button>
        </header>

        <div className="modal__corpo">{children}</div>
      </div>
    </div>
  )
}
