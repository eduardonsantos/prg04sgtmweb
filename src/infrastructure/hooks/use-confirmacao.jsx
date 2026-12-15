import { useCallback, useState } from 'react'
import { ModalConfirmacao } from '../components/modal-confirmacao.jsx'

/**
 * Abre a confirmação do sistema e resolve com true (Confirmar) ou false (Cancelar).
 *
 *   const { confirmar, elementoConfirmacao } = useConfirmacao()
 *   if (!(await confirmar({ titulo, mensagem }))) return
 */
export function useConfirmacao() {
  const [estado, setEstado] = useState(null)

  const confirmar = useCallback(
    (opcoes) =>
      new Promise((resolver) => {
        setEstado({ ...opcoes, resolver })
      }),
    [],
  )

  const finalizar = useCallback(
    (resultado) => {
      if (!estado) return
      estado.resolver(resultado)
      setEstado(null)
    },
    [estado],
  )

  const elementoConfirmacao = estado ? (
    <ModalConfirmacao
      titulo={estado.titulo}
      mensagem={estado.mensagem}
      detalhe={estado.detalhe}
      rotuloConfirmar={estado.rotuloConfirmar}
      rotuloCancelar={estado.rotuloCancelar}
      variante={estado.variante}
      aoConfirmar={() => finalizar(true)}
      aoFechar={() => finalizar(false)}
    />
  ) : null

  return { confirmar, elementoConfirmacao }
}
