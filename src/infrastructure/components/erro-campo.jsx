export function ErroCampo({ mensagem }) {
  if (!mensagem) return null
  return (
    <span className="campo-erro" role="alert">
      {mensagem}
    </span>
  )
}
