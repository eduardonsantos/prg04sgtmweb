import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { urlApi } from '../../../infrastructure/api/cliente-http.js'
import { useAutenticacao } from '../../../infrastructure/auth/use-autenticacao.js'
import { ROTULOS_PERFIL } from '../../../infrastructure/auth/perfis.js'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { formatarMoeda } from '../../../infrastructure/utils/formatadores.js'
import { CardIndicador } from '../components/card-indicador.jsx'
import { obterResumoDashboard } from '../services/dashboard-servico.js'
import '../styles/painel-geral.css'

const RESUMO_INICIAL = {
  totalLancado: 4280000,
  totalArrecadado: 2845300,
  totalEmAberto: 1120700,
  totalVencido: 314000,
  boletosPorStatus: {
    Pago: 842,
    Pendente: 316,
    Vencido: 128,
    Cancelado: 34,
  },
}

const RESUMO_VAZIO = {
  totalLancado: 0,
  totalArrecadado: 0,
  totalEmAberto: 0,
  totalVencido: 0,
  boletosPorStatus: {},
}

const ATALHOS = [
  {
    rota: '/contribuintes',
    titulo: 'Contribuintes',
    descricao: 'Pessoas físicas e jurídicas cadastradas.',
    icone: 'contribuintes',
  },
  {
    rota: '/imoveis',
    titulo: 'Imóveis',
    descricao: 'Cadastro imobiliário e valores venais.',
    icone: 'imoveis',
  },
  {
    rota: '/impostos',
    titulo: 'Impostos',
    descricao: 'Alíquotas e tributos municipais.',
    icone: 'impostos',
    perfis: ['ADMIN', 'FISCAL'],
  },
  {
    rota: '/lancamentos',
    titulo: 'Lançamentos',
    descricao: 'Exercícios, parcelas e valores.',
    icone: 'lancamentos',
    perfis: ['ADMIN', 'FISCAL'],
  },
  {
    rota: '/boletos',
    titulo: 'Boletos',
    descricao: 'Emissão, status e valores atualizados.',
    icone: 'boletos',
    perfis: ['ADMIN', 'FISCAL'],
  },
  {
    rota: '/pagamentos',
    titulo: 'Pagamentos',
    descricao: 'Baixas, estornos e arrecadação.',
    icone: 'pagamentos',
  },
  {
    rota: '/mapa-cadastral',
    titulo: 'Mapa Cadastral',
    descricao: 'Georreferenciamento de imóveis e situação fiscal.',
    icone: 'mapa',
  },
  {
    rota: '/usuarios',
    titulo: 'Usuários',
    descricao: 'Equipe e níveis de acesso.',
    icone: 'usuarios',
    perfis: ['ADMIN'],
  },
]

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
  const modoDemonstracao = Boolean(sessao?.demonstracao)
  const nivelAcesso = sessao?.nivelAcesso
  const podeVerIndicadores = nivelAcesso === 'ADMIN' || nivelAcesso === 'FISCAL'

  const [resumo, setResumo] = useState(RESUMO_INICIAL)
  const [origem, setOrigem] = useState(podeVerIndicadores ? 'carregando' : 'restrito')
  const [erro, setErro] = useState('')

  const apiOnline = origem === 'api'
  const carregando = origem === 'carregando'

  useEffect(() => {
    if (!podeVerIndicadores) return undefined

    let ativo = true
    setErro('')

    obterResumoDashboard()
      .then(({ resumo: dados, origem: origemDados }) => {
        if (!ativo) return
        const normalizado = normalizarResumo(dados)
        if (normalizado) {
          setResumo({
            ...normalizado,
            boletosPorStatus: normalizado.boletosPorStatus || RESUMO_INICIAL.boletosPorStatus,
          })
          setOrigem(origemDados)
        }
      })
      .catch((error) => {
        if (!ativo) return
        setErro(error.message || 'Não foi possível conectar à API.')
        setOrigem('erro')
        setResumo(RESUMO_VAZIO)
      })

    return () => {
      ativo = false
    }
  }, [modoDemonstracao, podeVerIndicadores])

  const indicadores = [
    {
      rotulo: 'Total lançado',
      valor: formatarMoeda(resumo.totalLancado),
      nota: 'Total do exercício',
      icone: 'documento',
      variante: 'lancado',
    },
    {
      rotulo: 'Total arrecadado',
      valor: formatarMoeda(resumo.totalArrecadado),
      nota: 'Pagamentos confirmados',
      icone: 'cifrao',
      variante: 'arrecadado',
    },
    {
      rotulo: 'Em aberto',
      valor: formatarMoeda(resumo.totalEmAberto),
      nota: 'Boletos pendentes',
      icone: 'relogio',
      variante: 'aberto',
    },
    {
      rotulo: 'Vencido',
      valor: formatarMoeda(resumo.totalVencido),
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

  const atalhosVisiveis = ATALHOS.filter(
    (atalho) => !atalho.perfis || atalho.perfis.includes(nivelAcesso),
  )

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
          {modoDemonstracao && (
            <p className="painel-geral__modo">
              <Icone nome="info" tamanho={16} />
              Modo demonstração local: os dados abaixo são ilustrativos e não vêm da API.
            </p>
          )}

          {erro && (
            <div className="alerta alerta--erro" role="alert">
              <Icone nome="alerta" tamanho={18} />
              <span>{erro}</span>
            </div>
          )}

          <section aria-labelledby="titulo-indicadores">
            <div className="painel-geral__secao-cabecalho">
              <h2 id="titulo-indicadores">Indicadores do exercício</h2>
              <span>
                {carregando
                  ? 'Atualizando indicadores...'
                  : erro
                    ? 'Indicadores indisponíveis'
                    : apiOnline
                      ? 'Dados atualizados pela API'
                      : 'Dados de demonstração'}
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
              ADMIN e FISCAL.
            </p>
          </div>
          <Link to="/contribuintes" className="botao botao--primario">
            Ir para contribuintes <Icone nome="seta" tamanho={16} />
          </Link>
        </section>
      )}

      <section aria-labelledby="titulo-atalhos">
        <div className="painel-geral__secao-cabecalho">
          <h2 id="titulo-atalhos">Acessos rápidos</h2>
          <span>Módulos do SGTM</span>
        </div>
        <div className="atalhos">
          {atalhosVisiveis.map((atalho) => (
            <Link key={atalho.rota} to={atalho.rota} className="atalho">
              <span className="atalho__icone">
                <Icone nome={atalho.icone} tamanho={20} />
              </span>
              <span className="atalho__texto">
                <strong>{atalho.titulo}</strong>
                <span>{atalho.descricao}</span>
              </span>
              <Icone nome="seta" tamanho={16} className="atalho__seta" />
            </Link>
          ))}
        </div>
      </section>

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

        <section className="painel-secao" aria-labelledby="titulo-ambiente">
          <div className="painel-secao__cabecalho">
            <div>
              <h2 id="titulo-ambiente">Ambiente de acesso</h2>
              <p>Informações da sessão atual.</p>
            </div>
            <Icone nome="configuracoes" tamanho={20} />
          </div>
          <dl className="ambiente-lista">
            <div>
              <dt>Perfil</dt>
              <dd>{ROTULOS_PERFIL[nivelAcesso] || nivelAcesso || '—'}</dd>
            </div>
            <div>
              <dt>Modo</dt>
              <dd>{modoDemonstracao ? 'Demonstração local' : 'Autenticado'}</dd>
            </div>
            <div>
              <dt>API do SGTM</dt>
              <dd>
                <span className={`ponto-status${apiOnline ? ' ponto-status--online' : ''}`} />
                {!podeVerIndicadores
                  ? 'Consulta restrita ao perfil'
                  : apiOnline
                    ? 'Conectada'
                    : modoDemonstracao
                      ? 'Modo offline'
                      : 'Sem resposta'}
              </dd>
            </div>
            <div>
              <dt>Endereço da API</dt>
              <dd>
                <code>{urlApi}</code>
              </dd>
            </div>
          </dl>
          <Link to="/mapa-cadastral" className="ambiente-lista__link">
            Abrir Mapa Cadastral <Icone nome="seta" tamanho={15} />
          </Link>
        </section>
      </div>
    </div>
  )
}
