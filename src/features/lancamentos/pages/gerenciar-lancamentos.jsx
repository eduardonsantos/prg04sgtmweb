import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAutenticacao } from '../../../infrastructure/auth/use-autenticacao.js'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { descreverTotalRegistros } from '../../../infrastructure/api/resposta-api.js'
import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'
import { TabelaFiscal } from '../../../infrastructure/components/tabela-fiscal.jsx'
import { formatarData, formatarMoeda } from '../../../infrastructure/utils/formatadores.js'
import { useConfirmacao } from '../../../infrastructure/hooks/use-confirmacao.jsx'
import { normalizarTexto } from '../../../infrastructure/utils/texto.js'
import { listarBoletos } from '../../boletos/services/boleto-service.js'
import { listarImoveis } from '../../imoveis/services/imovel-service.js'
import { listarImpostos } from '../../impostos/services/imposto-service.js'
import { ModalBoletosLancamento } from '../components/modal-boletos-lancamento.jsx'
import { ModalLancamento } from '../components/modal-lancamento.jsx'
import {
  atualizarLancamento,
  criarLancamento,
  excluirLancamento,
  listarLancamentos,
} from '../services/lancamento-service.js'
import '../styles/lancamentos.css'

const ANO_ATUAL = new Date().getFullYear()

export function GerenciarLancamentos() {
  const { sessao } = useAutenticacao()
  const localizacao = useLocation()
  const navegar = useNavigate()
  const podeGerenciar = ['ADMIN', 'GERENTE', 'FISCAL'].includes(sessao?.nivelAcesso)
  const { confirmar, elementoConfirmacao } = useConfirmacao()

  const [lancamentos, setLancamentos] = useState([])
  const [imoveis, setImoveis] = useState([])
  const [impostos, setImpostos] = useState([])
  const [boletos, setBoletos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [busca, setBusca] = useState('')
  const [exercicioFiltro, setExercicioFiltro] = useState('TODOS')
  const [tributoFiltro, setTributoFiltro] = useState('TODOS')
  const [modalAberto, setModalAberto] = useState(
    () => Boolean(localizacao.state?.imovelId) && podeGerenciar,
  )
  const [lancamentoEmEdicao, setLancamentoEmEdicao] = useState(null)
  const [lancamentoBoletos, setLancamentoBoletos] = useState(null)
  const [imovelIdInicial, setImovelIdInicial] = useState(() =>
    podeGerenciar ? localizacao.state?.imovelId ?? null : null,
  )
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    if (!localizacao.state?.imovelId) return
    navegar(localizacao.pathname, { replace: true, state: null })
  }, [localizacao, navegar])

  useEffect(() => {
    let ativo = true

    Promise.allSettled([
      listarLancamentos(),
      listarImoveis(),
      listarImpostos(),
      listarBoletos(),
    ]).then(([resultadoLancamentos, resultadoImoveis, resultadoImpostos, resultadoBoletos]) => {
      if (!ativo) return

      if (resultadoLancamentos.status === 'fulfilled') {
        setLancamentos(Array.isArray(resultadoLancamentos.value) ? resultadoLancamentos.value : [])
      } else {
        setErro(resultadoLancamentos.reason?.message || 'Não foi possível carregar os lançamentos.')
      }

      if (resultadoImoveis.status === 'fulfilled') {
        setImoveis(Array.isArray(resultadoImoveis.value) ? resultadoImoveis.value : [])
      }

      if (resultadoImpostos.status === 'fulfilled') {
        setImpostos(Array.isArray(resultadoImpostos.value) ? resultadoImpostos.value : [])
      }

      if (resultadoBoletos.status === 'fulfilled') {
        setBoletos(Array.isArray(resultadoBoletos.value) ? resultadoBoletos.value : [])
      }

      setCarregando(false)
    })

    return () => {
      ativo = false
    }
  }, [versao])

  const imoveisAtivos = useMemo(
    () => imoveis.filter((imovel) => imovel.ativo !== false),
    [imoveis],
  )

  const impostosAtivos = useMemo(
    () => impostos.filter((imposto) => imposto.ativo !== false),
    [impostos],
  )

  const boletosPorLancamento = useMemo(() => {
    const mapa = new Map()
    boletos.forEach((boleto) => {
      const chave = String(boleto.lancamentoId)
      const lista = mapa.get(chave) || []
      lista.push(boleto)
      mapa.set(chave, lista)
    })
    return mapa
  }, [boletos])

  const imovelPorId = useMemo(
    () => new Map(imoveis.map((imovel) => [String(imovel.id), imovel])),
    [imoveis],
  )

  function possuiBoletoPago(lancamentoId) {
    return (boletosPorLancamento.get(String(lancamentoId)) || []).some(
      (boleto) => boleto.status === 'PAGO',
    )
  }

  function vencimentoDoLancamento(lancamentoId) {
    const datas = (boletosPorLancamento.get(String(lancamentoId)) || [])
      .filter((boleto) => boleto.ativo !== false)
      .map((boleto) => boleto.dataVencimento)
      .filter(Boolean)
      .sort()
    return datas[0] ? formatarData(datas[0]) : '—'
  }

  const exercicios = useMemo(
    () =>
      [...new Set(lancamentos.map((lancamento) => lancamento.ano).filter(Boolean))].sort(
        (a, b) => Number(b) - Number(a),
      ),
    [lancamentos],
  )

  const tributos = useMemo(
    () =>
      [...new Set(lancamentos.map((lancamento) => lancamento.impostoDescricao).filter(Boolean))].sort(
        (a, b) => a.localeCompare(b, 'pt-BR'),
      ),
    [lancamentos],
  )

  const lancamentosFiltrados = useMemo(() => {
    const termo = normalizarTexto(busca.trim())
    return [...lancamentos]
      .filter(
        (lancamento) =>
          lancamento.ativo !== false &&
          normalizarTexto(
            `${lancamento.imovelInscricao} ${lancamento.impostoDescricao} ${lancamento.ano}`,
          ).includes(termo) &&
          (exercicioFiltro === 'TODOS' || String(lancamento.ano) === exercicioFiltro) &&
          (tributoFiltro === 'TODOS' || lancamento.impostoDescricao === tributoFiltro),
      )
      .sort((a, b) => Number(b.id) - Number(a.id))
  }, [busca, exercicioFiltro, lancamentos, tributoFiltro])

  const exercicioResumo =
    exercicioFiltro !== 'TODOS' ? exercicioFiltro : String(ANO_ATUAL)

  const resumoLancamentos = useMemo(() => {
    const doExercicio = lancamentos.filter(
      (lancamento) =>
        lancamento.ativo !== false && String(lancamento.ano) === exercicioResumo,
    )
    const totalLancado = doExercicio.reduce(
      (soma, lancamento) => soma + (Number(lancamento.valorTotalCalculado) || 0),
      0,
    )
    const guias = doExercicio.reduce((soma, lancamento) => {
      const quantidade =
        (boletosPorLancamento.get(String(lancamento.id)) || []).length ||
        lancamento.quantidadeBoletos ||
        0
      return soma + quantidade
    }, 0)

    return `Total Lançado: ${formatarMoeda(totalLancado)} | Guias: ${guias} | Exercício: ${exercicioResumo}`
  }, [boletosPorLancamento, exercicioResumo, lancamentos])

  function limparFiltros() {
    setBusca('')
    setExercicioFiltro('TODOS')
    setTributoFiltro('TODOS')
  }

  function recarregar() {
    setCarregando(true)
    setVersao((atual) => atual + 1)
  }

  async function salvarLancamento(dados) {
    if (dados.id) {
      await atualizarLancamento(dados)
      setSucesso('Lançamento atualizado com sucesso.')
    } else {
      await criarLancamento(dados)
      setSucesso('Lançamento criado e boletos gerados com sucesso.')
    }
    setErro('')
    recarregar()
  }

  async function inativarLancamento(lancamento) {
    const confirmado = await confirmar({
      titulo: 'Inativar lançamento',
      mensagem: `Inativar o lançamento #${lancamento.id}?`,
      detalhe: 'Os boletos vinculados também serão inativados.',
    })
    if (!confirmado) return

    setErro('')
    setSucesso('')
    try {
      await excluirLancamento(lancamento.id)
      setSucesso('Lançamento inativado com sucesso.')
      recarregar()
    } catch (error) {
      setErro(error.message || 'Não foi possível inativar o lançamento.')
    }
  }

  return (
    <>
      <PaginaModulo
        titulo="Lançamentos Tributários"
        descricao="Lançamentos tributários por imóvel e imposto, com geração automática das parcelas de boleto."
        icone="lancamentos"
        trilha={['Início', 'Tributação', 'Lançamentos']}
        resumo={resumoLancamentos}
        avisoRegistros={descreverTotalRegistros(lancamentos)}
        acaoCabecalho={
          podeGerenciar ? (
            <button
              type="button"
              className="botao botao--primario"
              onClick={() => {
                setLancamentoEmEdicao(null)
                setModalAberto(true)
              }}
            >
              <Icone nome="mais" tamanho={18} />
              Novo lançamento
            </button>
          ) : null
        }
        ferramentas={
          <>
            <label className="modulo__busca">
              <Icone nome="busca" tamanho={18} />
              <input
                type="search"
                value={busca}
                onChange={(evento) => setBusca(evento.target.value)}
                placeholder="Buscar por inscrição, imposto ou exercício..."
                aria-label="Buscar lançamentos"
              />
            </label>
            <span className="modulo__contagem">
              <strong>{lancamentosFiltrados.length}</strong> lançamento(s)
            </span>
            <label className="modulo__filtro">
              <span className="sr-only">Exercício</span>
              <select
                className="campo"
                value={exercicioFiltro}
                onChange={(evento) => setExercicioFiltro(evento.target.value)}
              >
                <option value="TODOS">Exercício: todos</option>
                {exercicios.map((exercicio) => (
                  <option key={exercicio} value={exercicio}>
                    {exercicio}
                  </option>
                ))}
              </select>
            </label>
            <label className="modulo__filtro">
              <span className="sr-only">Tributo</span>
              <select
                className="campo"
                value={tributoFiltro}
                onChange={(evento) => setTributoFiltro(evento.target.value)}
              >
                <option value="TODOS">Tributo: todos</option>
                {tributos.map((tributo) => (
                  <option key={tributo} value={tributo}>
                    {tributo}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="botao botao--primario" onClick={recarregar}>
              <Icone nome="filtro" tamanho={15} />
              Filtrar
            </button>
            <button type="button" className="botao botao--secundario" onClick={limparFiltros}>
              <Icone nome="fechar" tamanho={15} />
              Limpar
            </button>
            <button type="button" className="botao botao--secundario" onClick={limparFiltros}>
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
            {!podeGerenciar && (
              <div className="alerta alerta--info" role="status">
                Seu perfil tem acesso somente para consulta dos lançamentos.
              </div>
            )}
          </>
        }
        conteudo={
          <TabelaFiscal
            colunas={[
              {
                chave: 'id',
                rotulo: 'Nº',
                renderizar: (lancamento) => (
                  <strong className="tabela__destaque">#{lancamento.id}</strong>
                ),
              },
              {
                chave: 'imovelInscricao',
                rotulo: 'Imóvel',
                renderizar: (lancamento) => (
                  <div className="lancamento-info">
                    <strong>{lancamento.imovelInscricao || '—'}</strong>
                    <span>Imóvel #{lancamento.imovelId ?? '—'}</span>
                  </div>
                ),
              },
              {
                chave: 'contribuinte',
                rotulo: 'Contribuinte',
                renderizar: (lancamento) =>
                  imovelPorId.get(String(lancamento.imovelId))?.contribuinteNome || '—',
              },
              { chave: 'impostoDescricao', rotulo: 'Imposto' },
              { chave: 'ano', rotulo: 'Exercício' },
              {
                chave: 'vencimento',
                rotulo: 'Vencimento',
                renderizar: (lancamento) => vencimentoDoLancamento(lancamento.id),
              },
              {
                chave: 'valorTotalCalculado',
                rotulo: 'Valor total',
                renderizar: (lancamento) => (
                  <span className="lancamento-valor">
                    {formatarMoeda(lancamento.valorTotalCalculado)}
                  </span>
                ),
              },
              {
                chave: 'quantidadeBoletos',
                rotulo: 'Boletos',
                renderizar: (lancamento) => (
                  <span className="contador-boletos">
                    {(boletosPorLancamento.get(String(lancamento.id)) || []).length ||
                      lancamento.quantidadeBoletos ||
                      0}
                  </span>
                ),
              },
              {
                chave: 'dataLancamento',
                rotulo: 'Lançado em',
                renderizar: (lancamento) => formatarData(lancamento.dataLancamento),
              },
            ]}
            linhas={lancamentosFiltrados}
            carregando={carregando}
            mensagemVazia="Nenhum lançamento ativo encontrado."
            iconeVazio="lancamentos"
            tituloCard={(lancamento) =>
              `#${lancamento.id} · ${lancamento.imovelInscricao || 'Sem inscrição'}`
            }
            acoes={(lancamento) => {
              const listaBoletos = boletosPorLancamento.get(String(lancamento.id)) || []
              const boletoPago = possuiBoletoPago(lancamento.id)

              return [
                {
                  rotulo: 'Emitir DAM',
                  icone: 'boletos',
                  onClick: () => setLancamentoBoletos(lancamento),
                  desabilitado: listaBoletos.length === 0,
                  titulo:
                    listaBoletos.length === 0
                      ? 'Nenhum boleto gerado para este lançamento'
                      : 'Visualizar boletos',
                },
                ...(podeGerenciar
                  ? [
                      {
                        rotulo: 'Detalhar',
                        icone: 'lapis',
                        desabilitado: boletoPago,
                        titulo: boletoPago
                          ? 'Não é possível editar: há boleto pago'
                          : 'Editar lançamento',
                        onClick: () => {
                          setLancamentoEmEdicao(lancamento)
                          setModalAberto(true)
                        },
                      },
                      {
                        rotulo: 'Inativar',
                        icone: 'bloqueado',
                        variante: 'perigo',
                        desabilitado: boletoPago,
                        titulo: boletoPago
                          ? 'Não é possível inativar: há boleto pago'
                          : 'Inativar lançamento',
                        onClick: () => inativarLancamento(lancamento),
                      },
                    ]
                  : []),
              ]
            }}
          />
        }
        aviso="Ações de criar, editar e inativar exigem Administrador, Gerente do Setor ou Fiscal. Lançamentos com boleto PAGO não podem ser editados nem inativados."
      />

      {modalAberto && podeGerenciar && (
        <ModalLancamento
          lancamento={lancamentoEmEdicao}
          imovelIdInicial={imovelIdInicial}
          imoveis={imoveisAtivos}
          impostos={impostosAtivos}
          aoFechar={() => {
            setModalAberto(false)
            setLancamentoEmEdicao(null)
            setImovelIdInicial(null)
          }}
          aoSalvar={salvarLancamento}
        />
      )}

      {lancamentoBoletos && (
        <ModalBoletosLancamento
          lancamento={lancamentoBoletos}
          aoFechar={() => setLancamentoBoletos(null)}
        />
      )}

      {elementoConfirmacao}
    </>
  )
}
