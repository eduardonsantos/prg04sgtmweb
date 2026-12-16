import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAutenticacao } from '../../../infrastructure/auth/use-autenticacao.js'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { descreverTotalRegistros } from '../../../infrastructure/api/resposta-api.js'
import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'
import { Selo } from '../../../infrastructure/components/selo.jsx'
import { TabelaFiscal } from '../../../infrastructure/components/tabela-fiscal.jsx'
import { formatarMoeda } from '../../../infrastructure/utils/formatadores.js'
import { useConfirmacao } from '../../../infrastructure/hooks/use-confirmacao.jsx'
import { normalizarTexto } from '../../../infrastructure/utils/texto.js'
import { listarContribuintes } from '../../contribuintes/services/contribuinte-service.js'
import { listarBoletos } from '../../boletos/services/boleto-service.js'
import { listarLancamentos } from '../../lancamentos/services/lancamento-service.js'
import { ModalCND } from '../components/modal-cnd.jsx'
import { ModalImovel } from '../components/modal-imovel.jsx'
import {
  atualizarImovel,
  criarImovel,
  excluirImovel,
  listarImoveis,
} from '../services/imovel-service.js'
import '../styles/imoveis.css'

export function GerenciarImoveis() {
  const { sessao } = useAutenticacao()
  const navegar = useNavigate()
  const { confirmar, elementoConfirmacao } = useConfirmacao()
  const [imoveis, setImoveis] = useState([])
  const [contribuintes, setContribuintes] = useState([])
  const [lancamentos, setLancamentos] = useState([])
  const [boletos, setBoletos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [busca, setBusca] = useState('')
  const [situacaoFiltro, setSituacaoFiltro] = useState('TODOS')
  const [modalAberto, setModalAberto] = useState(false)
  const [imovelEmEdicao, setImovelEmEdicao] = useState(null)
  const [imovelCND, setImovelCND] = useState(null)
  const [versao, setVersao] = useState(0)

  const podeInativar = sessao?.nivelAcesso !== 'ATENDENTE'
  const podeLancar = ['ADMIN', 'GERENTE', 'FISCAL'].includes(sessao?.nivelAcesso)

  useEffect(() => {
    let ativo = true

    Promise.allSettled([
      listarImoveis(),
      listarContribuintes(),
      listarLancamentos(),
      listarBoletos(),
    ]).then(
      ([
        resultadoImoveis,
        resultadoContribuintes,
        resultadoLancamentos,
        resultadoBoletos,
      ]) => {
        if (!ativo) return

        if (resultadoImoveis.status === 'fulfilled') {
          setImoveis(Array.isArray(resultadoImoveis.value) ? resultadoImoveis.value : [])
        } else {
          setErro(resultadoImoveis.reason?.message || 'Não foi possível carregar os imóveis.')
        }

        if (resultadoContribuintes.status === 'fulfilled') {
          setContribuintes(
            Array.isArray(resultadoContribuintes.value) ? resultadoContribuintes.value : [],
          )
        } else if (resultadoImoveis.status === 'fulfilled') {
          setErro('Não foi possível carregar os contribuintes.')
        }

        if (resultadoLancamentos.status === 'fulfilled') {
          setLancamentos(
            Array.isArray(resultadoLancamentos.value) ? resultadoLancamentos.value : [],
          )
        }

        if (resultadoBoletos.status === 'fulfilled') {
          setBoletos(Array.isArray(resultadoBoletos.value) ? resultadoBoletos.value : [])
        }

        setCarregando(false)
      },
    )

    return () => {
      ativo = false
    }
  }, [versao])

  const contribuintesAtivos = useMemo(
    () => contribuintes.filter((contribuinte) => contribuinte.ativo !== false),
    [contribuintes],
  )

  const imovelPossuiDebitosEmAberto = useMemo(() => {
    const lancamentosPorImovel = new Map()
    lancamentos
      .filter((lancamento) => lancamento.ativo !== false)
      .forEach((lancamento) => {
        const lista = lancamentosPorImovel.get(String(lancamento.imovelId)) || []
        lista.push(String(lancamento.id))
        lancamentosPorImovel.set(String(lancamento.imovelId), lista)
      })

    return (imovelId) => {
      const idsLancamentos = new Set(lancamentosPorImovel.get(String(imovelId)) || [])
      return boletos.some(
        (boleto) =>
          boleto.ativo !== false &&
          ['PENDENTE', 'VENCIDO'].includes(boleto.status) &&
          idsLancamentos.has(String(boleto.lancamentoId)),
      )
    }
  }, [boletos, lancamentos])

  const obterBoletosDoImovel = useMemo(() => {
    const lancamentosPorImovel = new Map()
    lancamentos.forEach((lancamento) => {
      const lista = lancamentosPorImovel.get(String(lancamento.imovelId)) || []
      lista.push(String(lancamento.id))
      lancamentosPorImovel.set(String(lancamento.imovelId), lista)
    })

    return (imovel) => {
      const idsLancamentos = new Set(lancamentosPorImovel.get(String(imovel?.id)) || [])
      const inscricao = String(imovel?.inscricaoImobiliaria || '')

      return boletos.filter((boleto) => {
        if (boleto.ativo === false) return false
        if (idsLancamentos.has(String(boleto.lancamentoId))) return true

        const inscricaoBoleto = String(
          boleto.inscricaoImobiliaria || boleto.imovelInscricao || '',
        )
        return Boolean(inscricao) && inscricaoBoleto === inscricao
      })
    }
  }, [boletos, lancamentos])

  const obterContribuinteDoImovel = useMemo(() => {
    const contribuintePorId = new Map(
      contribuintes.map((contribuinte) => [String(contribuinte.id), contribuinte]),
    )
    return (imovel) => contribuintePorId.get(String(imovel?.contribuinteId)) || null
  }, [contribuintes])

  const imoveisFiltrados = useMemo(() => {
    const termo = normalizarTexto(busca.trim())

    return [...imoveis]
      .filter((imovel) => {
        const combinaBusca = normalizarTexto(
          `${imovel.inscricaoImobiliaria} ${imovel.contribuinteNome || ''} ${imovel.endereco?.bairro || ''}`,
        ).includes(termo)
        const combinaSituacao =
          situacaoFiltro === 'TODOS' ||
          (situacaoFiltro === 'ATIVO' ? imovel.ativo !== false : imovel.ativo === false)
        return combinaBusca && combinaSituacao
      })
      .sort((a, b) =>
        String(a.inscricaoImobiliaria).localeCompare(String(b.inscricaoImobiliaria), 'pt-BR'),
      )
  }, [busca, imoveis, situacaoFiltro])

  function recarregar() {
    setCarregando(true)
    setVersao((atual) => atual + 1)
  }

  async function salvarImovel(dados) {
    if (dados.id) {
      await atualizarImovel(dados)
      setSucesso('Imóvel atualizado com sucesso.')
    } else {
      await criarImovel(dados)
      setSucesso('Imóvel criado com sucesso.')
    }
    setErro('')
    recarregar()
  }

  async function inativarImovel(imovel) {
    const confirmado = await confirmar({
      titulo: 'Inativar imóvel',
      mensagem: `Inativar o imóvel "${imovel.inscricaoImobiliaria}"?`,
      detalhe: 'O imóvel deixará de aparecer nas listagens ativas.',
    })
    if (!confirmado) return

    setErro('')
    setSucesso('')
    try {
      await excluirImovel(imovel.id)
      setSucesso('Imóvel inativado com sucesso.')
      recarregar()
    } catch (error) {
      setErro(error.message || 'Não foi possível inativar o imóvel.')
    }
  }

  return (
    <>
      <PaginaModulo
        titulo="Imóveis"
        descricao="Cadastro imobiliário do município, com proprietário, áreas e valor venal."
        icone="imoveis"
        trilha={['Início', 'Cadastros', 'Imóveis']}
        resumo={`Imóveis: ${imoveisFiltrados.length} | Valor venal: ${formatarMoeda(
          imoveisFiltrados.reduce((soma, imovel) => soma + (Number(imovel.valorVenal) || 0), 0),
        )}`}
        avisoRegistros={descreverTotalRegistros(imoveis)}
        acaoCabecalho={
          <button
            type="button"
            className="botao botao--primario"
            onClick={() => {
              setImovelEmEdicao(null)
              setModalAberto(true)
            }}
          >
            <Icone nome="mais" tamanho={18} />
            Novo imóvel
          </button>
        }
        ferramentas={
          <>
            <label className="modulo__busca">
              <Icone nome="busca" tamanho={18} />
              <input
                type="search"
                value={busca}
                onChange={(evento) => setBusca(evento.target.value)}
                placeholder="Buscar por inscrição, proprietário ou bairro..."
                aria-label="Buscar imóveis"
              />
            </label>
            <span className="modulo__contagem">
              <strong>{imoveisFiltrados.length}</strong> imóvel(is)
            </span>
            <label className="modulo__filtro">
              <span className="sr-only">Situação</span>
              <select
                className="campo"
                value={situacaoFiltro}
                onChange={(evento) => setSituacaoFiltro(evento.target.value)}
              >
                <option value="TODOS">Situação: todas</option>
                <option value="ATIVO">Ativo</option>
                <option value="INATIVO">Inativo</option>
              </select>
            </label>
            <button type="button" className="botao botao--primario" onClick={recarregar}>
              <Icone nome="filtro" tamanho={15} />
              Filtrar
            </button>
            <button
              type="button"
              className="botao botao--secundario"
              onClick={() => {
                setBusca('')
                setSituacaoFiltro('TODOS')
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
          </>
        }
        conteudo={
          <TabelaFiscal
            colunas={[
              { chave: 'inscricaoImobiliaria', rotulo: 'Inscrição', tipo: 'destaque' },
              {
                chave: 'contribuinteNome',
                rotulo: 'Proprietário',
                renderizar: (imovel) => (
                  <div className="imovel-info">
                    <strong>{imovel.contribuinteNome || 'Não informado'}</strong>
                    <span>Contribuinte #{imovel.contribuinteId ?? '—'}</span>
                  </div>
                ),
              },
              {
                chave: 'endereco',
                rotulo: 'Bairro',
                renderizar: (imovel) => imovel.endereco?.bairro || '—',
              },
              {
                chave: 'valorVenal',
                rotulo: 'Valor venal',
                renderizar: (imovel) => (
                  <span className="imovel-valor">{formatarMoeda(imovel.valorVenal)}</span>
                ),
              },
              {
                chave: 'ativo',
                rotulo: 'Situação',
                renderizar: (imovel) => (
                  <Selo tom={imovel.ativo === false ? 'vencido' : 'pago'}>
                    {imovel.ativo === false ? 'Inativo' : 'Ativo'}
                  </Selo>
                ),
              },
            ]}
            linhas={imoveisFiltrados}
            carregando={carregando}
            mensagemVazia="Nenhum imóvel encontrado."
            iconeVazio="imoveis"
            tituloCard={(imovel) => `#${imovel.id} · ${imovel.inscricaoImobiliaria}`}
            acoes={(imovel) => [
              {
                rotulo: 'Lançar tributo',
                icone: 'impostos',
                ocultar: !podeLancar || imovel.ativo === false,
                onClick: () =>
                  navegar('/lancamentos', { state: { imovelId: imovel.id } }),
              },
              {
                rotulo: 'Emitir CND',
                icone: 'documento',
                titulo: 'Emitir Certidão Negativa de Débitos',
                onClick: () => setImovelCND(imovel),
              },
              {
                rotulo: 'Editar',
                icone: 'lapis',
                onClick: () => {
                  setImovelEmEdicao(imovel)
                  setModalAberto(true)
                },
              },
              {
                rotulo: 'Inativar',
                icone: 'bloqueado',
                variante: 'perigo',
                ocultar: !podeInativar || imovel.ativo === false,
                onClick: () => inativarImovel(imovel),
              },
            ]}
          />
        }
        aviso="Quando o valor venal não é informado manualmente, o sistema usa areaTerreno × R$ 500,00 + areaConstruida × R$ 800,00."
      />

      {modalAberto && (
        <ModalImovel
          imovel={imovelEmEdicao}
          contribuintes={contribuintesAtivos}
          possuiDebitosEmAberto={
            imovelEmEdicao ? imovelPossuiDebitosEmAberto(imovelEmEdicao.id) : false
          }
          podeAlterarContribuinte={['ADMIN', 'GERENTE', 'FISCAL'].includes(sessao?.nivelAcesso)}
          aoFechar={() => {
            setModalAberto(false)
            setImovelEmEdicao(null)
          }}
          aoSalvar={salvarImovel}
        />
      )}

      {imovelCND && (
        <ModalCND
          imovel={imovelCND}
          boletos={obterBoletosDoImovel(imovelCND)}
          contribuinte={obterContribuinteDoImovel(imovelCND)}
          aoFechar={() => setImovelCND(null)}
        />
      )}

      {elementoConfirmacao}
    </>
  )
}
