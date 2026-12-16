import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAutenticacao } from '../../../infrastructure/auth/use-autenticacao.js'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { formatarMoeda } from '../../../infrastructure/utils/formatadores.js'
import { listarContribuintes } from '../../contribuintes/services/contribuinte-service.js'
import { listarImoveis } from '../../imoveis/services/imovel-service.js'
import { listarLancamentos } from '../../lancamentos/services/lancamento-service.js'
import { CardIndicador } from '../components/card-indicador.jsx'
import { obterResumoDashboard } from '../services/dashboard-servico.js'
import '../styles/painel-geral.css'

const RESUMO_VAZIO = {
  totalLancado: 0,
  totalArrecadado: 0,
  totalEmAberto: 0,
  totalVencido: 0,
  boletosPorStatus: {},
}

const CORES_STATUS = {
  pago: 'var(--color-accent-green)',
  pendente: 'var(--color-accent-gold)',
  vencido: 'var(--color-danger)',
  cancelado: 'var(--text-secondary)',
}

const AGORA = new Date()
const DATA_ATUAL = AGORA.toLocaleDateString('pt-BR', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
})
const EXERCICIO_ATUAL = AGORA.getFullYear()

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

function formatarStatus(status) {
  const texto = String(status).toLowerCase()
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

function corDoStatus(status) {
  return CORES_STATUS[String(status).toLowerCase()] || 'var(--color-primary)'
}

export function PainelGeral() {
  const { sessao } = useAutenticacao()
  const nivelAcesso = sessao?.nivelAcesso
  const podeVerIndicadores = ['ADMIN', 'GERENTE', 'FISCAL'].includes(nivelAcesso)

  const [resumo, setResumo] = useState(RESUMO_VAZIO)
  const [origem, setOrigem] = useState(podeVerIndicadores ? 'carregando' : 'restrito')
  const [erro, setErro] = useState('')
  const [cadastro, setCadastro] = useState({
    contribuintesAtivos: 0,
    imoveis: 0,
    lancamentosExercicio: 0,
  })
  const [cadastroCarregando, setCadastroCarregando] = useState(true)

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

    Promise.allSettled([listarContribuintes(), listarImoveis(), listarLancamentos()]).then(
      ([resultadoContribuintes, resultadoImoveis, resultadoLancamentos]) => {
        if (!ativo) return

        const contribuintes =
          resultadoContribuintes.status === 'fulfilled' ? resultadoContribuintes.value : []
        const imoveis = resultadoImoveis.status === 'fulfilled' ? resultadoImoveis.value : []
        const lancamentos =
          resultadoLancamentos.status === 'fulfilled' ? resultadoLancamentos.value : []

        setCadastro({
          contribuintesAtivos: contribuintes.filter(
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

  const formatarValorIndicador = (valor) =>
    carregando ? '—' : formatarMoeda(valor)

  const indicadores = [
    {
      rotulo: 'Total lançado',
      valor: formatarValorIndicador(resumo.totalLancado),
      nota: 'Total do exercício',
      icone: 'documento',
      variante: 'lancado',
    },
    {
      rotulo: 'Total arrecadado',
      valor: formatarValorIndicador(resumo.totalArrecadado),
      nota: 'Pagamentos confirmados',
      icone: 'cifrao',
      variante: 'arrecadado',
    },
    {
      rotulo: 'Em aberto',
      valor: formatarValorIndicador(resumo.totalEmAberto),
      nota: 'Boletos pendentes',
      icone: 'relogio',
      variante: 'aberto',
    },
    {
      rotulo: 'Vencido',
      valor: formatarValorIndicador(resumo.totalVencido),
      nota: 'Requer cobrança',
      icone: 'alerta',
      variante: 'vencido',
    },
  ]

  const statusBoletos = Object.entries(resumo.boletosPorStatus || {}).map(([status, quantidade]) => ({
    status: formatarStatus(status),
    quantidade: Number(quantidade) || 0,
  }))
  const totalBoletos = statusBoletos.reduce((total, item) => total + item.quantidade, 0)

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
          <Link to="/contribuintes" className="botao botao--primario">
            Ir para contribuintes <Icone nome="seta" tamanho={16} />
          </Link>
        </section>
      )}

      <div className={`painel-geral__grade${podeVerIndicadores ? '' : ' painel-geral__grade--unica'}`}>
        {podeVerIndicadores && (
        <section className="painel-secao" aria-labelledby="titulo-status">
          <div className="painel-secao__cabecalho">
            <div>
              <h2 id="titulo-status">Resumo por status</h2>
              <p>Distribuição dos boletos emitidos.</p>
            </div>
            <Icone nome="boletos" tamanho={20} />
          </div>
          <ul className="resumo-status">
            {statusBoletos.map((item) => {
              const percentual =
                totalBoletos > 0 ? Math.round((item.quantidade / totalBoletos) * 100) : 0
              return (
                <li
                  key={item.status}
                  className="resumo-status__item"
                  style={{ '--cor': corDoStatus(item.status) }}
                >
                  <div className="resumo-status__linha">
                    <span className="resumo-status__nome">{item.status}</span>
                    <span className="resumo-status__quantidade">
                      {item.quantidade.toLocaleString('pt-BR')} boletos
                    </span>
                    <strong>{percentual}%</strong>
                  </div>
                  <div className="barra-progresso">
                    <span style={{ width: `${percentual}%` }} />
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
        )}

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
    </div>
  )
}
