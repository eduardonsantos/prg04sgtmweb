export function Selo({ tom = 'neutro', children }) {
  return <span className={`selo selo--${tom}`}>{children}</span>
}
