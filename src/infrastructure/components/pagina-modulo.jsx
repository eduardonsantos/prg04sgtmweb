import { useMemo, useState } from 'react'
import { Icone } from './icone.jsx'
import { Selo } from './selo.jsx'
import { formatarData, formatarMoeda, formatarNumero } from '../utils/formatadores.js'
import { normalizarTexto } from '../utils/texto.js'
import './pagina-modulo.css'

function tomDoStatus(valor) {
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

function renderizarValor(linha, coluna) {
  const bruto = linha[coluna.chave]

  if (coluna.renderizar) return coluna.renderizar(linha)

  switch (coluna.tipo) {
    case 'moeda':
      return formatarMoeda(bruto)
    case 'data':
      return formatarData(bruto)
    case 'numero':
      return formatarNumero(bruto)
    case 'status':
      return <Selo tom={tomDoStatus(bruto)}>{bruto}</Selo>
    case 'destaque':
      return <strong className="tabela__destaque">{bruto}</strong>
    case 'documento':
      return <span className="tabela__documento">{bruto}</span>
    default:
      return bruto ?? '—'
  }
}

/**
 * Página-base dos módulos de cadastro.
 * Entrega cabeçalho, busca, filtros, tabela e ação de novo cadastro já estruturados,
 * pronta para receber os formulários e a integração com a API.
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
  alerta,
  aoNovo,
  acaoCabecalho,
  ferramentas,
  conteudo,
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

  function limparFiltros() {
    setBusca('')
    setValoresFiltro({})
  }

  return (
    <section className="modulo">
      <header className="modulo__cabecalho">
        <div className="modulo__identidade">
          <span className="modulo__icone">
            <Icone nome={icone} tamanho={24} />
          </span>
          <div>
            <h1>{titulo}</h1>
            <p>{descricao}</p>
          </div>
        </div>
        {acaoCabecalho !== undefined ? (
          acaoCabecalho
        ) : (
          <button
            type="button"
            className="botao botao--primario"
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
            <Icone nome="mais" tamanho={18} />
            {rotuloNovo}
          </button>
        )}
      </header>

      {alerta}

      {mensagem && (
        <div className="alerta alerta--info modulo__mensagem" role="status">
          <Icone nome="info" tamanho={18} />
          <span>{mensagem}</span>
          <button
            type="button"
            className="modulo__mensagem-fechar"
            onClick={() => setMensagem('')}
            aria-label="Fechar aviso"
          >
            <Icone nome="fechar" tamanho={16} />
          </button>
        </div>
      )}

      <div className="modulo__ferramentas">
        {ferramentas ?? (
          <>
            <label className="modulo__busca">
              <Icone nome="busca" tamanho={18} />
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

            <span className="modulo__contagem">
              <strong>{linhasFiltradas.length}</strong> registro(s)
            </span>
          </>
        )}
      </div>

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
                    <td key={coluna.chave}>{renderizarValor(linha, coluna)}</td>
                  ))}
                  <td className="modulo__acoes-coluna">
                    <button
                      type="button"
                      className="botao-icone"
                      title="Abrir registro"
                      aria-label="Abrir registro"
                      onClick={() =>
                        setMensagem(
                          `A edição de "${linha.nome || linha.descricao || linha.codigo || linha.id}" será conectada à API na próxima etapa.`,
                        )
                      }
                    >
                      <Icone nome="lapis" tamanho={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {linhasFiltradas.length === 0 && (
            <div className="modulo__vazio">
              <span className="modulo__vazio-icone">
                <Icone nome="busca" tamanho={26} />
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
          <Icone nome="info" tamanho={16} />
          <span>{aviso}</span>
        </p>
      )}

      {children}
    </section>
  )
}
