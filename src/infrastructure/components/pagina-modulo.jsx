import { useMemo, useState } from 'react'
import { CelulaTabela } from './celula-tabela.jsx'
import { Icone } from './icone.jsx'
import { normalizarTexto } from '../utils/texto.js'
import './pagina-modulo.css'

/**
 * Estrutura-base das telas do SGTM: trilha, cabeçalho da página,
 * barra de filtros fiscais e área de conteúdo.
 */
export function PaginaModulo({
  titulo,
  descricao,
  icone,
  rotuloNovo = 'Novo cadastro',
  colunas = [],
  linhas = [],
  filtros = [],
  placeholderBusca,
  aviso,
  avisoRegistros,
  alerta,
  resumo,
  aoNovo,
  acaoCabecalho,
  ferramentas,
  conteudo,
  trilha,
  aoFiltrar,
  children,
}) {
  const [busca, setBusca] = useState('')
  const [valoresFiltro, setValoresFiltro] = useState({})
  const [mensagem, setMensagem] = useState('')

  const linhasFiltradas = useMemo(() => {
    const termo = normalizarTexto(busca.trim())

    return linhas.filter((linha) => {
      const combinaBusca =
        !termo ||
        Object.values(linha).some((valor) => normalizarTexto(valor).includes(termo))

      const combinaFiltros = filtros.every((filtro) => {
        const selecionado = valoresFiltro[filtro.id]
        return !selecionado || String(linha[filtro.id]) === selecionado
      })

      return combinaBusca && combinaFiltros
    })
  }, [busca, linhas, filtros, valoresFiltro])

  const temFiltrosAtivos = Boolean(busca) || Object.values(valoresFiltro).some(Boolean)
  const caminho = trilha?.length ? trilha : ['Início', titulo]

  function limparFiltros() {
    setBusca('')
    setValoresFiltro({})
  }

  return (
    <section className="modulo">
      <nav className="trilha-pagina" aria-label="Você está em">
        {caminho.map((item, indice) => (
          <span key={`${item}-${indice}`} className="trilha-pagina__item">
            {indice > 0 && (
              <span className="trilha-pagina__separador" aria-hidden="true">
                &gt;
              </span>
            )}
            {indice === caminho.length - 1 ? <strong>{item}</strong> : <span>{item}</span>}
          </span>
        ))}
      </nav>

      <header className="modulo__cabecalho">
        <div className="modulo__identidade">
          {icone && (
            <span className="modulo__icone">
              <Icone nome={icone} tamanho={22} />
            </span>
          )}
          <div>
            <div className="modulo__titulo-linha">
              <h1>{titulo}</h1>
              {resumo && <div className="modulo__resumo">{resumo}</div>}
            </div>
            <p>{descricao}</p>
          </div>
        </div>

        {acaoCabecalho !== undefined ? (
          acaoCabecalho ? <div className="modulo__acao">{acaoCabecalho}</div> : null
        ) : (
          <button
            type="button"
            className="botao botao--primario modulo__acao-principal"
            onClick={() => {
              if (aoNovo) {
                aoNovo()
                return
              }
              setMensagem(
                `O formulário de cadastro de ${titulo.toLowerCase()} será habilitado na próxima etapa da integração com a API.`,
              )
            }}
          >
            <Icone nome="mais" tamanho={17} />
            {rotuloNovo}
          </button>
        )}
      </header>

      {alerta}

      {mensagem && (
        <div className="alerta alerta--info modulo__mensagem" role="status">
          <Icone nome="info" tamanho={16} />
          <span>{mensagem}</span>
          <button
            type="button"
            className="modulo__mensagem-fechar"
            onClick={() => setMensagem('')}
            aria-label="Fechar aviso"
          >
            <Icone nome="fechar" tamanho={15} />
          </button>
        </div>
      )}

      <div className="modulo__ferramentas">
        {ferramentas ?? (
          <>
            <label className="modulo__busca">
              <Icone nome="busca" tamanho={17} />
              <input
                type="search"
                value={busca}
                onChange={(evento) => setBusca(evento.target.value)}
                placeholder={placeholderBusca || `Buscar em ${titulo.toLowerCase()}...`}
                aria-label={`Buscar em ${titulo}`}
              />
            </label>

            {filtros.map((filtro) => (
              <label key={filtro.id} className="modulo__filtro">
                <span className="sr-only">{filtro.rotulo}</span>
                <select
                  className="campo"
                  value={valoresFiltro[filtro.id] || ''}
                  onChange={(evento) =>
                    setValoresFiltro((atuais) => ({ ...atuais, [filtro.id]: evento.target.value }))
                  }
                >
                  <option value="">{filtro.rotulo}: todos</option>
                  {filtro.opcoes.map((opcao) => (
                    <option key={opcao} value={opcao}>
                      {opcao}
                    </option>
                  ))}
                </select>
              </label>
            ))}

            <button type="button" className="botao botao--primario" onClick={aoFiltrar}>
              <Icone nome="filtro" tamanho={15} />
              Filtrar
            </button>
            <button
              type="button"
              className="botao botao--secundario"
              onClick={limparFiltros}
              disabled={!temFiltrosAtivos}
            >
              <Icone nome="fechar" tamanho={15} />
              Limpar
            </button>

            <span className="modulo__contagem">
              <strong>{linhasFiltradas.length}</strong> registro(s)
            </span>
          </>
        )}
      </div>

      {avisoRegistros && (
        <p className="modulo__aviso-registros">
          <Icone nome="info" tamanho={13} />
          <span>{avisoRegistros}</span>
        </p>
      )}

      {conteudo ?? (
        <div className="modulo__tabela-wrapper">
          <table className="modulo__tabela">
            <thead>
              <tr>
                {colunas.map((coluna) => (
                  <th key={coluna.chave} scope="col">
                    {coluna.rotulo}
                  </th>
                ))}
                <th scope="col" className="modulo__acoes-coluna">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody>
              {linhasFiltradas.map((linha, indice) => (
                <tr key={linha.id ?? indice}>
                  {colunas.map((coluna) => (
                    <td key={coluna.chave}>
                      <CelulaTabela linha={linha} coluna={coluna} />
                    </td>
                  ))}
                  <td className="modulo__acoes-coluna">
                    <button
                      type="button"
                      className="botao-tabela"
                      title="Abrir registro"
                      aria-label="Abrir registro"
                      onClick={() =>
                        setMensagem(
                          `A edição de "${linha.nome || linha.descricao || linha.codigo || linha.id}" será conectada à API na próxima etapa.`,
                        )
                      }
                    >
                      <Icone nome="lapis" tamanho={14} />
                      Detalhar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {linhasFiltradas.length === 0 && (
            <div className="modulo__vazio">
              <span className="modulo__vazio-icone">
                <Icone nome="busca" tamanho={24} />
              </span>
              <p>Nenhum registro encontrado com os filtros atuais.</p>
              {temFiltrosAtivos && (
                <button type="button" className="botao botao--secundario" onClick={limparFiltros}>
                  Limpar busca e filtros
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {aviso && (
        <p className="modulo__aviso">
          <Icone nome="info" tamanho={14} />
          <span>{aviso}</span>
        </p>
      )}

      {children}
    </section>
  )
}
