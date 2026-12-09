/**
 * Brasão ilustrativo do SGTM, inspirado na identidade de Central-BA.
 * Usa a paleta institucional (azul cobalto, dourado, verde e branco).
 */
export function Brasao({ tamanho = 44, className = '' }) {
  return (
    <svg
      className={`brasao ${className}`.trim()}
      width={tamanho}
      height={(tamanho * 92) / 80}
      viewBox="0 0 80 92"
      role="img"
      aria-label="Brasão de Central, Bahia"
    >
      <path
        d="M40 3 74 14v32c0 22-14 36-34 43C20 82 6 68 6 46V14Z"
        fill="#07356E"
        stroke="#D97706"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M40 10 67 19v27c0 18-11 30-27 37C24 76 13 64 13 46V19Z" fill="#FFFFFF" />
      <path d="M13 19 40 10l27 9v14H13Z" fill="#0B4F9F" />

      <g stroke="#D97706" strokeWidth="2" strokeLinecap="round">
        <path d="M40 12.5v4" />
        <path d="M40 31v4" />
        <path d="M28.5 23.5h4" />
        <path d="M47.5 23.5h4" />
        <path d="m31.8 15.3 2.8 2.8" />
        <path d="m45.4 28.9 2.8 2.8" />
        <path d="m48.2 15.3-2.8 2.8" />
        <path d="m34.6 28.9-2.8 2.8" />
      </g>
      <circle cx="40" cy="23.5" r="6.2" fill="#D97706" />

      <path d="M20 60V51h8v9" fill="#0B4F9F" opacity="0.85" />
      <path d="M52 60V51h8v9" fill="#0B4F9F" opacity="0.85" />
      <path d="M30 60V45l10-7 10 7v15Z" fill="#0B4F9F" />
      <path d="M37 60V51h6v9" fill="#FFFFFF" />
      <path d="M33 47.5h4M43 47.5h4" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />

      <path
        d="M13 58c9-4 18-4 27 0s18 4 27 0V46c0 18-11 30-27 37C24 76 13 64 13 46Z"
        fill="#15803D"
      />
      <path
        d="M13 70c9-4 18-4 27 0s18 4 27 0V46c0 18-11 30-27 37C24 76 13 64 13 46Z"
        fill="#0B4F9F"
        opacity="0.92"
      />
      <path d="M13 58c9-4 18-4 27 0s18 4 27 0" fill="none" stroke="#FFFFFF" strokeWidth="1.6" opacity="0.65" />
    </svg>
  )
}
