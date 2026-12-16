import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { Modal } from '../../../infrastructure/components/modal.jsx'
import { diasDeAtraso } from '../../../infrastructure/utils/datas.js'
import { formatarData, formatarDataHora, formatarMoeda } from '../../../infrastructure/utils/formatadores.js'

const MESES = [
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

function ConteudoRelatorio({
  ano,
  periodoSelecionado,
  meses,
  totalPeriodo,
  inadimplentes,
  totalInadimplente,
  emitidoEm,
}) {
  const quantidadePagamentos = meses.reduce((soma, mes) => soma + mes.quantidade, 0)

  return (
    <div className="relatorio__documento">
      <header className="relatorio__cabecalho">
        <div>
          <strong>Prefeitura Municipal de Central · Bahia</strong>
          <span>Secretaria Municipal da Fazenda</span>
          <h1>Relatório de arrecadação e inadimplência</h1>
          <p>
            Exercício {ano} · Período: {periodoSelecionado}
          </p>
        </div>
        <span className="relatorio__emissao">Emitido em {emitidoEm}</span>
      </header>

      <section className="relatorio__secao">
        <h2>1. Arrecadação por mês</h2>
        <table className="relatorio__tabela">
          <thead>
            <tr>
              <th scope="col">Mês</th>
              <th scope="col">Pagamentos</th>
              <th scope="col">Valor arrecadado</th>
            </tr>
          </thead>
          <tbody>
            {meses.map((mes) => (
              <tr key={mes.chave}>
                <td>{mes.rotulo}</td>
                <td>{mes.quantidade}</td>
                <td>{formatarMoeda(mes.valor)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total do período</th>
              <td>{quantidadePagamentos}</td>
              <td>{formatarMoeda(totalPeriodo)}</td>
            </tr>
          </tfoot>
        </table>
      </section>

      <section className="relatorio__secao">
        <h2>2. Inadimplentes</h2>
        <p className="relatorio__descricao">
          Boletos com status VENCIDO ou PENDENTE com vencimento já passado. Valores originais,
          sem multa e juros.
        </p>

        {inadimplentes.length === 0 ? (
          <p className="relatorio__vazio">Nenhum boleto em atraso no exercício.</p>
        ) : (
          <>
            <table className="relatorio__tabela">
              <thead>
                <tr>
                  <th scope="col">Contribuinte</th>
                  <th scope="col">Inscrição</th>
                  <th scope="col">Tributo</th>
                  <th scope="col">Vencimento</th>
                  <th scope="col">Dias em atraso</th>
                  <th scope="col">Valor original</th>
                </tr>
              </thead>
              <tbody>
                {inadimplentes.map((item) => (
                  <tr key={item.id}>
                    <td>{item.contribuinte}</td>
                    <td>{item.inscricao}</td>
                    <td>{item.tributo}</td>
                    <td>{formatarData(item.vencimento)}</td>
                    <td>{item.diasAtraso}</td>
                    <td>{formatarMoeda(item.valor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <p className="relatorio__total">
              <strong>{inadimplentes.length}</strong> boleto(s) listados · Total em atraso:{' '}
              <strong>{formatarMoeda(totalInadimplente)}</strong>
            </p>
          </>
        )}
      </section>
    </div>
  )
}

export function ModalRelatorio({
  ano,
  mesAtual,
  pagamentos,
  emAtraso,
  lancamentos,
  contribuintes,
  aoFechar,
}) {
  const [mesInicio, setMesInicio] = useState(1)
  const [mesFim, setMesFim] = useState(mesAtual)
  const [emitidoEm] = useState(() => formatarDataHora(new Date()))

  const inicio = Math.min(mesInicio, mesFim)
  const fim = Math.max(mesInicio, mesFim)

  const meses = useMemo(() => {
    const base = MESES.map((rotulo, indice) => ({
      chave: indice + 1,
      rotulo,
      mes: indice + 1,
      quantidade: 0,
      valor: 0,
    }))

    pagamentos.forEach((pagamento) => {
      if (pagamento.ativo === false || pagamento.status === 'ESTORNADO') return
      const data = String(pagamento.dataPagamento || '')
      if (Number(data.slice(0, 4)) !== ano) return
      const numeroMes = Number(data.slice(5, 7))
      if (numeroMes < inicio || numeroMes > fim) return

      const item = base[numeroMes - 1]
      item.quantidade += 1
      item.valor += Number(pagamento.valorPago) || 0
    })

    return base.filter((item) => item.mes >= inicio && item.mes <= fim)
  }, [ano, fim, inicio, pagamentos])

  const totalPeriodo = meses.reduce((soma, mes) => soma + mes.valor, 0)

  const inadimplentes = useMemo(() => {
    const lancamentoPorId = new Map(
      lancamentos.map((lancamento) => [String(lancamento.id), lancamento]),
    )
    const contribuintePorId = new Map(
      contribuintes.map((contribuinte) => [String(contribuinte.id), contribuinte]),
    )

    return emAtraso
      .map((boleto) => {
        const lancamento = lancamentoPorId.get(String(boleto.lancamentoId))
        const contribuinte = contribuintePorId.get(String(lancamento?.contribuinteId))

        return {
          id: boleto.id,
          contribuinte: contribuinte?.nome || 'Não informado',
          inscricao: lancamento?.imovelInscricao || '—',
          tributo: lancamento?.impostoDescricao || 'Tributo não informado',
          vencimento: boleto.dataVencimento,
          diasAtraso: diasDeAtraso(boleto.dataVencimento),
          valor: Number(boleto.valorBoleto) || 0,
        }
      })
      .sort((a, b) => b.diasAtraso - a.diasAtraso)
      .slice(0, 100)
  }, [contribuintes, emAtraso, lancamentos])

  const totalInadimplente = emAtraso.reduce(
    (soma, boleto) => soma + (Number(boleto.valorBoleto) || 0),
    0,
  )

  const periodoSelecionado =
    inicio === fim ? `${MESES[inicio - 1]} de ${ano}` : `${MESES[inicio - 1]} a ${MESES[fim - 1]} de ${ano}`

  return (
    <>
      <Modal
        titulo="Relatório para impressão"
        sobretitulo="Arrecadação e inadimplência"
        aoFechar={aoFechar}
        largura="ampla"
      >
        <div className="relatorio__filtros">
          <label className="grupo-campo">
            <span className="rotulo">Mês inicial</span>
            <select
              className="campo"
              value={mesInicio}
              onChange={(evento) => setMesInicio(Number(evento.target.value))}
            >
              {MESES.map((nome, indice) => (
                <option key={nome} value={indice + 1}>
                  {nome}
                </option>
              ))}
            </select>
          </label>

          <label className="grupo-campo">
            <span className="rotulo">Mês final</span>
            <select
              className="campo"
              value={mesFim}
              onChange={(evento) => setMesFim(Number(evento.target.value))}
            >
              {MESES.map((nome, indice) => (
                <option key={nome} value={indice + 1}>
                  {nome}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="relatorio__previa">
          <ConteudoRelatorio
            ano={ano}
            periodoSelecionado={periodoSelecionado}
            meses={meses}
            totalPeriodo={totalPeriodo}
            inadimplentes={inadimplentes}
            totalInadimplente={totalInadimplente}
            emitidoEm={emitidoEm}
          />
        </div>

        <div className="formulario__acoes">
          <button type="button" className="botao botao--secundario" onClick={aoFechar}>
            Fechar
          </button>
          <button type="button" className="botao botao--primario" onClick={() => window.print()}>
            <Icone nome="imprimir" tamanho={17} />
            Imprimir relatório
          </button>
        </div>
      </Modal>

      {createPortal(
        <div className="relatorio-print" aria-hidden="true">
          <ConteudoRelatorio
            ano={ano}
            periodoSelecionado={periodoSelecionado}
            meses={meses}
            totalPeriodo={totalPeriodo}
            inadimplentes={inadimplentes}
            totalInadimplente={totalInadimplente}
            emitidoEm={emitidoEm}
          />
        </div>,
        document.body,
      )}
    </>
  )
}
