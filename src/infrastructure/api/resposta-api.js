export function extrairLista(dados) {
  if (Array.isArray(dados)) return dados
  if (dados && Array.isArray(dados.content)) return dados.content
  return []
}
