import { dataParaIso } from './datas.js'

function escaparCelula(valor) {
  const texto = valor === null || valor === undefined ? '' : String(valor)
  // Aspas sempre presentes: protege ;, quebras de linha e aspas internas.
  return `"${texto.replace(/"/g, '""')}"`
}

function valorDaColuna(coluna, linha) {
  if (typeof coluna === 'string') return linha[coluna]
  if (typeof coluna.valor === 'function') return coluna.valor(linha)
  if (coluna.chave) return linha[coluna.chave]
  return ''
}

function rotuloDaColuna(coluna) {
  if (typeof coluna === 'string') return coluna
  return coluna.rotulo || coluna.chave || ''
}

/**
 * Gera e baixa um CSV UTF-8 (BOM) separado por ;.
 *
 * colunas: ['Nome', 'CPF'] ou [{ rotulo: 'Nome', valor: (linha) => linha.nome }]
 */
export function exportarParaCsv(nomeArquivo, colunas, linhas) {
  if (typeof document === 'undefined') return

  const listaColunas = Array.isArray(colunas) ? colunas : []
  const listaLinhas = Array.isArray(linhas) ? linhas : []

  const cabecalho = listaColunas.map((coluna) => escaparCelula(rotuloDaColuna(coluna))).join(';')
  const corpo = listaLinhas.map((linha) =>
    listaColunas.map((coluna) => escaparCelula(valorDaColuna(coluna, linha))).join(';'),
  )

  const conteudo = `\uFEFF${[cabecalho, ...corpo].join('\r\n')}`
  const blob = new Blob([conteudo], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = `${nomeArquivo}-sgtm-${dataParaIso(new Date())}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
