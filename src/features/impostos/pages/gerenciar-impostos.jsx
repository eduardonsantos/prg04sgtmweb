import { useEffect, useMemo, useState } from 'react'
import { useAutenticacao } from '../../../infrastructure/auth/use-autenticacao.js'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { descreverTotalRegistros } from '../../../infrastructure/api/resposta-api.js'
import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'
import { TabelaFiscal } from '../../../infrastructure/components/tabela-fiscal.jsx'
import { useConfirmacao } from '../../../infrastructure/hooks/use-confirmacao.jsx'
import { normalizarTexto } from '../../../infrastructure/utils/texto.js'
import { ModalIptu } from '../components/modal-iptu.jsx'
import {
  atualizarImposto,
  criarImposto,
  excluirImposto,
  listarImpostos,
} from '../services/imposto-service.js'
import '../styles/impostos.css'

function formatarPercentual(valor) {
  if (valor === null || valor === undefined || valor === '') return '—'
  return `${Number(valor).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  })}%`
}

export function GerenciarImpostos() {
  const { sessao } = useAutenticacao()
  const podeGerenciar = ['ADMIN', 'GERENTE'].includes(sessao?.nivelAcesso)
  const { confirmar, elementoConfirmacao } = useConfirmacao()

  const [impostos, setImpostos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [busca, setBusca] = useState('')
  const [exercicioFiltro, setExercicioFiltro] = useState('TODOS')
  const [modalAberto, setModalAberto] = useState(false)
  const [impostoEmEdicao, setImpostoEmEdicao] = useState(null)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    let ativo = true

    listarImpostos()
      .then((dados) => {
        if (!ativo) return
        setImpostos(Array.isArray(dados) ? dados : [])
        setErro('')
      })
      .catch((error) => {
        if (ativo) setErro(error.message || 'Não foi possível carregar os impostos.')
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [versao])

  const exercicios = useMemo(
    () =>
      [...new Set(impostos.map((imposto) => imposto.anoExercicio).filter(Boolean))].sort(
        (a, b) => Number(b) - Number(a),
      ),
    [impostos],
  )

  const impostosFiltrados = useMemo(() => {
    const termo = normalizarTexto(busca.trim())
    return [...impostos]
      .filter(
        (imposto) =>
          imposto.ativo !== false &&
          normalizarTexto(`${imposto.descricao} ${imposto.anoExercicio}`).includes(termo) &&
          (exercicioFiltro === 'TODOS' ||
            String(imposto.anoExercicio) === exercicioFiltro),
      )
      .sort((a, b) => Number(b.anoExercicio) - Number(a.anoExercicio))
  }, [busca, exercicioFiltro, impostos])

  function recarregar() {
    setCarregando(true)
    setVersao((atual) => atual + 1)
  }

  async function salvarImposto(dados) {
    if (dados.id) {
      await atualizarImposto(dados)
      setSucesso('Imposto atualizado com sucesso.')
    } else {
      await criarImposto(dados)
      setSucesso('Imposto criado com sucesso.')
    }
    setErro('')
    recarregar()
  }

  async function inativarImposto(imposto) {
    const confirmado = await confirmar({
      titulo: 'Inativar imposto',
      mensagem: `Inativar o imposto "${imposto.descricao}"?`,
      detalhe: 'Ele deixará de aparecer nas listagens de impostos ativos.',
    })
    if (!confirmado) return

    setErro('')
    setSucesso('')
    try {
      await excluirImposto(imposto.id)
      setSucesso('Imposto inativado com sucesso.')
      recarregar()
    } catch (error) {
      setErro(error.message || 'Não foi possível inativar o imposto.')
    }
  }

  return (
    <>
      <PaginaModulo
        titulo="Impostos"
        descricao="Configuração dos impostos e taxas municipais: exercício, alíquota do terreno e alíquota da construção."
        icone="impostos"
        trilha={['Início', 'Cadastros', 'Impostos']}
        resumo={`Impostos ativos: ${impostosFiltrados.length} | Exercícios: ${exercicios.length}`}
        avisoRegistros={descreverTotalRegistros(impostos)}
        acaoCabecalho={
          podeGerenciar ? (
            <button
              type="button"
              className="botao botao--primario"
              onClick={() => {
                setImpostoEmEdicao(null)
                setModalAberto(true)
              }}
            >
              <Icone nome="mais" tamanho={18} />
              Adicionar imposto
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
                placeholder="Buscar por descrição ou exercício..."
                aria-label="Buscar impostos"
              />
            </label>
            <span className="modulo__contagem">
              <strong>{impostosFiltrados.length}</strong> imposto(s) ativo(s)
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
            <button type="button" className="botao botao--primario" onClick={recarregar}>
              <Icone nome="filtro" tamanho={15} />
              Filtrar
            </button>
            <button
              type="button"
              className="botao botao--secundario"
              onClick={() => {
                setBusca('')
                setExercicioFiltro('TODOS')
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
            {!podeGerenciar && (
              <div className="alerta alerta--info" role="status">
                Modo somente consulta: a criação e a edição de alíquotas e impostos são
                exclusivas do Gerente do Setor ou do Administrador.
              </div>
            )}
          </>
        }
        conteudo={
          <TabelaFiscal
            colunas={[
              {
                chave: 'descricao',
                rotulo: 'Descrição',
                renderizar: (imposto) => (
                  <div className="imposto-info">
                    <strong>{imposto.descricao}</strong>
                    <span>ID {imposto.id}</span>
                  </div>
                ),
              },
              { chave: 'anoExercicio', rotulo: 'Exercício' },
              {
                chave: 'aliquotaTerreno',
                rotulo: 'Alíq. terreno',
                renderizar: (imposto) => (
                  <span className="percentual">{formatarPercentual(imposto.aliquotaTerreno)}</span>
                ),
              },
              {
                chave: 'aliquotaConstrucao',
                rotulo: 'Alíq. construção',
                renderizar: (imposto) => (
                  <span className="percentual">
                    {formatarPercentual(imposto.aliquotaConstrucao)}
                  </span>
                ),
              },
            ]}
            linhas={impostosFiltrados}
            carregando={carregando}
            mensagemVazia="Nenhum imposto ativo encontrado."
            iconeVazio="impostos"
            tituloCard={(imposto) => `#${imposto.id} · ${imposto.descricao}`}
            acoes={(imposto) =>
              podeGerenciar
                ? [
                    {
                      rotulo: 'Editar',
                      icone: 'lapis',
                      onClick: () => {
                        setImpostoEmEdicao(imposto)
                        setModalAberto(true)
                      },
                    },
                    {
                      rotulo: 'Inativar',
                      icone: 'bloqueado',
                      variante: 'perigo',
                      onClick: () => inativarImposto(imposto),
                    },
                  ]
                : []
            }
          />
        }
        aviso="A criação e a edição de alíquotas e impostos são exclusivas do Gerente do Setor ou do Administrador."
      />

      {modalAberto && podeGerenciar && (
        <ModalIptu
          imposto={impostoEmEdicao}
          aoFechar={() => {
            setModalAberto(false)
            setImpostoEmEdicao(null)
          }}
          aoSalvar={salvarImposto}
        />
      )}

      {elementoConfirmacao}
    </>
  )
}
