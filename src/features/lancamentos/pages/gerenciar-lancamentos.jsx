import { useEffect, useMemo, useState } from 'react'
import { useAutenticacao } from '../../../infrastructure/auth/use-autenticacao.js'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'
import { formatarData, formatarMoeda } from '../../../infrastructure/utils/formatadores.js'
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
  const podeGerenciar = ['ADMIN', 'FISCAL'].includes(sessao?.nivelAcesso)

  const [lancamentos, setLancamentos] = useState([])
  const [imoveis, setImoveis] = useState([])
  const [impostos, setImpostos] = useState([])
  const [boletos, setBoletos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [busca, setBusca] = useState('')
  const [modalAberto, setModalAberto] = useState(false)
  const [lancamentoEmEdicao, setLancamentoEmEdicao] = useState(null)
  const [lancamentoBoletos, setLancamentoBoletos] = useState(null)
  const [versao, setVersao] = useState(0)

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

  const impostosDoExercicio = useMemo(
    () =>
      impostos.filter(
        (imposto) =>
          imposto.ativo !== false && Number(imposto.anoExercicio) === ANO_ATUAL,
      ),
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

  function possuiBoletoPago(lancamentoId) {
    return (boletosPorLancamento.get(String(lancamentoId)) || []).some(
      (boleto) => boleto.status === 'PAGO',
    )
  }

  const lancamentosFiltrados = useMemo(() => {
    const termo = normalizarTexto(busca.trim())
    return [...lancamentos]
      .filter(
        (lancamento) =>
          lancamento.ativo !== false &&
          normalizarTexto(
            `${lancamento.imovelInscricao} ${lancamento.impostoDescricao} ${lancamento.ano}`,
          ).includes(termo),
      )
      .sort((a, b) => Number(b.id) - Number(a.id))
  }, [busca, lancamentos])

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
    if (!window.confirm(`Inativar o lançamento #${lancamento.id}?`)) return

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
        titulo="Lançamentos"
        descricao="Lançamentos tributários por imóvel e imposto, com geração automática das parcelas de boleto."
        icone="lancamentos"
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
          <div className="modulo__tabela-wrapper">
            {carregando ? (
              <div className="modulo__vazio">
                <p>Carregando lançamentos...</p>
              </div>
            ) : lancamentosFiltrados.length === 0 ? (
              <div className="modulo__vazio">
                <span className="modulo__vazio-icone">
                  <Icone nome="lancamentos" tamanho={26} />
                </span>
                <p>Nenhum lançamento ativo encontrado.</p>
              </div>
            ) : (
              <table className="modulo__tabela">
                <thead>
                  <tr>
                    <th scope="col">Nº</th>
                    <th scope="col">Imóvel</th>
                    <th scope="col">Imposto</th>
                    <th scope="col">Exercício</th>
                    <th scope="col">Valor total</th>
                    <th scope="col">Boletos</th>
                    <th scope="col">Lançado em</th>
                    <th scope="col" className="modulo__acoes-coluna">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lancamentosFiltrados.map((lancamento) => {
                    const listaBoletos =
                      boletosPorLancamento.get(String(lancamento.id)) || []
                    const boletoPago = possuiBoletoPago(lancamento.id)

                    return (
                      <tr key={lancamento.id}>
                        <td>
                          <strong className="tabela__destaque">#{lancamento.id}</strong>
                        </td>
                        <td>
                          <div className="lancamento-info">
                            <strong>{lancamento.imovelInscricao || '—'}</strong>
                            <span>Imóvel #{lancamento.imovelId ?? '—'}</span>
                          </div>
                        </td>
                        <td>{lancamento.impostoDescricao || '—'}</td>
                        <td>{lancamento.ano}</td>
                        <td>
                          <span className="lancamento-valor">
                            {formatarMoeda(lancamento.valorTotalCalculado)}
                          </span>
                        </td>
                        <td>
                          <span className="contador-boletos">
                            {listaBoletos.length || lancamento.quantidadeBoletos || 0}
                          </span>
                        </td>
                        <td>{formatarData(lancamento.dataLancamento)}</td>
                        <td className="modulo__acoes-coluna">
                          <div className="acoes-tabela">
                            <button
                              type="button"
                              className="botao-icone"
                              title="Visualizar boletos"
                              aria-label={`Visualizar boletos do lançamento ${lancamento.id}`}
                              disabled={listaBoletos.length === 0}
                              onClick={() => setLancamentoBoletos(lancamento)}
                            >
                              <Icone nome="boletos" tamanho={16} />
                            </button>

                            {podeGerenciar && (
                              <>
                                <button
                                  type="button"
                                  className="botao-icone"
                                  title={
                                    boletoPago
                                      ? 'Não é possível editar: há boleto pago'
                                      : 'Editar lançamento'
                                  }
                                  aria-label={`Editar lançamento ${lancamento.id}`}
                                  disabled={boletoPago}
                                  onClick={() => {
                                    setLancamentoEmEdicao(lancamento)
                                    setModalAberto(true)
                                  }}
                                >
                                  <Icone nome="lapis" tamanho={16} />
                                </button>
                                <button
                                  type="button"
                                  className="botao-icone"
                                  title={
                                    boletoPago
                                      ? 'Não é possível inativar: há boleto pago'
                                      : 'Inativar lançamento'
                                  }
                                  aria-label={`Inativar lançamento ${lancamento.id}`}
                                  disabled={boletoPago}
                                  onClick={() => inativarLancamento(lancamento)}
                                >
                                  <Icone nome="bloqueado" tamanho={16} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        }
        aviso="Ações de criar, editar e inativar exigem ADMIN ou FISCAL. Lançamentos com boleto PAGO não podem ser editados nem inativados."
      />

      {modalAberto && podeGerenciar && (
        <ModalLancamento
          lancamento={lancamentoEmEdicao}
          imoveis={imoveisAtivos}
          impostos={impostosDoExercicio}
          aoFechar={() => {
            setModalAberto(false)
            setLancamentoEmEdicao(null)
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
    </>
  )
}
