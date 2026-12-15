import { normalizarTexto } from './texto.js'

export function tomDoStatus(valor) {
  const palavras = normalizarTexto(valor).split(/[^a-z]+/).filter(Boolean)

  if (palavras.some((palavra) => ['pago', 'quitado', 'ativo', 'confirmado', 'concluido', 'disponivel'].includes(palavra))) {
    return 'pago'
  }
  if (palavras.some((palavra) => ['vencido', 'cancelado', 'inativo', 'estornado', 'bloqueado'].includes(palavra))) {
    return 'vencido'
  }
  if (palavras.some((palavra) => ['pendente', 'aberto', 'emitido', 'aguardando', 'analise'].includes(palavra))) {
    return 'pendente'
  }
  if (palavras.some((palavra) => ['isento', 'administrativo', 'informativo'].includes(palavra))) {
    return 'info'
  }
  return 'neutro'
}
