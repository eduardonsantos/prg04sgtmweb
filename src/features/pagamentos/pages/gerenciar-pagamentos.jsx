import { useEffect, useMemo, useState } from 'react'
import { useAutenticacao } from '../../../infrastructure/auth/use-autenticacao.js'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'
import { Selo } from '../../../infrastructure/components/selo.jsx'
import { formatarData, formatarMoeda } from '../../../infrastructure/utils/formatadores.js'
import { normalizarTexto } from '../../../infrastructure/utils/texto.js'
import { listarBoletos } from '../../boletos/services/boleto-service.js'
import { listarLancamentos } from '../../lancamentos/services/lancamento-service.js'
import { estornarPagamento, listarPagamentos } from '../services/pagamento-service.js'
import '../styles/pagamentos.css'

function estaEstornado(pagamento) {
  return pagamento.ativo === false || pagamento.status === 'ESTORNADO'
}

export function GerenciarPagamentos() {
  const { sessao } = useAutenticacao()
  const podeEstornar = ['ADMIN', 'FISCAL'].includes(sessao?.nivelAcesso)

  const [pagamentos, setPagamentos] = useState([])
  const [boletos, setBoletos] = useState([])
  const [lancamentos, setLancamentos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [buscaInscricao, setBuscaInscricao] = useState('')
  const [operadorFiltro, setOperadorFiltro] = useState('')
  const [buscaBoleto, setBuscaBoleto] = useState('')
  const [statusFiltro, setStatusFiltro] = useState('TODOS')
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    let ativo = true

    Promise.allSettled([listarPagamentos(), listarBoletos(), listarLancamentos()]).then(
      ([resultadoPagamentos, resultadoBoletos, resultadoLancamentos]) => {
        if (!ativo) return

        if (resultadoPagamentos.status === 'fulfilled') {
          setPagamentos(
            Array.isArray(resultadoPagamentos.value) ? resultadoPagamentos.value : [],
          )
        } else {
          setErro(resultadoPagamentos.reason?.message || 'Não foi possível carregar os pagamentos.')
        }

        if (resultadoBoletos.status === 'fulfilled') {
          setBoletos(Array.isArray(resultadoBoletos.value) ? resultadoBoletos.value : [])
        }

        if (resultadoLancamentos.status === 'fulfilled') {
          setLancamentos(
            Array.isArray(resultadoLancamentos.value) ? resultadoLancamentos.value : [],
          )
        }

        setCarregando(false)
      },
    )

    return () => {
      ativo = false
    }
  }, [versao])

  const inscricaoPorBoleto = useMemo(() => {
    const lancamentoPorId = new Map(
      lancamentos.map((lancamento) => [String(lancamento.id), lancamento]),
    )
    const mapa = new Map()
    boletos.forEach((boleto) => {
      const lancamento = lancamentoPorId.get(String(boleto.lancamentoId))
      mapa.set(String(boleto.id), lancamento?.imovelInscricao || '')
    })
    return mapa
  }, [boletos, lancamentos])

  const operadores = useMemo(
    () =>
      [...new Set(pagamentos.map((pagamento) => pagamento.usuarioNome).filter(Boolean))].sort(
        (a, b) => a.localeCompare(b, 'pt-BR'),
      ),
    [pagamentos],
  )

  const pagamentosFiltrados = useMemo(() => {
    const termoInscricao = normalizarTexto(buscaInscricao.trim())
    const termoBoleto = buscaBoleto.trim()

    return [...pagamentos]
      .filter((pagamento) => {
        const inscricao = inscricaoPorBoleto.get(String(pagamento.boletoId)) || ''
        return !termoInscricao || normalizarTexto(inscricao).includes(termoInscricao)
      })
      .filter(
        (pagamento) =>
          !operadorFiltro || pagamento.usuarioNome === operadorFiltro,
      )
      .filter(
        (pagamento) => !termoBoleto || String(pagamento.boletoId).includes(termoBoleto),
      )
      .filter((pagamento) => {
        if (statusFiltro === 'ESTORNADO') return estaEstornado(pagamento)
        if (statusFiltro === 'ATIVO') return !estaEstornado(pagamento)
        return true
      })
      .sort((a, b) => Number(b.id) - Number(a.id))
  }, [
    pagamentos,
    buscaInscricao,
    buscaBoleto,
    operadorFiltro,
    statusFiltro,
    inscricaoPorBoleto,
  ])

  function recarregar() {
    setCarregando(true)
    setVersao((atual) => atual + 1)
  }

  async function estornar(pagamento) {
    if (
      !window.confirm(
        `Estornar o pagamento #${pagamento.id}? O boleto vinculado será reaberto.`,
      )
    ) {
      return
    }

    setErro('')
    setSucesso('')
    try {
      await estornarPagamento(pagamento.id)
      setSucesso(`Pagamento #${pagamento.id} estornado com sucesso.`)
      recarregar()
    } catch (error) {
      setErro(error.message || 'Não foi possível estornar o pagamento.')
    }
  }

  return (
    <PaginaModulo
      titulo="Pagamentos"
      descricao="Baixas registradas pelos operadores, com estorno controlado e rastreabilidade por boleto."
      icone="pagamentos"
      acaoCabecalho={null}
      ferramentas={
        <>
          <label className="modulo__busca">
            <Icone nome="busca" tamanho={18} />
            <input
              type="search"
              value={buscaInscricao}
              onChange={(evento) => setBuscaInscricao(evento.target.value)}
              placeholder="Filtrar por inscrição imobiliária..."
              aria-label="Filtrar pagamentos por inscrição imobiliária"
            />
          </label>

          <label className="modulo__filtro">
            <span className="sr-only">Operador</span>
            <select
              className="campo"
              value={operadorFiltro}
              onChange={(evento) => setOperadorFiltro(evento.target.value)}
            >
              <option value="">Operador: todos</option>
              {operadores.map((operador) => (
                <option key={operador} value={operador}>
                  {operador}
                </option>
              ))}
            </select>
          </label>

          <label className="modulo__filtro">
            <span className="sr-only">Boleto</span>
            <input
              className="campo campo--filtro"
              type="search"
              value={buscaBoleto}
              onChange={(evento) => setBuscaBoleto(evento.target.value)}
              placeholder="Nº do boleto"
              aria-label="Filtrar por número do boleto"
            />
          </label>

          <label className="modulo__filtro">
            <span className="sr-only">Status</span>
            <select
              className="campo"
              value={statusFiltro}
              onChange={(evento) => setStatusFiltro(evento.target.value)}
            >
              <option value="TODOS">Status: todos</option>
              <option value="ATIVO">Ativo</option>
              <option value="ESTORNADO">Estornado</option>
            </select>
          </label>

          <span className="modulo__contagem">
            <strong>{pagamentosFiltrados.length}</strong> pagamento(s)
          </span>
        </>
      }
      alerta={
        <>
          {erro && (
            <div className="alerta alerta--erro" role="alert">
              {erro}
            </div>
          )}
          {sucesso && (
            <div className="alerta alerta--sucesso" role="status">
              {sucesso}
            </div>
          )}
          {!podeEstornar && (
            <div className="alerta alerta--info" role="status">
              Seu perfil pode consultar pagamentos, mas o estorno é exclusivo de ADMIN e FISCAL.
            </div>
          )}
        </>
      }
      conteudo={
        <div className="modulo__tabela-wrapper">
          {carregando ? (
            <div className="modulo__vazio">
              <p>Carregando pagamentos...</p>
            </div>
          ) : pagamentosFiltrados.length === 0 ? (
            <div className="modulo__vazio">
              <span className="modulo__vazio-icone">
                <Icone nome="pagamentos" tamanho={26} />
              </span>
              <p>Nenhum pagamento encontrado com os filtros atuais.</p>
            </div>
          ) : (
            <table className="modulo__tabela">
              <thead>
                <tr>
                  <th scope="col">Recibo</th>
                  <th scope="col">Boleto</th>
                  <th scope="col">Inscrição</th>
                  <th scope="col">Operador</th>
                  <th scope="col">Data</th>
                  <th scope="col">Valor</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="modulo__acoes-coluna">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody>
                {pagamentosFiltrados.map((pagamento) => {
                  const estornado = estaEstornado(pagamento)
                  return (
                    <tr key={pagamento.id}>
                      <td>
                        <strong className="tabela__destaque">#{pagamento.id}</strong>
                      </td>
                      <td>#{pagamento.boletoId ?? '—'}</td>
                      <td>{inscricaoPorBoleto.get(String(pagamento.boletoId)) || '—'}</td>
                      <td>{pagamento.usuarioNome || 'Operador não informado'}</td>
                      <td>{formatarData(pagamento.dataPagamento)}</td>
                      <td>
                        <span className="pagamento-valor">
                          {formatarMoeda(pagamento.valorPago)}
                        </span>
                      </td>
                      <td>
                        <Selo tom={estornado ? 'vencido' : 'pago'}>
                          {estornado ? 'ESTORNADO' : pagamento.status || 'APROVADO'}
                        </Selo>
                      </td>
                      <td className="modulo__acoes-coluna">
                        {podeEstornar && !estornado && (
                          <button
                            type="button"
                            className="botao botao--secundario botao--compacto"
                            onClick={() => estornar(pagamento)}
                          >
                            <Icone nome="alerta" tamanho={15} />
                            Estornar
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      }
      aviso="O estorno usa DELETE /pagamentos/delete/{id}, reabre o boleto e fica registrado como ESTORNADO. A ação exige ADMIN ou FISCAL."
    />
  )
}
