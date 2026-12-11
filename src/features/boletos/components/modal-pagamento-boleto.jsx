import { useEffect, useState } from 'react'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { Modal } from '../../../infrastructure/components/modal.jsx'
import { Selo } from '../../../infrastructure/components/selo.jsx'
import { formatarData, formatarMoeda } from '../../../infrastructure/utils/formatadores.js'
import { hojeIso } from '../../../infrastructure/utils/datas.js'
import { obterValorAtualizado } from '../services/boleto-service.js'
import { registrarPagamento } from '../../pagamentos/services/pagamento-service.js'

const TONS_STATUS = { PAGO: 'pago', PENDENTE: 'pendente', VENCIDO: 'vencido' }
const MEIOS_PAGAMENTO = {
  PIX: 'PIX',
  BOLETO: 'Boleto',
  DINHEIRO: 'Dinheiro',
  CARTAO: 'Cartão',
  TRANSFERENCIA: 'Transferência',
  BALCAO: 'Balcão',
}

export function ModalPagamentoBoleto({ boleto, aoFechar, aoPagar }) {
  const [valor, setValor] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [dataPagamento, setDataPagamento] = useState(hojeIso())
  const [meioPagamento, setMeioPagamento] = useState('PIX')
  const [codigoAutenticacao, setCodigoAutenticacao] = useState('')

  useEffect(() => {
    let ativo = true

    obterValorAtualizado(boleto.id)
      .then((dados) => {
        if (!ativo) return
        setValor(dados)
      })
      .catch((error) => {
        if (ativo) setErro(error.message || 'Não foi possível calcular o valor atualizado.')
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [boleto.id])

  async function confirmarPagamento() {
    if (!valor) return
    setErro('')

    if (!dataPagamento) {
      setErro('Informe a data do pagamento.')
      return
    }
    if (dataPagamento > hojeIso()) {
      setErro('A data do pagamento não pode ser futura.')
      return
    }
    if (!meioPagamento) {
      setErro('Selecione o meio de pagamento.')
      return
    }

    setSalvando(true)

    try {
      await registrarPagamento({
        boletoId: boleto.id,
        valorPago: valor.valorTotal,
        dataPagamento,
        meioPagamento,
        codigoAutenticacao: codigoAutenticacao.trim() || undefined,
      })
      aoPagar()
      aoFechar()
    } catch (error) {
      setErro(error.message || 'Não foi possível registrar o pagamento.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Modal
      titulo="Registrar pagamento"
      sobretitulo={`Boleto #${boleto.id}`}
      aoFechar={aoFechar}
      largura="compacta"
    >
      {erro && (
        <div className="alerta alerta--erro" role="alert">
          {erro}
        </div>
      )}

      <div className="pagamento-boleto__cabecalho">
        <div>
          <span className="pagamento-boleto__rotulo">Boleto</span>
          <strong>#{boleto.id}</strong>
        </div>
        <div>
          <span className="pagamento-boleto__rotulo">Parcela</span>
          <strong>{boleto.numeroParcela ?? 'Única'}</strong>
        </div>
        <div>
          <span className="pagamento-boleto__rotulo">Vencimento</span>
          <strong>{formatarData(boleto.dataVencimento)}</strong>
        </div>
        <Selo tom={TONS_STATUS[valor?.status || boleto.status] || 'neutro'}>
          {valor?.status || boleto.status}
        </Selo>
      </div>

      {carregando ? (
        <p className="texto-secundario">Calculando multa e juros...</p>
      ) : valor ? (
        <>
          <dl className="valores-boleto">
            <div>
              <dt>Valor original</dt>
              <dd>{formatarMoeda(valor.valorOriginal)}</dd>
            </div>
            <div>
              <dt>Multa</dt>
              <dd>{formatarMoeda(valor.multa)}</dd>
            </div>
            <div>
              <dt>Juros</dt>
              <dd>{formatarMoeda(valor.juros)}</dd>
            </div>
            <div>
              <dt>Dias de atraso</dt>
              <dd>{valor.diasAtraso}</dd>
            </div>
            <div className="valores-boleto__total">
              <dt>Total atualizado</dt>
              <dd>{formatarMoeda(valor.valorTotal)}</dd>
            </div>
          </dl>

          <div className="formulario__grade">
            <label className="grupo-campo">
              <span className="rotulo">Data do pagamento *</span>
              <input
                className="campo"
                type="date"
                max={hojeIso()}
                value={dataPagamento}
                onChange={(evento) => setDataPagamento(evento.target.value)}
              />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Meio de pagamento *</span>
              <select
                className="campo"
                value={meioPagamento}
                onChange={(evento) => setMeioPagamento(evento.target.value)}
              >
                {Object.entries(MEIOS_PAGAMENTO).map(([chave, rotulo]) => (
                  <option key={chave} value={chave}>
                    {rotulo}
                  </option>
                ))}
              </select>
            </label>

            <label className="grupo-campo formulario__campo--largo">
              <span className="rotulo">Código de autenticação (opcional)</span>
              <input
                className="campo"
                type="text"
                maxLength={100}
                value={codigoAutenticacao}
                onChange={(evento) => setCodigoAutenticacao(evento.target.value)}
                placeholder="Comprovante, NSU ou identificador da transação"
              />
            </label>
          </div>

          <p className="formulario__dica">
            <Icone nome="escudo" tamanho={14} /> O operador do pagamento é identificado pelo token
            JWT. O campo <code>usuarioId</code> não é enviado no payload.
          </p>

          <div className="formulario__acoes">
            <button type="button" className="botao botao--secundario" onClick={aoFechar}>
              Cancelar
            </button>
            <button
              type="button"
              className="botao botao--primario"
              onClick={confirmarPagamento}
              disabled={salvando}
            >
              <Icone nome="check" tamanho={17} />
              {salvando ? 'Registrando...' : 'Confirmar pagamento'}
            </button>
          </div>
        </>
      ) : null}
    </Modal>
  )
}
