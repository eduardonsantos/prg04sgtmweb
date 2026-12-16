import { clienteHttp } from './cliente-http.js'
import { extrairLista } from './resposta-api.js'

const TAMANHO_PAGINA = 200
const MAXIMO_PAGINAS = 100

/**
 * Busca todas as páginas de um recurso paginado do backend.
 * Usado apenas em agregações do front (painel, relatórios e extrato),
 * sempre sob demanda, para não disparar uma chamada por linha de tabela.
 */
export async function listarTodasAsPaginas(
  caminhoBase,
  { ordenacao, tamanho = TAMANHO_PAGINA, parametrosExtras } = {},
) {
  const acumulado = []
  let pagina = 0
  let totalPaginas = 1

  do {
    const parametros = new URLSearchParams({
      page: String(pagina),
      size: String(tamanho),
    })
    if (ordenacao) parametros.set('sort', ordenacao)
    Object.entries(parametrosExtras || {}).forEach(([chave, valor]) => {
      parametros.set(chave, String(valor))
    })

    const resposta = await clienteHttp.get(
      `${caminhoBase}/findall?${parametros.toString()}`,
    )
    const lista = extrairLista(resposta)
    if (lista.length === 0) break

    acumulado.push(...lista)

    const informado = Number(resposta?.totalPages)
    totalPaginas = Number.isFinite(informado)
      ? Math.min(informado, MAXIMO_PAGINAS)
      : lista.length === tamanho
        ? pagina + 2
        : pagina + 1

    pagina += 1
  } while (pagina < totalPaginas)

  return acumulado
}
