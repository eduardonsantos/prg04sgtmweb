import { useEffect, useMemo, useState } from 'react'
import { useAutenticacao } from '../../../infrastructure/auth/use-autenticacao.js'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { descreverTotalRegistros } from '../../../infrastructure/api/resposta-api.js'
import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'
import { Selo } from '../../../infrastructure/components/selo.jsx'
import { TabelaFiscal } from '../../../infrastructure/components/tabela-fiscal.jsx'
import { exportarParaCsv } from '../../../infrastructure/utils/exportar-csv.js'
import { formatarData, formatarDataHora, formatarMoeda } from '../../../infrastructure/utils/formatadores.js'
import { normalizarTexto } from '../../../infrastructure/utils/texto.js'
import { listarBoletos } from '../../boletos/services/boleto-service.js'
import { listarContribuintes } from '../../contribuintes/services/contribuinte-service.js'
import { listarImoveis } from '../../imoveis/services/imovel-service.js'
import { listarLancamentos } from '../../lancamentos/services/lancamento-service.js'
import { ModalEstornoPagamento } from '../components/modal-estorno-pagamento.jsx'
import { estornarPagamento, listarPagamentos } from '../services/pagamento-service.js'
import '../styles/pagamentos.css'

function estaEstornado(pagamento) {
  return pagamento.ativo === false || pagamento.status === 'ESTORNADO'
}

function valorCsv(valor) {
  return (Number(valor) || 0).toFixed(2).replace('.', ',')
}

function obterVencimento(pagamento, boleto) {
  return (
    pagamento.dataVencimento ||
    pagamento.vencimento ||
    pagamento.dataVencimentoBoleto ||
    boleto?.dataVencimento
  )
}

function obterSituacao(pagamento) {
  return estaEstornado(pagamento) ? 'ESTORNADO' : pagamento.status || 'APROVADO'
}

function obterParcela(pagamento, boleto, lancamento) {
  if (pagamento.parcela && String(pagamento.parcela).includes('/')) {
    return pagamento.parcela
  }

  const numero =
    pagamento.numeroParcela ??
    boleto?.numeroParcela ??
    (/^\d+$/.test(String(pagamento.parcela ?? '')) ? pagamento.parcela : null)

  if (numero === null || numero === undefined || numero === '') return 'Única'

  const total =
    pagamento.totalParcelas ??
    pagamento.quantidadeParcelas ??
    pagamento.numeroParcelas ??
    lancamento?.quantidadeBoletos

  return total ? `${numero}/${total}` : String(numero)
}

export function GerenciarPagamentos() {
  const { sessao } = useAutenticacao()
  const podeEstornar = ['ADMIN', 'GERENTE', 'FISCAL'].includes(sessao?.nivelAcesso)

  const [pagamentos, setPagamentos] = useState([])
  const [boletos, setBoletos] = useState([])
  const [lancamentos, setLancamentos] = useState([])
  const [imoveis, setImoveis] = useState([])
  const [contribuintes, setContribuintes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [buscaInscricao, setBuscaInscricao] = useState('')
  const [operadorFiltro, setOperadorFiltro] = useState('')
  const [buscaBoleto, setBuscaBoleto] = useState('')
  const [statusFiltro, setStatusFiltro] = useState('TODOS')
  const [pagamentoEstorno, setPagamentoEstorno] = useState(null)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    let ativo = true

    Promise.allSettled([
      listarPagamentos(),
      listarBoletos(),
      listarLancamentos(),
      listarImoveis(),
      listarContribuintes(),
    ]).then(
      ([
        resultadoPagamentos,
        resultadoBoletos,
        resultadoLancamentos,
        resultadoImoveis,
        resultadoContribuintes,
      ]) => {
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

        if (resultadoImoveis.status === 'fulfilled') {
          setImoveis(Array.isArray(resultadoImoveis.value) ? resultadoImoveis.value : [])
        }

        if (resultadoContribuintes.status === 'fulfilled') {
          setContribuintes(
            Array.isArray(resultadoContribuintes.value) ? resultadoContribuintes.value : [],
          )
        }

        setCarregando(false)
      },
    )

    return () => {
      ativo = false
    }
  }, [versao])

  const { boletoPorId, lancamentoPorId, inscricaoPorBoleto, contribuintePorBoleto } =
    useMemo(() => {
      const mapaBoletos = new Map(boletos.map((boleto) => [String(boleto.id), boleto]))
      const mapaLancamentos = new Map(
        lancamentos.map((lancamento) => [String(lancamento.id), lancamento]),
      )
      const imovelPorId = new Map(imoveis.map((imovel) => [String(imovel.id), imovel]))
      const imovelPorInscricao = new Map(
        imoveis.map((imovel) => [String(imovel.inscricaoImobiliaria), imovel]),
      )
      const contribuintePorId = new Map(
        contribuintes.map((contribuinte) => [String(contribuinte.id), contribuinte]),
      )
      const mapaInscricoes = new Map()
      const mapaContribuintes = new Map()

      boletos.forEach((boleto) => {
        const lancamento = mapaLancamentos.get(String(boleto.lancamentoId))
        const imovel =
          imovelPorId.get(String(lancamento?.imovelId)) ||
          imovelPorInscricao.get(String(lancamento?.imovelInscricao)) ||
          null
        const contribuinte =
          contribuintePorId.get(
            String(imovel?.contribuinteId ?? lancamento?.contribuinteId),
          ) || null

        mapaInscricoes.set(
          String(boleto.id),
          imovel?.inscricaoImobiliaria || lancamento?.imovelInscricao || '',
        )
        mapaContribuintes.set(
          String(boleto.id),
          contribuinte?.nome || imovel?.contribuinteNome || boleto.contribuinteNome || '',
        )
      })

      return {
        boletoPorId: mapaBoletos,
        lancamentoPorId: mapaLancamentos,
        inscricaoPorBoleto: mapaInscricoes,
        contribuintePorBoleto: mapaContribuintes,
      }
    }, [boletos, contribuintes, imoveis, lancamentos])

  function nomeContribuinteDoPagamento(pagamento) {
    return (
      pagamento.contribuinteNome ||
      pagamento.nomeContribuinte ||
      (typeof pagamento.contribuinte === 'string'
        ? pagamento.contribuinte
        : pagamento.contribuinte?.nome) ||
      contribuintePorBoleto.get(String(pagamento.boletoId)) ||
      'Não informado'
    )
  }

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
        const contribuinte =
          pagamento.contribuinteNome ||
          pagamento.nomeContribuinte ||
          (typeof pagamento.contribuinte === 'string'
            ? pagamento.contribuinte
            : pagamento.contribuinte?.nome) ||
          contribuintePorBoleto.get(String(pagamento.boletoId)) ||
          ''
        return (
          !termoInscricao ||
          normalizarTexto(`${inscricao} ${contribuinte}`).includes(termoInscricao)
        )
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
      .sort((a, b) => {
        const nomeA =
          a.contribuinteNome ||
          a.nomeContribuinte ||
          (typeof a.contribuinte === 'string' ? a.contribuinte : a.contribuinte?.nome) ||
          contribuintePorBoleto.get(String(a.boletoId)) ||
          ''
        const nomeB =
          b.contribuinteNome ||
          b.nomeContribuinte ||
          (typeof b.contribuinte === 'string' ? b.contribuinte : b.contribuinte?.nome) ||
          contribuintePorBoleto.get(String(b.boletoId)) ||
          ''

        const comparacaoNome = String(nomeA).localeCompare(String(nomeB), 'pt-BR', {
          sensitivity: 'base',
        })
        if (comparacaoNome !== 0) return comparacaoNome

        const inscricaoA = inscricaoPorBoleto.get(String(a.boletoId)) || ''
        const inscricaoB = inscricaoPorBoleto.get(String(b.boletoId)) || ''
        const comparacaoInscricao = String(inscricaoA).localeCompare(String(inscricaoB), 'pt-BR')
        if (comparacaoInscricao !== 0) return comparacaoInscricao

        const numeroA =
          a.numeroParcela ?? boletoPorId.get(String(a.boletoId))?.numeroParcela
        const numeroB =
          b.numeroParcela ?? boletoPorId.get(String(b.boletoId))?.numeroParcela

        const parcelaA = Number.parseInt(String(numeroA ?? ''), 10) || 0
        const parcelaB = Number.parseInt(String(numeroB ?? ''), 10) || 0
        return parcelaA - parcelaB
      })
  }, [
    pagamentos,
    buscaInscricao,
    buscaBoleto,
    operadorFiltro,
    statusFiltro,
    inscricaoPorBoleto,
    contribuintePorBoleto,
    boletoPorId,
  ])

  function exportarPagamentosCsv() {
    exportarParaCsv(
      'pagamentos',
      [
        { rotulo: 'Recibo', valor: (pagamento) => pagamento.id },
        { rotulo: 'Contribuinte', valor: nomeContribuinteDoPagamento },
        {
          rotulo: 'Inscrição Imobiliária',
          valor: (pagamento) =>
            inscricaoPorBoleto.get(String(pagamento.boletoId)) || '—',
        },
        {
          rotulo: 'Parcela',
          valor: (pagamento) => {
            const boleto = boletoPorId.get(String(pagamento.boletoId))
            const lancamento = lancamentoPorId.get(String(boleto?.lancamentoId))
            return obterParcela(pagamento, boleto, lancamento)
          },
        },
        {
          rotulo: 'Vencimento',
          valor: (pagamento) =>
            formatarData(
              obterVencimento(pagamento, boletoPorId.get(String(pagamento.boletoId))),
            ),
        },
        { rotulo: 'Data Pagamento', valor: (pagamento) => formatarData(pagamento.dataPagamento) },
        { rotulo: 'Meio de Pagamento', valor: (pagamento) => pagamento.meioPagamento || 'BALCAO' },
        { rotulo: 'Valor Pago', valor: (pagamento) => valorCsv(pagamento.valorPago) },
        { rotulo: 'Situação', valor: obterSituacao },
        {
          rotulo: 'Motivo Estorno',
          valor: (pagamento) =>
            estaEstornado(pagamento)
              ? pagamento.motivoEstorno || pagamento.motivo || ''
              : '',
        },
      ],
      pagamentosFiltrados,
    )
  }

  function recarregar() {
    setCarregando(true)
    setVersao((atual) => atual + 1)
  }

  async function estornar(id, motivo) {
    setErro('')
    setSucesso('')
    try {
      await estornarPagamento(id, motivo)
      setSucesso(`Pagamento #${id} estornado com sucesso.`)
      recarregar()
    } catch (error) {
      setErro(error.message || 'Não foi possível estornar o pagamento.')
      throw error
    }
  }

  return (
    <>
      <PaginaModulo
      titulo="Pagamentos"
      descricao="Baixas registradas pelos operadores, com estorno controlado e rastreabilidade por boleto."
      icone="pagamentos"
      trilha={['Início', 'Tributação', 'Pagamentos']}
      resumo={`Pagamentos: ${pagamentosFiltrados.length} | Arrecadado: ${formatarMoeda(
        pagamentosFiltrados
          .filter((pagamento) => !estaEstornado(pagamento))
          .reduce((soma, pagamento) => soma + (Number(pagamento.valorPago) || 0), 0),
      )}`}
      avisoRegistros={descreverTotalRegistros(pagamentos)}
      acaoCabecalho={null}
      ferramentas={
        <>
          <label className="modulo__busca">
            <Icone nome="busca" tamanho={18} />
            <input
              type="search"
              value={buscaInscricao}
              onChange={(evento) => setBuscaInscricao(evento.target.value)}
              placeholder="Filtrar por inscrição ou contribuinte..."
              aria-label="Filtrar pagamentos por inscrição imobiliária ou contribuinte"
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
          <button
            type="button"
            className="botao botao--secundario"
            onClick={exportarPagamentosCsv}
            disabled={pagamentosFiltrados.length === 0}
          >
            <Icone nome="documento" tamanho={15} />
            Exportar CSV
          </button>
          <button type="button" className="botao botao--primario" onClick={recarregar}>
            <Icone nome="filtro" tamanho={15} />
            Filtrar
          </button>
          <button
            type="button"
            className="botao botao--secundario"
            onClick={() => {
              setBuscaInscricao('')
              setOperadorFiltro('')
              setBuscaBoleto('')
              setStatusFiltro('TODOS')
            }}
          >
            <Icone nome="fechar" tamanho={15} />
            Limpar
          </button>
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
              Seu perfil pode consultar pagamentos, mas o estorno é exclusivo do Administrador,
              Gerente do Setor ou Fiscal.
            </div>
          )}
        </>
      }
      conteudo={
        <TabelaFiscal
          colunas={[
            {
              chave: 'id',
              rotulo: 'Recibo',
              renderizar: (pagamento) => (
                <strong className="tabela__destaque">#{pagamento.id}</strong>
              ),
            },
            {
              chave: 'boletoId',
              rotulo: 'Boleto',
              renderizar: (pagamento) => `#${pagamento.boletoId ?? '—'}`,
            },
            {
              chave: 'inscricao',
              rotulo: 'Inscrição',
              renderizar: (pagamento) => (
                <div className="pagamentos__inscricao">
                  <strong className="tabela__destaque">
                    {inscricaoPorBoleto.get(String(pagamento.boletoId)) || '—'}
                  </strong>
                  <span className="pagamentos__contribuinte">
                    {nomeContribuinteDoPagamento(pagamento)}
                  </span>
                </div>
              ),
            },
            {
              chave: 'parcela',
              rotulo: 'Parcela',
              renderizar: (pagamento) => {
                const boleto = boletoPorId.get(String(pagamento.boletoId))
                const lancamento = lancamentoPorId.get(String(boleto?.lancamentoId))
                return obterParcela(pagamento, boleto, lancamento)
              },
            },
            {
              chave: 'vencimento',
              rotulo: 'Vencimento',
              renderizar: (pagamento) => {
                const boleto = boletoPorId.get(String(pagamento.boletoId))
                return formatarData(obterVencimento(pagamento, boleto))
              },
            },
            {
              chave: 'usuarioNome',
              rotulo: 'Operador',
              renderizar: (pagamento) => pagamento.usuarioNome || 'Operador não informado',
            },
            {
              chave: 'dataPagamento',
              rotulo: 'Data',
              renderizar: (pagamento) => formatarData(pagamento.dataPagamento),
            },
            {
              chave: 'valorPago',
              rotulo: 'Valor',
              renderizar: (pagamento) => (
                <span className="pagamento-valor">{formatarMoeda(pagamento.valorPago)}</span>
              ),
            },
            {
              chave: 'meioPagamento',
              rotulo: 'Meio / autenticação',
              renderizar: (pagamento) => (
                <div className="pagamento-meio">
                  <strong>{pagamento.meioPagamento || 'BALCAO'}</strong>
                  <span>{pagamento.codigoAutenticacao || 'Sem código'}</span>
                </div>
              ),
            },
            {
              chave: 'status',
              rotulo: 'Status',
              renderizar: (pagamento) => (
                <div className="pagamento-status">
                  <Selo tom={estaEstornado(pagamento) ? 'vencido' : 'pago'}>
                    {estaEstornado(pagamento) ? 'ESTORNADO' : pagamento.status || 'APROVADO'}
                  </Selo>
                  {estaEstornado(pagamento) && (
                    <div className="pagamento-status__estorno">
                      <span>Motivo: {pagamento.motivoEstorno || pagamento.motivo || '—'}</span>
                      <span>
                        Por:{' '}
                        {pagamento.estornadoPor ||
                          pagamento.responsavelEstorno ||
                          pagamento.usuarioEstorno ||
                          '—'}
                      </span>
                      <span>
                        Em:{' '}
                        {formatarDataHora(
                          pagamento.estornadoEm ||
                            pagamento.dataEstorno ||
                            pagamento.dataHoraEstorno,
                        )}
                      </span>
                    </div>
                  )}
                </div>
              ),
            },
          ]}
          linhas={pagamentosFiltrados}
          carregando={carregando}
          mensagemVazia="Nenhum pagamento encontrado com os filtros atuais."
          iconeVazio="pagamentos"
          tituloCard={(pagamento) => {
            const inscricao =
              inscricaoPorBoleto.get(String(pagamento.boletoId)) || '—'
            return `#${pagamento.id} · ${inscricao} · ${nomeContribuinteDoPagamento(pagamento)}`
          }}
          acoes={(pagamento) => [
            {
              rotulo: 'Estornar',
              icone: 'alerta',
              variante: 'perigo',
              ocultar: !podeEstornar || estaEstornado(pagamento),
              onClick: () => setPagamentoEstorno(pagamento),
            },
          ]}
        />
      }
      aviso="O estorno reabre o boleto e registra motivo, responsável e data/hora. A ação exige Administrador, Gerente do Setor ou Fiscal."
    />

    {pagamentoEstorno && (
      <ModalEstornoPagamento
        pagamento={pagamentoEstorno}
        aoFechar={() => setPagamentoEstorno(null)}
        aoEstornar={estornar}
      />
    )}
    </>
  )
}
