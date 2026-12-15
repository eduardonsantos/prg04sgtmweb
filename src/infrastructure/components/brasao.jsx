import brasaoCentral from '../../assets/brasao-central.png'

/**
 * Brasão oficial de Central-BA.
 * A imagem PNG tem fundo transparente, então é exibida diretamente,
 * sem o emblema branco usado anteriormente.
 */
export function Brasao({ tamanho = 44, className = '' }) {
  return (
    <img
      className={`brasao ${className}`.trim()}
      src={brasaoCentral}
      alt="Brasão de Central, Bahia"
      width={tamanho}
      height={tamanho}
      style={{ display: 'block', objectFit: 'contain', flexShrink: 0 }}
    />
  )
}
