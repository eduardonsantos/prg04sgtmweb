import { useEffect, useMemo, useState } from 'react'
import { useAutenticacao } from '../../../infrastructure/auth/use-autenticacao.js'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'
import { Selo } from '../../../infrastructure/components/selo.jsx'
import { formatarData, formatarMoeda } from '../../../infrastructure/utils/formatadores.js'
import { normalizarTexto } from '../../../infrastructure/utils/texto.js'
import { listarLancamentos } from '../../lancamentos/services/lancamento-service.js'
import { ModalPagamentoBoleto } from '../components/modal-pagamento-boleto.jsx'
import {
  alterarStatusBoleto as alterarStatusBoletoApi,
  listarBoletos,
  listarBoletosPendentes,
} from '../services/boleto-service.js'
import '../styles/boletos.css'

const TONS_STATUS = { PAGO: 'pago', PENDENTE: 'pendente', VENCIDO: 'vencido' }

export function ConsultarBoletos() {
  const { sessao } = useAutenticacao()
  const podeGerenciar = ['ADMIN', 'FISCAL'].includes(sessao?.nivelAcesso)

  const [boletos, setBoletos] = useState([])
  const [lancamentos, setLancamentos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [buscaInscricao, setBuscaInscricao] = useState('')
  const [statusFiltro, setStatusFiltro] = useState('TODOS')
  const [somentePendentes, setSomentePendentes] = useState(false)
  const [idsPendentes, setIdsPendentes] = useState(new Set())
  const [boletoPagamento, setBoletoPagamento] = useState(null)
  const [codigoCopiado, setCodigoCopiado] = useState(null)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    let ativo = true

    Promise.allSettled([listarBoletos(), listarLancamentos()]).then(
      ([resultadoBoletos, resultadoLancamentos]) => {
        if (!ativo) return

        if (resultadoBoletos.status === 'fulfilled') {
          setBoletos(Array.isArray(resultadoBoletos.value) ? resultadoBoletos.value : [])
        } else {
          setErro(resultadoBoletos.reason?.message || 'Não foi possível carregar os boletos.')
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

  const inscricaoPorLancamento = useMemo(() => {
    const mapa = new Map()
    lancamentos.forEach((lancamento) => {
      mapa.set(String(lancamento.id), lancamento.imovelInscricao)
    })
    return mapa
  }, [lancamentos])

  function inscricaoDoBoleto(boleto) {
    return inscricaoPorLancamento.get(String(boleto.lancamentoId)) || '—'
  }

  const boletosFiltrados = useMemo(() => {
    const termo = normalizarTexto(buscaInscricao.trim())

    return boletos
      .filter((boleto) => boleto.ativo !== false)
      .filter((boleto) => {
        const inscricao = inscricaoPorLancamento.get(String(boleto.lancamentoId)) || ''
        return !termo || normalizarTexto(inscricao).includes(termo)
      })
      .filter((boleto) => {
        if (somentePendentes) {
          return boleto.status === 'VENCIDO' || idsPendentes.has(String(boleto.id))
        }
        if (statusFiltro !== 'TODOS') return boleto.status === statusFiltro
        return true
      })
      .sort((a, b) => String(a.dataVencimento).localeCompare(String(b.dataVencimento)))
  }, [
    boletos,
    buscaInscricao,
    statusFiltro,
    somentePendentes,
    idsPendentes,
    inscricaoPorLancamento,
  ])

  function recarregar() {
    setCarregando(true)
    setSomentePendentes(false)
    setIdsPendentes(new Set())
    setVersao((atual) => atual + 1)
  }

  async function alternarPendentes() {
    if (somentePendentes) {
      setSomentePendentes(false)
      return
    }

    try {
      const dados = await listarBoletosPendentes()
      const lista = Array.isArray(dados) ? dados : []
      setIdsPendentes(new Set(lista.map((boleto) => String(boleto.id))))
      setSomentePendentes(true)
      setStatusFiltro('TODOS')
      setErro('')
    } catch (error) {
      setErro(error.message || 'Não foi possível carregar os boletos pendentes.')
    }
  }

  async function copiarCodigo(boleto) {
    try {
      await navigator.clipboard.writeText(boleto.numeroCodigoBarras)
      setCodigoCopiado(boleto.id)
      window.setTimeout(() => {
        setCodigoCopiado((atual) => (atual === boleto.id ? null : atual))
      }, 2000)
    } catch {
      setErro('Não foi possível copiar automaticamente. Selecione o código manualmente.')
    }
  }

  async function trocarStatus(boleto, novoStatus) {
    setErro('')
    setSucesso('')
    try {
      await alterarStatusBoletoApi(boleto.id, novoStatus)
      setSucesso(`Status do boleto #${boleto.id} alterado para ${novoStatus}.`)
      recarregar()
    } catch (error) {
      setErro(error.message || 'Não foi possível alterar o status do boleto.')
    }
  }

  return (
    <>
      <PaginaModulo
        titulo="Boletos"
        descricao="Consulta dos débitos emitidos, códigos de barras, valores atualizados e baixa de pagamentos."
        icone="boletos"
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
                aria-label="Filtrar boletos por inscrição imobiliária"
              />
            </label>

            <label className="modulo__filtro">
              <span className="sr-only">Status</span>
              <select
                className="campo"
                value={statusFiltro}
                onChange={(evento) => {
                  setStatusFiltro(evento.target.value)
                  setSomentePendentes(false)
                }}
                disabled={somentePendentes}
              >
                <option value="TODOS">Status: todos</option>
                <option value="PENDENTE">PENDENTE</option>
                <option value="PAGO">PAGO</option>
                <option value="VENCIDO">VENCIDO</option>
              </select>
            </label>

            <button
              type="button"
              className={`botao ${somentePendentes ? 'botao--primario' : 'botao--secundario'}`}
              aria-pressed={somentePendentes}
              onClick={alternarPendentes}
            >
              <Icone nome="alerta" tamanho={16} />
              Pendentes / vencidos
            </button>

            <span className="modulo__contagem">
              <strong>{boletosFiltrados.length}</strong> boleto(s)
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
          </>
        }
        conteudo={
          <div className="modulo__tabela-wrapper">
            {carregando ? (
              <div className="modulo__vazio">
                <p>Carregando boletos...</p>
              </div>
            ) : boletosFiltrados.length === 0 ? (
              <div className="modulo__vazio">
                <span className="modulo__vazio-icone">
                  <Icone nome="boletos" tamanho={26} />
                </span>
                <p>Nenhum boleto encontrado com os filtros atuais.</p>
              </div>
            ) : (
              <table className="modulo__tabela">
                <thead>
                  <tr>
                    <th scope="col">Boleto</th>
                    <th scope="col">Inscrição</th>
                    <th scope="col">Código de barras</th>
                    <th scope="col">Valor</th>
                    <th scope="col">Vencimento</th>
                    <th scope="col">Status</th>
                    <th scope="col" className="modulo__acoes-coluna">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {boletosFiltrados.map((boleto) => (
                    <tr key={boleto.id}>
                      <td>
                        <strong className="tabela__destaque">#{boleto.id}</strong>
                      </td>
                      <td>{inscricaoDoBoleto(boleto)}</td>
                      <td>
                        <div className="codigo-barras__celula">
                          <code className="codigo-barras">{boleto.numeroCodigoBarras}</code>
                          <button
                            type="button"
                            className="botao-icone"
                            title="Copiar código de barras"
                            aria-label={`Copiar código de barras do boleto ${boleto.id}`}
                            onClick={() => copiarCodigo(boleto)}
                          >
                            <Icone
                              nome={codigoCopiado === boleto.id ? 'check' : 'copiar'}
                              tamanho={15}
                            />
                          </button>
                        </div>
                      </td>
                      <td>
                        <span className="boleto-valor">{formatarMoeda(boleto.valorBoleto)}</span>
                      </td>
                      <td>{formatarData(boleto.dataVencimento)}</td>
                      <td>
                        <Selo tom={TONS_STATUS[boleto.status] || 'neutro'}>
                          {boleto.status}
                        </Selo>
                      </td>
                      <td className="modulo__acoes-coluna">
                        <div className="acoes-tabela">
                          {(boleto.status === 'PENDENTE' || boleto.status === 'VENCIDO') && (
                            <button
                              type="button"
                              className="botao botao--secundario botao--compacto"
                              onClick={() => setBoletoPagamento(boleto)}
                            >
                              <Icone nome="cifrao" tamanho={15} />
                              Registrar Pagamento
                            </button>
                          )}

                          {podeGerenciar && boleto.status !== 'PAGO' && (
                            <select
                              className="campo campo--compacto"
                              value={boleto.status}
                              aria-label={`Alterar status do boleto ${boleto.id}`}
                              onChange={(evento) => trocarStatus(boleto, evento.target.value)}
                            >
                              <option value="PENDENTE">PENDENTE</option>
                              <option value="VENCIDO">VENCIDO</option>
                            </select>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        }
        aviso="Código de barras com 44 dígitos em layout simulado. O atalho Pendentes/vencidos usa GET /boletos/pendentes e complementa os boletos VENCIDOS já listados."
      />

      {boletoPagamento && (
        <ModalPagamentoBoleto
          boleto={boletoPagamento}
          aoFechar={() => setBoletoPagamento(null)}
          aoPagar={() => {
            setSucesso('Pagamento registrado com sucesso.')
            recarregar()
          }}
        />
      )}
    </>
  )
}
