import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAutenticacao } from '../../../infrastructure/auth/use-autenticacao.js'
import { BotaoAjuda } from '../../../infrastructure/components/ajuda-tela.jsx'
import { LimiteDeErro } from '../../../infrastructure/components/error-boundary.jsx'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { boletoAtivo, boletoEmAtraso } from '../../../infrastructure/utils/boleto.js'
import { hojeIso } from '../../../infrastructure/utils/datas.js'
import { formatarMoeda } from '../../../infrastructure/utils/formatadores.js'
import { listarContribuintes } from '../../contribuintes/services/contribuinte-service.js'
import { listarImoveis } from '../../imoveis/services/imovel-service.js'
import { listarTodosLancamentos } from '../../lancamentos/services/lancamento-service.js'
import { listarTodosBoletos } from '../../boletos/services/boleto-service.js'
import { listarPagamentosAprovados } from '../../pagamentos/services/pagamento-service.js'
import { CardIndicador } from '../components/card-indicador.jsx'
import { GraficoBarras } from '../components/grafico-barras.jsx'
import { ModalDetalhesGrafico } from '../components/modal-detalhes-grafico.jsx'
import { ModalRelatorio } from '../components/modal-relatorio.jsx'
import { obterResumoDashboard } from '../services/dashboard-servico.js'
import '../styles/painel-geral.css'

const RESUMO_VAZIO = {
  totalLancado: 0,
  totalArrecadado: 0,
  totalEmAberto: 0,
  totalVencido: 0,
  boletosPorStatus: {},
}

const MESES_CURTOS = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
]

const MESES_COMPLETOS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

const AGORA = new Date()
const DATA_ATUAL = AGORA.toLocaleDateString('pt-BR', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
})
const EXERCICIO_ATUAL = AGORA.getFullYear()
const MES_ATUAL = AGORA.getMonth() + 1

function normalizarResumo(dados) {
  if (!dados || typeof dados !== 'object') return null

  const status =
    dados.boletosPorStatus && typeof dados.boletosPorStatus === 'object'
      ? dados.boletosPorStatus
      : null

  return {
    totalLancado: Number(dados.totalLancado) || 0,
    totalArrecadado: Number(dados.totalArrecadado) || 0,
    totalEmAberto: Number(dados.totalEmAberto) || 0,
    totalVencido: Number(dados.totalVencido) || 0,
    boletosPorStatus: status,
  }
}

export function PainelGeral() {
  const { sessao } = useAutenticacao()
  const nivelAcesso = sessao?.nivelAcesso
  const podeVerIndicadores = ['ADMIN', 'GERENTE', 'FISCAL'].includes(nivelAcesso)

  const [resumo, setResumo] = useState(RESUMO_VAZIO)
  const [origem, setOrigem] = useState(podeVerIndicadores ? 'carregando' : 'restrito')
  const [erro, setErro] = useState('')
  const [contribuintes, setContribuintes] = useState([])
  const [cadastro, setCadastro] = useState({
    contribuintesAtivos: 0,
    imoveis: 0,
    lancamentosExercicio: 0,
  })
  const [cadastroCarregando, setCadastroCarregando] = useState(true)
  const [dadosFinanceiros, setDadosFinanceiros] = useState({
    boletos: [],
    pagamentos: [],
    lancamentos: [],
    carregando: podeVerIndicadores,
    erro: '',
  })
  const [detalheGrafico, setDetalheGrafico] = useState(null)
  const [relatorioAberto, setRelatorioAberto] = useState(false)

  const apiOnline = origem === 'api'
  const carregando = origem === 'carregando'

  useEffect(() => {
    if (!podeVerIndicadores) return undefined

    let ativo = true

    obterResumoDashboard()
      .then(({ resumo: dados, origem: origemDados }) => {
        if (!ativo) return
        const normalizado = normalizarResumo(dados)
        if (normalizado) {
          setResumo({
            ...normalizado,
            boletosPorStatus: normalizado.boletosPorStatus || {},
          })
          setOrigem(origemDados)
        }
      })
      .catch((error) => {
        if (!ativo) return
        setErro(error.message || 'Não foi possível conectar ao sistema. Tente novamente em instantes.')
        setOrigem('erro')
        setResumo(RESUMO_VAZIO)
      })

    return () => {
      ativo = false
    }
  }, [podeVerIndicadores])

  useEffect(() => {
    let ativo = true

    Promise.allSettled([listarContribuintes(), listarImoveis(), listarTodosLancamentos()]).then(
      ([resultadoContribuintes, resultadoImoveis, resultadoLancamentos]) => {
        if (!ativo) return

        const listaContribuintes =
          resultadoContribuintes.status === 'fulfilled' ? resultadoContribuintes.value : []
        const imoveis = resultadoImoveis.status === 'fulfilled' ? resultadoImoveis.value : []
        const lancamentos =
          resultadoLancamentos.status === 'fulfilled' ? resultadoLancamentos.value : []

        setContribuintes(listaContribuintes)
        setCadastro({
          contribuintesAtivos: listaContribuintes.filter(
            (contribuinte) => contribuinte.ativo !== false,
          ).length,
          imoveis: imoveis.length,
          lancamentosExercicio: lancamentos.filter(
            (lancamento) =>
              lancamento.ativo !== false &&
              String(lancamento.ano) === String(EXERCICIO_ATUAL),
          ).length,
        })
        setCadastroCarregando(false)
      },
    )

    return () => {
      ativo = false
    }
  }, [])

  useEffect(() => {
    if (!podeVerIndicadores) return undefined

    let ativo = true

    Promise.allSettled([
      listarTodosBoletos(),
      listarPagamentosAprovados(),
      listarTodosLancamentos(),
    ]).then(([resultadoBoletos, resultadoPagamentos, resultadoLancamentos]) => {
      if (!ativo) return

      const boletos = resultadoBoletos.status === 'fulfilled' ? resultadoBoletos.value : []
      const pagamentos =
        resultadoPagamentos.status === 'fulfilled' ? resultadoPagamentos.value : []
      const lancamentos =
        resultadoLancamentos.status === 'fulfilled' ? resultadoLancamentos.value : []
      const algumErro = [resultadoBoletos, resultadoPagamentos, resultadoLancamentos].some(
        (resultado) => resultado.status === 'rejected',
      )

      setDadosFinanceiros({
        boletos: Array.isArray(boletos) ? boletos : [],
        pagamentos: Array.isArray(pagamentos) ? pagamentos : [],
        lancamentos: Array.isArray(lancamentos) ? lancamentos : [],
        carregando: false,
        erro: algumErro ? 'Alguns dados dos gráficos não puderam ser carregados.' : '',
      })
    })

    return () => {
      ativo = false
    }
  }, [podeVerIndicadores])

  const hoje = hojeIso()

  const boletosValidos = useMemo(
    () => dadosFinanceiros.boletos.filter(boletoAtivo),
    [dadosFinanceiros.boletos],
  )

  const emAtraso = useMemo(
    () => boletosValidos.filter((boleto) => boletoEmAtraso(boleto, hoje)),
    [boletosValidos, hoje],
  )

  const totalAtrasado = useMemo(
    () => emAtraso.reduce((soma, boleto) => soma + (Number(boleto.valorBoleto) || 0), 0),
    [emAtraso],
  )

  const arrecadacaoPorMes = useMemo(() => {
    const meses = MESES_CURTOS.map((rotulo, indice) => ({
      chave: indice + 1,
      rotulo,
      rotuloCompleto: MESES_COMPLETOS[indice],
      quantidade: 0,
      valor: 0,
    }))

    dadosFinanceiros.pagamentos.forEach((pagamento) => {
      if (pagamento.ativo === false || pagamento.status === 'ESTORNADO') return
      const data = String(pagamento.dataPagamento || '')
      if (Number(data.slice(0, 4)) !== EXERCICIO_ATUAL) return
      const numeroMes = Number(data.slice(5, 7))
      if (numeroMes < 1 || numeroMes > 12) return

      const mes = meses[numeroMes - 1]
      mes.quantidade += 1
      mes.valor += Number(pagamento.valorPago) || 0
    })

    return meses
  }, [dadosFinanceiros.pagamentos])

  const totalArrecadadoAno = arrecadacaoPorMes.reduce((soma, mes) => soma + mes.valor, 0)

  const distribuicaoStatus = useMemo(() => {
    const grupos = [
      {
        rotulo: 'Pago',
        valor: 0,
        quantidade: 0,
        cor: 'var(--color-accent-green)',
      },
      {
        rotulo: 'A vencer',
        valor: 0,
        quantidade: 0,
        cor: 'var(--color-accent-gold)',
      },
      {
        rotulo: 'Em atraso',
        valor: 0,
        quantidade: 0,
        cor: 'var(--color-danger)',
      },
    ]

    boletosValidos.forEach((boleto) => {
      let grupo = null
      if (boleto.status === 'PAGO') grupo = grupos[0]
      else if (boletoEmAtraso(boleto, hoje)) grupo = grupos[2]
      else if (boleto.status === 'PENDENTE') grupo = grupos[1]
      if (!grupo) return

      grupo.quantidade += 1
      grupo.valor += Number(boleto.valorBoleto) || 0
    })

    return grupos
  }, [boletosValidos, hoje])

  const porImposto = useMemo(() => {
    const mapa = new Map()

    dadosFinanceiros.lancamentos.forEach((lancamento) => {
      if (lancamento.ativo === false) return
      if (String(lancamento.ano) !== String(EXERCICIO_ATUAL)) return

      const nome = lancamento.impostoDescricao || 'Tributo não informado'
      const atual = mapa.get(nome) || { rotulo: nome, valor: 0, quantidade: 0 }
      atual.valor += Number(lancamento.valorTotalCalculado) || 0
      atual.quantidade += 1
      mapa.set(nome, atual)
    })

    return [...mapa.values()].sort((a, b) => b.valor - a.valor)
  }, [dadosFinanceiros.lancamentos])

  const formatarValorIndicador = (valor, carregandoValor = carregando) =>
    carregandoValor ? '—' : formatarMoeda(valor)

  const totalAtrasadoExibicao =
    dadosFinanceiros.boletos.length > 0 ? totalAtrasado : resumo.totalVencido

  const indicadores = [
    {
      rotulo: 'Quanto já foi arrecadado',
      valor: formatarValorIndicador(resumo.totalArrecadado),
      nota: 'Pagamentos confirmados no ano',
      icone: 'cifrao',
      variante: 'arrecadado',
    },
    {
      rotulo: 'Quanto falta receber',
      valor: formatarValorIndicador(resumo.totalEmAberto),
      nota: 'Boletos em aberto, em valores originais',
      icone: 'relogio',
      variante: 'aberto',
    },
    {
      rotulo: 'Quanto está atrasado',
      valor: formatarValorIndicador(totalAtrasadoExibicao, dadosFinanceiros.carregando),
      nota: `${emAtraso.length} boleto(s) vencido(s) ou pendente(s) com data passada`,
      icone: 'alerta',
      variante: 'vencido',
    },
    {
      rotulo: 'Total lançado no ano',
      valor: formatarValorIndicador(resumo.totalLancado),
      nota: `Exercício ${EXERCICIO_ATUAL}`,
      icone: 'documento',
      variante: 'lancado',
    },
  ]

  const atalhos = podeVerIndicadores
    ? [
        {
          rotulo: 'Emitir DAM',
          descricao: 'Imprimir guias e códigos de barras',
          rota: '/boletos',
          icone: 'documento',
        },
        {
          rotulo: 'Registrar pagamento',
          descricao: 'Dar baixa em boletos em aberto',
          rota: '/boletos',
          icone: 'cifrao',
        },
        {
          rotulo: 'Ver atrasados',
          descricao: 'Boletos vencidos e pendentes',
          rota: '/boletos',
          estado: { filtro: 'em-atraso' },
          icone: 'alerta',
        },
        {
          rotulo: 'Novo lançamento',
          descricao: 'Lançar tributo para um imóvel',
          rota: '/lancamentos',
          icone: 'lancamentos',
        },
      ]
    : [
        {
          rotulo: 'Contribuintes',
          descricao: 'Cadastrar e consultar pessoas',
          rota: '/contribuintes',
          icone: 'contribuintes',
        },
        {
          rotulo: 'Imóveis',
          descricao: 'Consultar a base imobiliária',
          rota: '/imoveis',
          icone: 'imoveis',
        },
        {
          rotulo: 'Boletos / DAM',
          descricao: 'Consultar guias e códigos',
          rota: '/boletos',
          icone: 'boletos',
        },
        {
          rotulo: 'Mapa Cadastral',
          descricao: 'Ver os imóveis no mapa',
          rota: '/mapa-cadastral',
          icone: 'mapa',
        },
      ]

  function abrirDetalhesArrecadacao() {
    setDetalheGrafico({
      titulo: 'Arrecadação por mês',
      descricao: `Pagamentos confirmados em ${EXERCICIO_ATUAL}, mês a mês.`,
      colunas: [
        { chave: 'mes', rotulo: 'Mês', valor: (linha) => linha.rotuloCompleto },
        { chave: 'quantidade', rotulo: 'Pagamentos', valor: (linha) => linha.quantidade },
        { chave: 'valor', rotulo: 'Valor arrecadado', valor: (linha) => formatarMoeda(linha.valor) },
      ],
      linhas: arrecadacaoPorMes,
    })
  }

  function abrirDetalhesStatus() {
    setDetalheGrafico({
      titulo: 'Situação dos boletos',
      descricao:
        'Boletos emitidos no exercício, incluindo pendentes com vencimento já passado como "Em atraso".',
      colunas: [
        { chave: 'status', rotulo: 'Situação', valor: (linha) => linha.rotulo },
        { chave: 'quantidade', rotulo: 'Boletos', valor: (linha) => linha.quantidade },
        { chave: 'valor', rotulo: 'Valor original', valor: (linha) => formatarMoeda(linha.valor) },
      ],
      linhas: distribuicaoStatus,
    })
  }

  function abrirDetalhesImposto() {
    setDetalheGrafico({
      titulo: 'Valor lançado por imposto',
      descricao: `Lançamentos ativos do exercício ${EXERCICIO_ATUAL}, agrupados por tributo.`,
      colunas: [
        { chave: 'imposto', rotulo: 'Imposto', valor: (linha) => linha.rotulo },
        { chave: 'quantidade', rotulo: 'Lançamentos', valor: (linha) => linha.quantidade },
        { chave: 'valor', rotulo: 'Valor lançado', valor: (linha) => formatarMoeda(linha.valor) },
      ],
      linhas: porImposto,
    })
  }

  return (
    <div className="painel-geral">
      <nav className="trilha-pagina" aria-label="Você está em">
        <span className="trilha-pagina__item">Início</span>
        <span className="trilha-pagina__separador" aria-hidden="true">
          &gt;
        </span>
        <span className="trilha-pagina__item">
          <strong>Painel Geral</strong>
        </span>
      </nav>

      <header className="painel-geral__cabecalho">
        <div>
          <span className="painel-geral__sobretitulo">Central · Bahia</span>
          <h1>Painel geral</h1>
          <p>Visão consolidada da arrecadação e dos cadastros tributários do município.</p>
        </div>
        <div className="painel-geral__contexto">
          {podeVerIndicadores && (
            <button
              type="button"
              className="botao botao--secundario"
              onClick={() => setRelatorioAberto(true)}
            >
              <Icone nome="imprimir" tamanho={16} />
              Relatório para impressão
            </button>
          )}
          <BotaoAjuda tela="Painel Geral" />
          <span className="painel-geral__data">
            <Icone nome="calendario" tamanho={16} />
            {DATA_ATUAL}
          </span>
          <span className="painel-geral__exercicio">Exercício {EXERCICIO_ATUAL}</span>
        </div>
      </header>

      {podeVerIndicadores && (
        <>
          {erro && (
            <div className="alerta alerta--erro" role="alert">
              <Icone nome="alerta" tamanho={18} />
              <span>{erro}</span>
            </div>
          )}

          {dadosFinanceiros.erro && (
            <div className="alerta alerta--info" role="status">
              <Icone nome="info" tamanho={18} />
              <span>{dadosFinanceiros.erro}</span>
            </div>
          )}

          <section aria-labelledby="titulo-indicadores" aria-busy={carregando}>
            <div className="painel-geral__secao-cabecalho">
              <h2 id="titulo-indicadores">Indicadores do exercício</h2>
              <span>
                {carregando
                  ? 'Atualizando indicadores...'
                  : erro
                    ? 'Indicadores indisponíveis'
                    : apiOnline
                      ? 'Dados atualizados'
                      : 'Sem dados'}
              </span>
            </div>
            <div className="painel-geral__kpis">
              {indicadores.map((indicador) => (
                <CardIndicador key={indicador.rotulo} {...indicador} />
              ))}
            </div>
          </section>
        </>
      )}

      {!podeVerIndicadores && (
        <section className="painel-geral__operacional">
          <span className="painel-geral__operacional-icone">
            <Icone nome="contribuintes" tamanho={22} />
          </span>
          <div className="painel-geral__operacional-texto">
            <h2>Atendimento ao contribuinte</h2>
            <p>
              Seu perfil é operacional. Os indicadores financeiros ficam disponíveis apenas para
              Administrador, Gerente do Setor e Fiscal.
            </p>
          </div>
        </section>
      )}

      <section aria-labelledby="titulo-atalhos">
        <div className="painel-geral__secao-cabecalho">
          <h2 id="titulo-atalhos">O que fazer agora</h2>
          <span>Atalhos para as tarefas mais usadas</span>
        </div>
        <div className="painel-geral__atalhos">
          {atalhos.map((atalho) => (
            <Link
              key={atalho.rotulo}
              to={atalho.rota}
              state={atalho.estado}
              className="atalho-rapido"
            >
              <span className="atalho-rapido__icone">
                <Icone nome={atalho.icone} tamanho={22} />
              </span>
              <span className="atalho-rapido__texto">
                <strong>{atalho.rotulo}</strong>
                <span>{atalho.descricao}</span>
              </span>
              <Icone nome="seta" tamanho={16} className="atalho-rapido__seta" />
            </Link>
          ))}
        </div>
      </section>

      {podeVerIndicadores && (
        <section aria-labelledby="titulo-graficos">
          <div className="painel-geral__secao-cabecalho">
            <h2 id="titulo-graficos">Como está o ano</h2>
            <span>Valores originais, sem multa e juros</span>
          </div>

          <LimiteDeErro titulo="Gráficos indisponíveis">
            <div className="painel-geral__graficos">
              <GraficoBarras
                titulo="Arrecadação por mês"
                descricao={`Pagamentos confirmados em ${EXERCICIO_ATUAL}.`}
                itens={
                  totalArrecadadoAno > 0
                    ? arrecadacaoPorMes.map((mes) => ({
                        rotulo: mes.rotulo,
                        valor: mes.valor,
                        nota: `${mes.quantidade} pagamento(s)`,
                      }))
                    : []
                }
                carregando={dadosFinanceiros.carregando}
                mensagemVazia={`Nenhum pagamento confirmado em ${EXERCICIO_ATUAL}. Registre pagamentos na tela de Boletos para acompanhar a arrecadação.`}
                aoVerDetalhes={abrirDetalhesArrecadacao}
                larguraTotal
              />

              <GraficoBarras
                titulo="Situação dos boletos"
                descricao="Pago, a vencer e em atraso."
                itens={
                  boletosValidos.length > 0
                    ? distribuicaoStatus.map((grupo) => ({
                        rotulo: grupo.rotulo,
                        valor: grupo.valor,
                        cor: grupo.cor,
                        nota: `${grupo.quantidade} boleto(s)`,
                      }))
                    : []
                }
                carregando={dadosFinanceiros.carregando}
                mensagemVazia="Nenhum boleto emitido. Emita boletos a partir dos lançamentos para ver a situação."
                aoVerDetalhes={abrirDetalhesStatus}
              />

              <GraficoBarras
                titulo="Valor lançado por imposto"
                descricao={`Lançamentos do exercício ${EXERCICIO_ATUAL}.`}
                itens={porImposto.map((imposto) => ({
                  rotulo: imposto.rotulo,
                  valor: imposto.valor,
                  nota: `${imposto.quantidade} lançamento(s)`,
                }))}
                carregando={dadosFinanceiros.carregando}
                mensagemVazia={`Nenhum lançamento no exercício ${EXERCICIO_ATUAL}. Crie lançamentos para ver a distribuição por imposto.`}
                aoVerDetalhes={abrirDetalhesImposto}
              />
            </div>
          </LimiteDeErro>
        </section>
      )}

      <div className={`painel-geral__grade${podeVerIndicadores ? '' : ' painel-geral__grade--unica'}`}>
        <section className="painel-secao" aria-labelledby="titulo-cadastro">
          <div className="painel-secao__cabecalho">
            <div>
              <h2 id="titulo-cadastro">Resumo cadastral do município</h2>
              <p>Base cadastral e lançamentos do exercício {EXERCICIO_ATUAL}.</p>
            </div>
            <Icone nome="cidade" tamanho={20} />
          </div>

          <dl className="resumo-cadastral">
            <div>
              <dt>Contribuintes ativos</dt>
              <dd>
                {cadastroCarregando
                  ? '—'
                  : cadastro.contribuintesAtivos.toLocaleString('pt-BR')}
              </dd>
            </div>
            <div>
              <dt>Imóveis cadastrados</dt>
              <dd>{cadastroCarregando ? '—' : cadastro.imoveis.toLocaleString('pt-BR')}</dd>
            </div>
            <div>
              <dt>Lançamentos no exercício</dt>
              <dd>
                {cadastroCarregando
                  ? '—'
                  : cadastro.lancamentosExercicio.toLocaleString('pt-BR')}
              </dd>
            </div>
          </dl>

          <div className="resumo-cadastral__acoes">
            <Link to="/boletos" className="botao botao--primario botao--compacto">
              <Icone nome="documento" tamanho={15} />
              Emitir DAM / Boletos
            </Link>
            <Link to="/mapa-cadastral" className="botao botao--secundario botao--compacto">
              <Icone nome="mapa" tamanho={15} />
              Mapa Cadastral
            </Link>
          </div>
        </section>
      </div>

      {detalheGrafico && (
        <LimiteDeErro titulo="Detalhes indisponíveis">
          <ModalDetalhesGrafico
            {...detalheGrafico}
            aoFechar={() => setDetalheGrafico(null)}
          />
        </LimiteDeErro>
      )}

      {relatorioAberto && (
        <LimiteDeErro titulo="Relatório indisponível">
          <ModalRelatorio
            ano={EXERCICIO_ATUAL}
            mesAtual={MES_ATUAL}
            pagamentos={dadosFinanceiros.pagamentos}
            emAtraso={emAtraso}
            lancamentos={dadosFinanceiros.lancamentos}
            contribuintes={contribuintes}
            aoFechar={() => setRelatorioAberto(false)}
          />
        </LimiteDeErro>
      )}
    </div>
  )
}
