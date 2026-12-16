import { CelulaTabela } from './celula-tabela.jsx'
import { Icone } from './icone.jsx'
import './tabela-fiscal.css'

/**
 * Tabela fiscal responsiva: tabela densa no desktop e cards empilhados no mobile.
 * As ações são declaradas por linha para manter rótulos e ícones explícitos.
 */
export function TabelaFiscal({
  colunas = [],
  linhas = [],
  acoes,
  classeAcoes = '',
  tituloCard,
  carregando = false,
  mensagemVazia = 'Nenhum registro encontrado.',
  iconeVazio = 'documento',
}) {
  function obterAcoes(linha) {
    const lista = typeof acoes === 'function' ? acoes(linha) : acoes
    return (lista || []).filter((acao) => !acao.ocultar)
  }

  function obterTitulo(linha) {
    if (tituloCard) return tituloCard(linha)
    if (!colunas[0]) return `Registro #${linha.id}`
    return <CelulaTabela linha={linha} coluna={colunas[0]} />
  }

  function renderizarAcao(acao, indice) {
    if (acao.elemento) {
      return (
        <div className="tabela-fiscal__acao-personalizada" key={`elemento-${indice}`}>
          {acao.elemento}
        </div>
      )
    }

    return (
      <button
        key={`acao-${indice}`}
        type="button"
        className={`botao-tabela botao-tabela--${acao.variante || 'secundario'}`}
        onClick={acao.onClick}
        disabled={acao.desabilitado}
        title={acao.titulo || acao.rotulo}
        aria-label={acao.rotulo}
      >
        {acao.icone && <Icone nome={acao.icone} tamanho={14} />}
        <span>{acao.rotulo}</span>
      </button>
    )
  }

  if (carregando) {
    return (
      <div className="modulo__tabela-wrapper">
        <div className="modulo__vazio">
          <p>Carregando registros...</p>
        </div>
      </div>
    )
  }

  if (linhas.length === 0) {
    return (
      <div className="modulo__tabela-wrapper">
        <div className="modulo__vazio">
          <span className="modulo__vazio-icone">
            <Icone nome={iconeVazio} tamanho={24} />
          </span>
          <p>{mensagemVazia}</p>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="tabela-fiscal-desktop modulo__tabela-wrapper">
        <table className="modulo__tabela">
          <thead>
            <tr>
              {colunas.map((coluna) => (
                <th key={coluna.chave} scope="col" className={coluna.classe}>
                  {coluna.rotulo}
                </th>
              ))}
              <th scope="col" className="modulo__acoes-coluna">
                Ações
              </th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((linha) => (
              <tr key={linha.id}>
                {colunas.map((coluna) => (
                  <td key={coluna.chave} className={coluna.classe}>
                    <CelulaTabela linha={linha} coluna={coluna} />
                  </td>
                ))}
                <td className="modulo__acoes-coluna">
                  <div className={`acoes-tabela ${classeAcoes}`.trim()}>
                    {obterAcoes(linha).map((acao, indice) =>
                      renderizarAcao(acao, indice),
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="tabela-fiscal-mobile">
        {linhas.map((linha) => {
          const listaAcoes = obterAcoes(linha)
          const colunasMeta = colunas.slice(1)

          return (
            <article className="card-fiscal" key={linha.id}>
              <header className="card-fiscal__cabecalho">
                <div className="card-fiscal__titulo">{obterTitulo(linha)}</div>
                {listaAcoes.length > 0 && (
                  <span className="card-fiscal__contador">
                    {listaAcoes.length} ação(ões)
                  </span>
                )}
              </header>

              {colunasMeta.length > 0 && (
                <dl className="card-fiscal__meta">
                  {colunasMeta.map((coluna) => (
                    <div key={coluna.chave}>
                      <dt>{coluna.rotulo}</dt>
                      <dd>
                        <CelulaTabela linha={linha} coluna={coluna} />
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              {listaAcoes.length > 0 && (
                <footer className="card-fiscal__acoes">
                  {listaAcoes.map((acao, indice) =>
                    renderizarAcao(acao, indice),
                  )}
                </footer>
              )}
            </article>
          )
        })}
      </div>
    </>
  )
}
