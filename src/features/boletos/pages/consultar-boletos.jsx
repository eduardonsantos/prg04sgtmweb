import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { descreverTotalRegistros } from '../../../infrastructure/api/resposta-api.js'
import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'
import { Selo } from '../../../infrastructure/components/selo.jsx'
import { TabelaFiscal } from '../../../infrastructure/components/tabela-fiscal.jsx'
import { boletoAtivo, boletoEmAtraso } from '../../../infrastructure/utils/boleto.js'
import { diasDeAtraso, hojeIso } from '../../../infrastructure/utils/datas.js'
import { exportarParaCsv } from '../../../infrastructure/utils/exportar-csv.js'
import { formatarData, formatarMoeda } from '../../../infrastructure/utils/formatadores.js'
import { normalizarTexto } from '../../../infrastructure/utils/texto.js'
import { listarContribuintes } from '../../contribuintes/services/contribuinte-service.js'
import { listarImoveis } from '../../imoveis/services/imovel-service.js'
import { listarLancamentos } from '../../lancamentos/services/lancamento-service.js'
import { ModalDAM } from '../components/modal-dam.jsx'
import { ModalPagamentoBoleto } from '../components/modal-pagamento-boleto.jsx'
import { listarBoletos } from '../services/boleto-service.js'
import '../styles/boletos.css'

const TONS_STATUS = { PAGO: 'pago', PENDENTE: 'pendente', VENCIDO: 'vencido' }

function valorCsv(valor) {
  return (Number(valor) || 0).toFixed(2).replace('.', ',')
}

function resumirCodigoBarras(codigo) {
  const texto = String(codigo || '')
  if (texto.length <= 20) return texto
  return `${texto.slice(0, 12)}...${texto.slice(-5)}`
}

export function ConsultarBoletos() {
  const localizacao = useLocation()
  const [boletos, setBoletos] = useState([])
  const [lancamentos, setLancamentos] = useState([])
  const [imoveis, setImoveis] = useState([])
  const [contribuintes, setContribuintes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [buscaInscricao, setBuscaInscricao] = useState('')
  const [statusFiltro, setStatusFiltro] = useState('TODOS')
  const [somenteAtrasados, setSomenteAtrasados] = useState(
    localizacao.state?.filtro === 'em-atraso',
  )
  const [boletoPagamento, setBoletoPagamento] = useState(null)
  const [boletoDAM, setBoletoDAM] = useState(null)
  const [codigoCopiado, setCodigoCopiado] = useState(null)
  const [versao, setVersao] = useState(0)
  const hoje = hojeIso()

  useEffect(() => {
    let ativo = true

    Promise.allSettled([
      listarBoletos(),
      listarLancamentos(),
      listarImoveis(),
      listarContribuintes(),
    ]).then(([resultadoBoletos, resultadoLancamentos, resultadoImoveis, resultadoContribuintes]) => {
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

      if (resultadoImoveis.status === 'fulfilled') {
        setImoveis(Array.isArray(resultadoImoveis.value) ? resultadoImoveis.value : [])
      }

      if (resultadoContribuintes.status === 'fulfilled') {
        setContribuintes(
          Array.isArray(resultadoContribuintes.value) ? resultadoContribuintes.value : [],
        )
      }

      setCarregando(false)
    })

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

  const dadosDAM = useMemo(() => {
    if (!boletoDAM) return null

    const lancamento =
      lancamentos.find((item) => String(item.id) === String(boletoDAM.lancamentoId)) || null
    const imovel =
      imoveis.find((item) => String(item.id) === String(lancamento?.imovelId)) || null
    const contribuinte =
      contribuintes.find(
        (item) =>
          String(item.id) ===
          String(imovel?.contribuinteId ?? lancamento?.contribuinteId),
      ) || null

    const inscricaoPorLancamento = new Map(
      lancamentos.map((item) => [String(item.id), item.imovelInscricao]),
    )
    const tributoPorLancamento = new Map(
      lancamentos.map((item) => [
        String(item.id),
        item.impostoDescricao || item.impostoNome || item.nomeImposto || '',
      ]),
    )
    const inscricaoAlvo =
      lancamento?.imovelInscricao ||
      imovel?.inscricaoImobiliaria ||
      boletoDAM.inscricaoImobiliaria ||
      boletoDAM.imovelInscricao ||
      ''
    const tributoAlvo =
      tributoPorLancamento.get(String(boletoDAM.lancamentoId)) ||
      boletoDAM.impostoDescricao ||
      boletoDAM.descricaoImposto ||
      ''
    const exercicioAlvo = lancamento?.ano || boletoDAM.ano || ''

    const boletosDoImovel = boletos
      .filter(
        (item) =>
          item.ativo !== false &&
          !['CANCELADO', 'ESTORNADO'].includes(item.status) &&
          item.estornado !== true,
      )
      .filter((item) => {
        if (boletoDAM.lancamentoId) {
          return String(item.lancamentoId) === String(boletoDAM.lancamentoId)
        }

        const inscricaoItem =
          inscricaoPorLancamento.get(String(item.lancamentoId)) ||
          item.inscricaoImobiliaria ||
          item.imovelInscricao ||
          ''
        const tributoItem =
          tributoPorLancamento.get(String(item.lancamentoId)) ||
          item.impostoDescricao ||
          item.descricaoImposto ||
          ''
        const exercicioItem = item.ano || ''

        return (
          String(inscricaoItem) === String(inscricaoAlvo) &&
          (!tributoAlvo || !tributoItem || String(tributoItem) === String(tributoAlvo)) &&
          (!exercicioAlvo || !exercicioItem || String(exercicioItem) === String(exercicioAlvo))
        )
      })
      .sort((a, b) => Number(a.numeroParcela || 0) - Number(b.numeroParcela || 0))

    return { boleto: boletoDAM, lancamento, imovel, contribuinte, boletosDoImovel }
  }, [boletoDAM, boletos, contribuintes, imoveis, lancamentos])

  const cadastroPorLancamento = useMemo(() => {
    const imovelPorId = new Map(imoveis.map((imovel) => [String(imovel.id), imovel]))
    const imovelPorInscricao = new Map(
      imoveis.map((imovel) => [String(imovel.inscricaoImobiliaria), imovel]),
    )
    const contribuintePorId = new Map(
      contribuintes.map((contribuinte) => [String(contribuinte.id), contribuinte]),
    )
    const mapa = new Map()

    lancamentos.forEach((lancamento) => {
      const imovel =
        imovelPorId.get(String(lancamento.imovelId)) ||
        imovelPorInscricao.get(String(lancamento.imovelInscricao)) ||
        null
      const contribuinte =
        contribuintePorId.get(
          String(imovel?.contribuinteId ?? lancamento.contribuinteId),
        ) || null
      mapa.set(String(lancamento.id), { lancamento, imovel, contribuinte })
    })

    return mapa
  }, [contribuintes, imoveis, lancamentos])

  function inscricaoDoBoleto(boleto) {
    return (
      inscricaoPorLancamento.get(String(boleto.lancamentoId)) ||
      cadastroDoBoleto(boleto).imovel?.inscricaoImobiliaria ||
      boleto.inscricaoImobiliaria ||
      boleto.imovelInscricao ||
      '—'
    )
  }

  function cadastroDoBoleto(boleto) {
    return cadastroPorLancamento.get(String(boleto.lancamentoId)) || {}
  }

  function contribuinteDoBoleto(boleto) {
    const cadastro = cadastroDoBoleto(boleto)
    return (
      cadastro.contribuinte?.nome ||
      cadastro.imovel?.contribuinteNome ||
      boleto.contribuinteNome ||
      'Não informado'
    )
  }

  function tributoDoBoleto(boleto) {
    const cadastro = cadastroDoBoleto(boleto)
    return (
      cadastro.lancamento?.impostoDescricao ||
      boleto.impostoDescricao ||
      boleto.descricaoImposto ||
      cadastro.lancamento?.impostoNome ||
      boleto.impostoNome ||
      boleto.nomeImposto ||
      'Tributo Municipal'
    )
  }

  function parcelaDoBoleto(boleto) {
    if (!boleto.numeroParcela) return 'Única'
    const total = cadastroDoBoleto(boleto).lancamento?.quantidadeBoletos
    return total ? `${boleto.numeroParcela}/${total}` : String(boleto.numeroParcela)
  }

  const boletosFiltrados = useMemo(() => {
    const termo = normalizarTexto(buscaInscricao.trim())

    return boletos
      .filter((boleto) => boletoAtivo(boleto))
      .filter((boleto) => {
        const inscricao = inscricaoPorLancamento.get(String(boleto.lancamentoId)) || ''
        const cadastro = cadastroPorLancamento.get(String(boleto.lancamentoId))
        const contribuinte =
          cadastro?.contribuinte?.nome ||
          cadastro?.imovel?.contribuinteNome ||
          boleto.contribuinteNome ||
          ''
        return !termo || normalizarTexto(`${inscricao} ${contribuinte}`).includes(termo)
      })
      .filter((boleto) => {
        if (somenteAtrasados) return boletoEmAtraso(boleto, hoje)
        if (statusFiltro !== 'TODOS') return boleto.status === statusFiltro
        return true
      })
      .sort((a, b) => {
        const cadastroA = cadastroPorLancamento.get(String(a.lancamentoId)) || {}
        const cadastroB = cadastroPorLancamento.get(String(b.lancamentoId)) || {}

        const nomeA =
          cadastroA.contribuinte?.nome ||
          cadastroA.imovel?.contribuinteNome ||
          a.contribuinteNome ||
          ''
        const nomeB =
          cadastroB.contribuinte?.nome ||
          cadastroB.imovel?.contribuinteNome ||
          b.contribuinteNome ||
          ''

        const comparacaoNome = String(nomeA).localeCompare(String(nomeB), 'pt-BR', {
          sensitivity: 'base',
        })
        if (comparacaoNome !== 0) return comparacaoNome

        const inscricaoA =
          inscricaoPorLancamento.get(String(a.lancamentoId)) ||
          cadastroA.imovel?.inscricaoImobiliaria ||
          ''
        const inscricaoB =
          inscricaoPorLancamento.get(String(b.lancamentoId)) ||
          cadastroB.imovel?.inscricaoImobiliaria ||
          ''

        const comparacaoInscricao = String(inscricaoA).localeCompare(String(inscricaoB), 'pt-BR')
        if (comparacaoInscricao !== 0) return comparacaoInscricao

        const tributoDe = (item, cadastro) =>
          cadastro.lancamento?.impostoDescricao ||
          item.impostoDescricao ||
          item.descricaoImposto ||
          cadastro.lancamento?.impostoNome ||
          item.impostoNome ||
          item.nomeImposto ||
          ''

        const comparacaoTributo = String(tributoDe(a, cadastroA)).localeCompare(
          String(tributoDe(b, cadastroB)),
          'pt-BR',
          { sensitivity: 'base' },
        )
        if (comparacaoTributo !== 0) return comparacaoTributo

        const comparacaoLancamento = String(a.lancamentoId ?? '').localeCompare(
          String(b.lancamentoId ?? ''),
          'pt-BR',
          { numeric: true },
        )
        if (comparacaoLancamento !== 0) return comparacaoLancamento

        return Number(a.numeroParcela || 0) - Number(b.numeroParcela || 0)
      })
  }, [
    boletos,
    buscaInscricao,
    statusFiltro,
    somenteAtrasados,
    hoje,
    inscricaoPorLancamento,
    cadastroPorLancamento,
  ])

  function exportarBoletosCsv() {
    exportarParaCsv(
      'boletos',
      [
        { rotulo: 'Número', valor: (boleto) => boleto.id },
        { rotulo: 'Contribuinte', valor: contribuinteDoBoleto },
        { rotulo: 'Inscrição Imobiliária', valor: inscricaoDoBoleto },
        { rotulo: 'Tributo', valor: tributoDoBoleto },
        { rotulo: 'Parcela', valor: parcelaDoBoleto },
        { rotulo: 'Vencimento', valor: (boleto) => formatarData(boleto.dataVencimento) },
        { rotulo: 'Valor Original', valor: (boleto) => valorCsv(boleto.valorBoleto) },
        {
          rotulo: 'Valor Atualizado',
          valor: (boleto) =>
            valorCsv(
              boleto.valorAtualizado ?? boleto.valorTotalAtualizado ?? boleto.valorBoleto,
            ),
        },
        { rotulo: 'Situação', valor: (boleto) => boleto.status || '—' },
      ],
      boletosFiltrados,
    )
  }

  function recarregar() {
    setCarregando(true)
    setSomenteAtrasados(false)
    setVersao((atual) => atual + 1)
  }

  function alternarAtrasados() {
    setSomenteAtrasados((atual) => !atual)
    setStatusFiltro('TODOS')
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

  return (
    <>
      <PaginaModulo
        titulo="Boletos"
        descricao="Consulta dos débitos emitidos, códigos de barras, valores atualizados e baixa de pagamentos."
        icone="boletos"
        trilha={['Início', 'Tributação', 'Boletos / DAM']}
        resumo={`Boletos: ${boletosFiltrados.length} | Em aberto: ${formatarMoeda(
          boletosFiltrados
            .filter((boleto) => boleto.status !== 'PAGO')
            .reduce((soma, boleto) => soma + (Number(boleto.valorBoleto) || 0), 0),
        )}`}
        avisoRegistros={descreverTotalRegistros(boletos)}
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
                aria-label="Filtrar boletos por inscrição imobiliária ou contribuinte"
              />
            </label>

            <label className="modulo__filtro">
              <span className="sr-only">Status</span>
              <select
                className="campo"
                value={statusFiltro}
                onChange={(evento) => {
                  setStatusFiltro(evento.target.value)
                  setSomenteAtrasados(false)
                }}
                disabled={somenteAtrasados}
              >
                <option value="TODOS">Status: todos</option>
                <option value="PENDENTE">PENDENTE</option>
                <option value="PAGO">PAGO</option>
                <option value="VENCIDO">VENCIDO</option>
              </select>
            </label>

            <button
              type="button"
              className={`botao ${somenteAtrasados ? 'botao--primario' : 'botao--secundario'}`}
              aria-pressed={somenteAtrasados}
              title="Mostra boletos vencidos e pendentes com vencimento já passado"
              onClick={alternarAtrasados}
            >
              <Icone nome="alerta" tamanho={16} />
              Em atraso
            </button>

            <span className="modulo__contagem">
              <strong>{boletosFiltrados.length}</strong> boleto(s)
            </span>
            <button
              type="button"
              className="botao botao--secundario"
              onClick={exportarBoletosCsv}
              disabled={boletosFiltrados.length === 0}
            >
              <Icone nome="documento" tamanho={15} />
              Exportar CSV
            </button>
            {(buscaInscricao || statusFiltro !== 'TODOS' || somenteAtrasados) && (
              <button
                type="button"
                className="botao botao--secundario"
                onClick={() => {
                  setBuscaInscricao('')
                  setStatusFiltro('TODOS')
                  setSomenteAtrasados(false)
                }}
              >
                <Icone nome="fechar" tamanho={15} />
                Limpar
              </button>
            )}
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
          <TabelaFiscal
            colunas={[
              {
                chave: 'id',
                rotulo: 'Boleto',
                renderizar: (boleto) => (
                  <div className="boletos__identificacao">
                    <strong className="tabela__destaque">#{boleto.id}</strong>
                    <span className="boletos__tributo" title={tributoDoBoleto(boleto)}>
                      {tributoDoBoleto(boleto)}
                    </span>
                  </div>
                ),
              },
              {
                chave: 'numeroParcela',
                rotulo: 'Parcela',
                classe: 'boletos__coluna-parcela',
                renderizar: (boleto) => parcelaDoBoleto(boleto),
              },
              {
                chave: 'lancamentoId',
                rotulo: 'Inscrição',
                classe: 'boletos__coluna-inscricao',
                renderizar: (boleto) => (
                  <div className="boletos__inscricao">
                    <strong className="tabela__destaque">{inscricaoDoBoleto(boleto)}</strong>
                    <span className="boletos__contribuinte">{contribuinteDoBoleto(boleto)}</span>
                  </div>
                ),
              },
              {
                chave: 'numeroCodigoBarras',
                rotulo: 'Código de barras',
                classe: 'boletos__coluna-codigo',
                renderizar: (boleto) => (
                  <div className="codigo-barras__celula">
                    <code
                      className="codigo-barras codigo-barras--resumido"
                      title={boleto.numeroCodigoBarras}
                    >
                      {resumirCodigoBarras(boleto.numeroCodigoBarras)}
                    </code>
                    <button
                      type="button"
                      className="botao-tabela"
                      title="Copiar código de barras"
                      aria-label={`Copiar código de barras do boleto ${boleto.id}`}
                      onClick={() => copiarCodigo(boleto)}
                    >
                      <Icone
                        nome={codigoCopiado === boleto.id ? 'check' : 'copiar'}
                        tamanho={13}
                      />
                      {codigoCopiado === boleto.id ? 'Copiado' : 'Copiar'}
                    </button>
                  </div>
                ),
              },
              {
                chave: 'valorBoleto',
                rotulo: 'Valor',
                classe: 'boletos__coluna-valor',
                renderizar: (boleto) => (
                  <span className="boleto-valor">{formatarMoeda(boleto.valorBoleto)}</span>
                ),
              },
              {
                chave: 'dataVencimento',
                rotulo: 'Vencimento',
                classe: 'boletos__coluna-vencimento',
                renderizar: (boleto) => formatarData(boleto.dataVencimento),
              },
              {
                chave: 'status',
                rotulo: 'Status',
                classe: 'boletos__coluna-status',
                renderizar: (boleto) => {
                  const atrasado = boletoEmAtraso(boleto, hoje)
                  if (atrasado) {
                    const dias = diasDeAtraso(boleto.dataVencimento)
                    return (
                      <div className="boletos__situacao">
                        <Selo tom="vencido">EM ATRASO</Selo>
                        <span className="boletos__situacao-nota">
                          {dias} dia(s) de atraso
                        </span>
                      </div>
                    )
                  }
                  return <Selo tom={TONS_STATUS[boleto.status] || 'neutro'}>{boleto.status}</Selo>
                },
              },
            ]}
            linhas={boletosFiltrados}
            carregando={carregando}
            mensagemVazia="Nenhum boleto encontrado com os filtros atuais."
            iconeVazio="boletos"
            tituloCard={(boleto) =>
              `#${boleto.id} · ${inscricaoDoBoleto(boleto)} · ${tributoDoBoleto(boleto)}`
            }
            acoes={(boleto) => [
              {
                rotulo: 'Emitir DAM',
                icone: 'documento',
                variante: 'secundario',
                ocultar:
                  boleto.ativo === false ||
                  !['PENDENTE', 'VENCIDO', 'PAGO'].includes(boleto.status) ||
                  boleto.estornado === true,
                onClick: () => setBoletoDAM(boleto),
              },
              ...(boleto.status === 'PENDENTE' || boleto.status === 'VENCIDO'
                ? [
                    {
                      rotulo: 'Registrar Pagamento',
                      icone: 'cifrao',
                      variante: 'primario',
                      onClick: () => setBoletoPagamento(boleto),
                    },
                  ]
                : []),
            ]}
          />
        }
        aviso="Código de barras com 44 dígitos. O atalho Em atraso mostra boletos vencidos e também pendentes com vencimento já passado."
      />

      {dadosDAM && (
        <ModalDAM
          key={dadosDAM.boleto.id}
          boleto={dadosDAM.boleto}
          lancamento={dadosDAM.lancamento}
          imovel={dadosDAM.imovel}
          contribuinte={dadosDAM.contribuinte}
          boletosDoImovel={dadosDAM.boletosDoImovel}
          aoFechar={() => setBoletoDAM(null)}
        />
      )}

      {boletoPagamento && (
        <ModalPagamentoBoleto
          boleto={boletoPagamento}
          tributo={tributoDoBoleto(boletoPagamento)}
          inscricao={inscricaoDoBoleto(boletoPagamento)}
          contribuinte={contribuinteDoBoleto(boletoPagamento)}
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
