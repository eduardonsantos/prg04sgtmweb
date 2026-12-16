import { useEffect, useState } from 'react'
import { ErroCampo } from '../../../infrastructure/components/erro-campo.jsx'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { Modal } from '../../../infrastructure/components/modal.jsx'
import { useValidacaoFormulario } from '../../../infrastructure/hooks/use-validacao-formulario.js'
import { Selo } from '../../../infrastructure/components/selo.jsx'
import { formatarData, formatarMoeda } from '../../../infrastructure/utils/formatadores.js'
import { hojeIso } from '../../../infrastructure/utils/datas.js'
import {
  limparValorAtualizadoEmCache,
  obterValorAtualizadoEmCache,
} from '../services/valor-atualizado-cache.js'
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

export function ModalPagamentoBoleto({
  boleto,
  tributo,
  inscricao,
  contribuinte,
  aoFechar,
  aoPagar,
}) {
  const [valor, setValor] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [meioPagamento, setMeioPagamento] = useState('PIX')
  const [codigoAutenticacao, setCodigoAutenticacao] = useState('')
  const dataPagamentoHoje = hojeIso()
  const {
    containerRef,
    erros,
    validar,
    limparErro,
  } = useValidacaoFormulario()

  useEffect(() => {
    let ativo = true

    obterValorAtualizadoEmCache(boleto.id)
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

    // O backend aceita somente a data de hoje; usa a data local sem passar por UTC.
    const dataPagamento = hojeIso()

    const mensagemValidacao = validar([
      !meioPagamento && {
        campo: 'meioPagamento',
        mensagem: 'Selecione o meio de pagamento',
      },
      codigoAutenticacao.trim().length > 100 && {
        campo: 'codigoAutenticacao',
        mensagem: 'Máximo de 100 caracteres',
      },
    ])

    if (mensagemValidacao) {
      setErro(mensagemValidacao)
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
      limparValorAtualizadoEmCache(boleto.id)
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
          <span className="pagamento-boleto__rotulo">Tributo</span>
          <strong title={tributo}>{tributo || 'Tributo Municipal'}</strong>
        </div>
        <div>
          <span className="pagamento-boleto__rotulo">Vencimento</span>
          <strong>{formatarData(boleto.dataVencimento)}</strong>
        </div>
        <Selo tom={TONS_STATUS[valor?.status || boleto.status] || 'neutro'}>
          {valor?.status || boleto.status}
        </Selo>
      </div>

      <div className="pagamento-boleto__cadastro">
        <span>
          <strong>Inscrição:</strong> {inscricao || 'Não informada'}
        </span>
        <span>
          <strong>Contribuinte:</strong> {contribuinte || 'Não informado'}
        </span>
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

          <div className="formulario__grade" ref={containerRef}>
            <label className="grupo-campo">
              <span className="rotulo">Data do pagamento *</span>
              <input
                className="campo"
                type="date"
                min={dataPagamentoHoje}
                max={dataPagamentoHoje}
                value={dataPagamentoHoje}
                readOnly
                title="A data do pagamento é sempre a data de hoje."
              />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Meio de pagamento *</span>
              <select
                className={`campo${erros.meioPagamento ? ' campo--invalido' : ''}`}
                data-campo="meioPagamento"
                value={meioPagamento}
                onChange={(evento) => {
                  limparErro('meioPagamento')
                  setMeioPagamento(evento.target.value)
                }}
              >
                {Object.entries(MEIOS_PAGAMENTO).map(([chave, rotulo]) => (
                  <option key={chave} value={chave}>
                    {rotulo}
                  </option>
                ))}
              </select>
              <ErroCampo mensagem={erros.meioPagamento} />
            </label>

            <label className="grupo-campo formulario__campo--largo">
              <span className="rotulo">Código de autenticação (opcional)</span>
              <input
                className={`campo${erros.codigoAutenticacao ? ' campo--invalido' : ''}`}
                data-campo="codigoAutenticacao"
                type="text"
                maxLength={100}
                value={codigoAutenticacao}
                onChange={(evento) => {
                  limparErro('codigoAutenticacao')
                  setCodigoAutenticacao(evento.target.value)
                }}
                placeholder="Comprovante, NSU ou identificador da transação"
              />
              <ErroCampo mensagem={erros.codigoAutenticacao} />
            </label>
          </div>

          <p className="formulario__dica">
            <Icone nome="escudo" tamanho={14} /> O operador responsável pelo pagamento é
            identificado automaticamente pelo sistema.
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
