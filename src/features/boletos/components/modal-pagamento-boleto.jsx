import { useEffect, useState } from 'react'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { Modal } from '../../../infrastructure/components/modal.jsx'
import { Selo } from '../../../infrastructure/components/selo.jsx'
import { formatarData, formatarMoeda } from '../../../infrastructure/utils/formatadores.js'
import { hojeIso } from '../../../infrastructure/utils/datas.js'
import { obterValorAtualizado } from '../services/boleto-service.js'
import { registrarPagamento } from '../../pagamentos/services/pagamento-service.js'

const TONS_STATUS = { PAGO: 'pago', PENDENTE: 'pendente', VENCIDO: 'vencido' }

export function ModalPagamentoBoleto({ boleto, aoFechar, aoPagar }) {
  const [valor, setValor] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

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
    setSalvando(true)

    try {
      await registrarPagamento({
        boletoId: boleto.id,
        valorPago: valor.valorTotal,
        dataPagamento: hojeIso(),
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
