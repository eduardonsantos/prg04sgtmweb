import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { Modal } from '../../../infrastructure/components/modal.jsx'
import { Selo } from '../../../infrastructure/components/selo.jsx'
import { boletoAtivo, boletoEmAtraso } from '../../../infrastructure/utils/boleto.js'
import { diasDeAtraso, hojeIso } from '../../../infrastructure/utils/datas.js'
import {
  formatarCpfCnpj,
  formatarData,
  formatarDataHora,
  formatarMoeda,
} from '../../../infrastructure/utils/formatadores.js'
import { listarBoletosPorLancamento } from '../../boletos/services/boleto-service.js'
import { obterValorAtualizadoEmCache } from '../../boletos/services/valor-atualizado-cache.js'
import { listarLancamentosPorImovel } from '../../lancamentos/services/lancamento-service.js'
import { listarPagamentos } from '../../pagamentos/services/pagamento-service.js'
import { listarImoveisPorContribuinte, listarImoveis } from '../../imoveis/services/imovel-service.js'
import '../styles/extrato-contribuinte.css'

function bairroDoImovel(imovel) {
  return imovel?.bairro || imovel?.endereco?.bairro || ''
}

function situacaoDoImovel(imovel) {
  const situacao = imovel?.situacao
  if (typeof situacao === 'string' && situacao.trim()) return situacao.trim()
  if (imovel?.ativo === true) return 'Ativo'
  if (imovel?.ativo === false) return 'Inativo'
  return ''
}

/** Preenche campos ausentes do imóvel vinculado com os dados completos do cadastro. */
function combinarImovel(vinculado, completo) {
  const resultado = { ...(completo || {}), ...(vinculado || {}) }
  if (!bairroDoImovel(vinculado) && completo) {
    resultado.bairro = completo.bairro
    resultado.endereco = vinculado?.endereco || completo.endereco
  }
  if (situacaoDoImovel(vinculado) === '' && completo) {
    resultado.ativo = completo.ativo
    resultado.situacao = completo.situacao
  }
  return resultado
}

function LinhaTabela({ linha }) {
  return (
    <tr>
      <td>
        <strong>#{linha.id}</strong>
      </td>
      <td>{linha.inscricao}</td>
      <td>{linha.tributo}</td>
      <td>{formatarData(linha.vencimento)}</td>
      <td>
        {linha.pago ? (
          <Selo tom="pago">Pago</Selo>
        ) : linha.atrasado ? (
          <Selo tom="vencido">Em atraso</Selo>
        ) : (
          <Selo tom="pendente">A vencer</Selo>
        )}
      </td>
      <td className="extrato__numero">{formatarMoeda(linha.valorOriginal)}</td>
      <td className="extrato__numero">
        {linha.pago
          ? formatarMoeda(linha.valorPago)
          : linha.atualizado
            ? formatarMoeda(linha.atualizado.valorTotal)
            : '—'}
      </td>
    </tr>
  )
}

function DocumentoExtrato({
  contribuinte,
  linhas,
  imoveis,
  pagos,
  emAberto,
  emAtraso,
  totalPago,
  totalDevido,
  temValoresAtualizados,
  emitidoEm,
}) {
  const totalEmAberto = emAberto.reduce((soma, linha) => soma + linha.valorOriginal, 0)
  const totalEmAtraso = emAtraso.reduce((soma, linha) => soma + linha.valorOriginal, 0)

  return (
    <div className="extrato__documento">
      <header className="extrato__cabecalho">
        <div>
          <strong>Prefeitura Municipal de Central · Bahia</strong>
          <span>Secretaria Municipal da Fazenda</span>
          <h1>Extrato do contribuinte</h1>
          <p>
            {contribuinte.nome} · CPF/CNPJ {formatarCpfCnpj(contribuinte.cpfCnpj)}
          </p>
        </div>
        <span className="extrato__emissao">Emitido em {emitidoEm}</span>
      </header>

      <section className="extrato__totais">
        <div>
          <span>Total pago</span>
          <strong>{formatarMoeda(totalPago)}</strong>
          <small>{pagos.length} boleto(s)</small>
        </div>
        <div>
          <span>Total em aberto</span>
          <strong>{formatarMoeda(totalEmAberto)}</strong>
          <small>
            {emAberto.length} boleto(s)
            {emAtraso.length > 0
              ? ` · ${emAtraso.length} em atraso (${formatarMoeda(totalEmAtraso)})`
              : ''}
          </small>
        </div>
        <div className="extrato__totais-devido">
          <span>Total devido</span>
          <strong>{formatarMoeda(totalDevido)}</strong>
          <small>
            {temValoresAtualizados
              ? 'Com multa e juros consultados'
              : 'Valores originais, sem multa e juros'}
          </small>
        </div>
      </section>

      <section>
        <h2>Débitos e pagamentos</h2>
        {linhas.length === 0 ? (
          <p className="extrato__vazio">Nenhum boleto emitido para este contribuinte.</p>
        ) : (
          <table className="extrato__tabela">
            <thead>
              <tr>
                <th scope="col">Boleto</th>
                <th scope="col">Inscrição</th>
                <th scope="col">Tributo</th>
                <th scope="col">Vencimento</th>
                <th scope="col">Situação</th>
                <th scope="col" className="extrato__numero">
                  Valor original
                </th>
                <th scope="col" className="extrato__numero">
                  Valor atualizado / pago
                </th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((linha) => (
                <LinhaTabela key={linha.id} linha={linha} />
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section>
        <h2>Imóveis vinculados</h2>
        {imoveis.length === 0 ? (
          <p className="extrato__vazio">Nenhum imóvel vinculado.</p>
        ) : (
          <ul className="extrato__imoveis">
            {imoveis.map((imovel) => {
              const bairro = bairroDoImovel(imovel)
              const situacao = situacaoDoImovel(imovel)
              const inscricao = imovel.inscricaoImobiliaria || 'Sem inscrição'

              return (
                <li key={imovel.id}>
                  <strong>
                    {inscricao}
                    {bairro ? ` — ${bairro}` : ''}
                  </strong>
                  {situacao && <span>{situacao}</span>}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <p className="extrato__rodape">
        Multa e juros são calculados pela API do SGTM no momento da consulta. Valores pagos
        consideram apenas pagamentos confirmados, sem estornos.
      </p>
    </div>
  )
}

/**
 * Extrato do contribuinte: reúne imóveis, lançamentos, boletos e pagamentos.
 * Multa e juros só são consultados sob demanda (botão) e ficam em cache.
 */
export function ModalExtratoContribuinte({ contribuinte, aoFechar }) {
  const [imoveis, setImoveis] = useState([])
  const [lancamentos, setLancamentos] = useState([])
  const [boletos, setBoletos] = useState([])
  const [pagamentos, setPagamentos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [valoresAtualizados, setValoresAtualizados] = useState({})
  const [atualizando, setAtualizando] = useState(false)
  const [emitidoEm] = useState(() => formatarDataHora(new Date()))
  const hoje = hojeIso()

  useEffect(() => {
    let ativo = true

    async function carregar() {
      try {
        const [listaImoveis, listaCompleta, listaPagamentos] = await Promise.all([
          listarImoveisPorContribuinte(contribuinte.id),
          listarImoveis().catch(() => []),
          listarPagamentos(),
        ])

        const completos = Array.isArray(listaCompleta) ? listaCompleta : []
        const porId = new Map(completos.map((imovel) => [String(imovel.id), imovel]))
        const porInscricao = new Map(
          completos
            .filter((imovel) => imovel.inscricaoImobiliaria)
            .map((imovel) => [String(imovel.inscricaoImobiliaria), imovel]),
        )
        const imoveisVinculados = (Array.isArray(listaImoveis) ? listaImoveis : []).map(
          (vinculado) => {
            const completo =
              porId.get(String(vinculado.id)) ||
              porInscricao.get(String(vinculado.inscricaoImobiliaria))
            return combinarImovel(vinculado, completo)
          },
        )

        const listasLancamentos = await Promise.all(
          imoveisVinculados.map((imovel) =>
            listarLancamentosPorImovel(imovel.id).catch(() => []),
          ),
        )
        const listasBoletos = await Promise.all(
          listasLancamentos.flat().map((lancamento) =>
            listarBoletosPorLancamento(lancamento.id).catch(() => []),
          ),
        )

        if (!ativo) return
        setImoveis(imoveisVinculados)
        setLancamentos(listasLancamentos.flat())
        setBoletos(listasBoletos.flat())
        setPagamentos(Array.isArray(listaPagamentos) ? listaPagamentos : [])
        setErro('')
      } catch (error) {
        if (ativo) setErro(error.message || 'Não foi possível carregar o extrato do contribuinte.')
      } finally {
        if (ativo) setCarregando(false)
      }
    }

    carregar()
    return () => {
      ativo = false
    }
  }, [contribuinte.id])

  const pagamentoPorBoleto = useMemo(() => {
    const mapa = new Map()
    pagamentos.forEach((pagamento) => {
      if (pagamento.ativo === false || pagamento.status === 'ESTORNADO') return
      const atual = mapa.get(String(pagamento.boletoId))
      const dataAtual = String(atual?.dataPagamento || '')
      const dataNova = String(pagamento.dataPagamento || '')
      if (!atual || dataNova > dataAtual) mapa.set(String(pagamento.boletoId), pagamento)
    })
    return mapa
  }, [pagamentos])

  const imovelPorId = useMemo(
    () => new Map(imoveis.map((imovel) => [String(imovel.id), imovel])),
    [imoveis],
  )

  const lancamentoPorId = useMemo(
    () => new Map(lancamentos.map((lancamento) => [String(lancamento.id), lancamento])),
    [lancamentos],
  )

  const linhas = useMemo(
    () =>
      boletos
        .filter(boletoAtivo)
        .map((boleto) => {
          const lancamento = lancamentoPorId.get(String(boleto.lancamentoId))
          const imovel = imovelPorId.get(String(lancamento?.imovelId))
          const pagamento = pagamentoPorBoleto.get(String(boleto.id))
          const atrasado = !pagamento && boletoEmAtraso(boleto, hoje)

          return {
            id: boleto.id,
            boleto,
            inscricao: imovel?.inscricaoImobiliaria || lancamento?.imovelInscricao || '—',
            tributo: lancamento?.impostoDescricao || 'Tributo não informado',
            vencimento: boleto.dataVencimento,
            valorOriginal: Number(boleto.valorBoleto) || 0,
            pago: Boolean(pagamento),
            dataPagamento: pagamento?.dataPagamento,
            valorPago: Number(pagamento?.valorPago) || 0,
            atrasado,
            diasAtraso: atrasado ? diasDeAtraso(boleto.dataVencimento) : 0,
            atualizado: valoresAtualizados[String(boleto.id)],
          }
        })
        .sort((a, b) => String(a.vencimento || '').localeCompare(String(b.vencimento || ''))),
    [boletos, hoje, imovelPorId, lancamentoPorId, pagamentoPorBoleto, valoresAtualizados],
  )

  const emAberto = linhas.filter((linha) => !linha.pago)
  const emAtraso = emAberto.filter((linha) => linha.atrasado)
  const pagos = linhas.filter((linha) => linha.pago)

  const totalPago = pagos.reduce((soma, linha) => soma + linha.valorPago, 0)
  const totalDevido = emAberto.reduce(
    (soma, linha) => soma + (Number(linha.atualizado?.valorTotal) || linha.valorOriginal),
    0,
  )

  async function atualizarAtrasados() {
    if (emAtraso.length === 0) return
    setAtualizando(true)
    setErro('')

    const resultados = await Promise.allSettled(
      emAtraso.map((linha) =>
        obterValorAtualizadoEmCache(linha.boleto.id).then((dados) => [linha.id, dados]),
      ),
    )

    const proximos = {}
    let falhou = false
    resultados.forEach((resultado) => {
      if (resultado.status === 'fulfilled') {
        const [id, dados] = resultado.value
        proximos[String(id)] = dados
      } else {
        falhou = true
      }
    })

    setValoresAtualizados((atuais) => ({ ...atuais, ...proximos }))
    if (falhou) setErro('Alguns valores atualizados não puderam ser consultados.')
    setAtualizando(false)
  }

  const propsDocumento = {
    contribuinte,
    linhas,
    imoveis,
    pagos,
    emAberto,
    emAtraso,
    totalPago,
    totalDevido,
    temValoresAtualizados: Object.keys(valoresAtualizados).length > 0,
    emitidoEm,
  }

  return (
    <>
      <Modal
        titulo="Extrato do contribuinte"
        sobretitulo={contribuinte.nome}
        aoFechar={aoFechar}
        largura="ampla"
        className="modal__caixa--extrato"
      >
        {erro && (
          <div className="alerta alerta--erro" role="alert">
            {erro}
          </div>
        )}

        {carregando ? (
          <p className="extrato__estado">Carregando extrato...</p>
        ) : (
          <>
            <div className="extrato__acoes">
              <button
                type="button"
                className="botao botao--secundario"
                onClick={atualizarAtrasados}
                disabled={atualizando || emAtraso.length === 0}
              >
                <Icone nome="relogio" tamanho={16} />
                {atualizando ? 'Consultando...' : 'Atualizar valores em atraso'}
              </button>
              <button
                type="button"
                className="botao botao--primario"
                onClick={() => window.print()}
              >
                <Icone nome="imprimir" tamanho={16} />
                Imprimir extrato
              </button>
            </div>

            <div className="extrato__previa">
              <DocumentoExtrato {...propsDocumento} />
            </div>
          </>
        )}

        <div className="formulario__acoes">
          <button type="button" className="botao botao--secundario" onClick={aoFechar}>
            Fechar
          </button>
        </div>
      </Modal>

      {createPortal(
        <div className="extrato-print" aria-hidden="true">
          <DocumentoExtrato {...propsDocumento} />
        </div>,
        document.body,
      )}
    </>
  )
}
