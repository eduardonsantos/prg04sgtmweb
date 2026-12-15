import { useCallback, useRef, useState } from 'react'

/**
 * Validação de formulários com destaque por campo.
 *
 * Uso:
 *   const { containerRef, erros, validar, limparErro } = useValidacaoFormulario()
 *
 * Cada campo com erro deve ter `data-campo="chave"` no elemento focável,
 * a classe `campo--invalido` e renderizar <ErroCampo mensagem={erros.chave} />.
 */
export function useValidacaoFormulario() {
  const containerRef = useRef(null)
  const [erros, setErros] = useState({})

  const limparErro = useCallback((campo) => {
    setErros((atuais) => {
      if (!atuais[campo]) return atuais
      const proximos = { ...atuais }
      delete proximos[campo]
      return proximos
    })
  }, [])

  const limparErros = useCallback(() => setErros({}), [])

  const focarCampo = useCallback((campo) => {
    const elemento = containerRef.current?.querySelector(`[data-campo="${campo}"]`)
    if (!elemento) return
    elemento.scrollIntoView({ behavior: 'smooth', block: 'center' })
    elemento.focus({ preventScroll: true })
  }, [])

  const marcarErro = useCallback(
    (campo, mensagem) => {
      if (!campo) return
      setErros((atuais) => ({ ...atuais, [campo]: mensagem || 'Verifique este campo' }))
      requestAnimationFrame(() => focarCampo(campo))
    },
    [focarCampo],
  )

  /**
   * Recebe uma lista ordenada de regras no formato { campo, mensagem } (ou
   * valores falsy, para regras condicionais). Retorna a mensagem do primeiro
   * campo inválido ou string vazia quando tudo está válido.
   */
  const validar = useCallback(
    (regras) => {
      const proximos = {}
      regras.filter(Boolean).forEach(({ campo, mensagem }) => {
        if (campo && !proximos[campo]) proximos[campo] = mensagem
      })

      setErros(proximos)

      const primeiroCampo = Object.keys(proximos)[0]
      if (!primeiroCampo) return ''

      // Aguarda o render do destaque antes de rolar e focar.
      requestAnimationFrame(() => focarCampo(primeiroCampo))
      return proximos[primeiroCampo]
    },
    [focarCampo],
  )

  return { containerRef, erros, validar, marcarErro, limparErro, limparErros }
}
