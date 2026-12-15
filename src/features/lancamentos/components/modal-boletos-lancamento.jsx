import { useEffect, useMemo, useState } from 'react'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { Modal } from '../../../infrastructure/components/modal.jsx'
import { Selo } from '../../../infrastructure/components/selo.jsx'
import { formatarData, formatarMoeda } from '../../../infrastructure/utils/formatadores.js'
import { ModalDAM } from '../../boletos/components/modal-dam.jsx'
import { listarBoletosPorLancamento } from '../../boletos/services/boleto-service.js'
import { listarContribuintes } from '../../contribuintes/services/contribuinte-service.js'
import { listarImoveis } from '../../imoveis/services/imovel-service.js'

const TONS_STATUS = {
  PAGO: 'pago',
  PENDENTE: 'pendente',
  VENCIDO: 'vencido',
}

function podeEmitirDAM(boleto) {
  return (
    boleto.ativo !== false &&
    !['CANCELADO', 'ESTORNADO'].includes(boleto.status) &&
    boleto.estornado !== true
  )
}

export function ModalBoletosLancamento({ lancamento, aoFechar }) {
  const [boletos, setBoletos] = useState([])
  const [imoveis, setImoveis] = useState([])
  const [contribuintes, setContribuintes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [boletoDAM, setBoletoDAM] = useState(null)

  useEffect(() => {
    let ativo = true

    Promise.allSettled([
      listarBoletosPorLancamento(lancamento.id),
      listarImoveis(),
      listarContribuintes(),
    ]).then(([resultadoBoletos, resultadoImoveis, resultadoContribuintes]) => {
      if (!ativo) return

      if (resultadoBoletos.status === 'fulfilled') {
        setBoletos(Array.isArray(resultadoBoletos.value) ? resultadoBoletos.value : [])
      } else {
        setErro(resultadoBoletos.reason?.message || 'Não foi possível carregar os boletos.')
      }

      if (resultadoImoveis.status === 'fulfilled') {
        setImoveis(Array.isArray(resultadoImoveis.value) ? resultadoImoveis.value : [])
      }

      if (resultadoContribuintes.status === 'fulfilled') {
        setContribuintes(
          Array.isArray(resultadoContribuintes.value) ? resultadoContribuintes.value : [],
        )
      }

      setCarregando(false)
    })

    return () => {
      ativo = false
    }
  }, [lancamento.id])

  const dadosDAM = useMemo(() => {
    if (!boletoDAM) return null

    const imovel =
      imoveis.find((item) => String(item.id) === String(lancamento.imovelId)) || null
    const contribuinte =
      contribuintes.find(
        (item) =>
          String(item.id) ===
          String(imovel?.contribuinteId ?? lancamento.contribuinteId),
      ) || null

    const boletosDoImovel = boletos
      .filter(podeEmitirDAM)
      .sort((a, b) => Number(a.numeroParcela || 0) - Number(b.numeroParcela || 0))

    return { boleto: boletoDAM, imovel, contribuinte, boletosDoImovel }
  }, [boletoDAM, boletos, contribuintes, imoveis, lancamento])

  return (
    <Modal
      titulo="Boletos do lançamento"
      sobretitulo={`${lancamento.imovelInscricao} · ${lancamento.impostoDescricao}`}
      aoFechar={aoFechar}
      largura="ampla"
    >
      {erro && (
        <div className="alerta alerta--erro" role="alert">
          {erro}
        </div>
      )}

      {carregando ? (
        <p className="texto-secundario">Carregando boletos...</p>
      ) : boletos.length === 0 ? (
        <div className="modulo__vazio">
          <span className="modulo__vazio-icone">
            <Icone nome="boletos" tamanho={26} />
          </span>
          <p>Nenhum boleto ativo vinculado a este lançamento.</p>
        </div>
      ) : (
        <div className="modulo__tabela-wrapper">
          <table className="modulo__tabela">
            <thead>
              <tr>
                <th scope="col">Boleto</th>
                <th scope="col">Código de barras</th>
                <th scope="col">Valor</th>
                <th scope="col">Vencimento</th>
                <th scope="col">Status</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {boletos.map((boleto, indice) => (
                <tr key={boleto.id}>
                  <td>
                    <strong className="tabela__destaque">#{boleto.id}</strong>
                    <span className="texto-secundario">
                      {' '}
                      · parcela {boleto.numeroParcela ?? indice + 1}
                    </span>
                  </td>
                  <td>
                    <code className="codigo-barras codigo-barras--compacto">
                      {boleto.numeroCodigoBarras}
                    </code>
                  </td>
                  <td>{formatarMoeda(boleto.valorBoleto)}</td>
                  <td>{formatarData(boleto.dataVencimento)}</td>
                  <td>
                    <Selo tom={TONS_STATUS[boleto.status] || 'neutro'}>{boleto.status}</Selo>
                  </td>
                  <td>
                    {podeEmitirDAM(boleto) && (
                      <button
                        type="button"
                        className="botao-tabela"
                        onClick={() => setBoletoDAM(boleto)}
                      >
                        <Icone nome="documento" tamanho={13} />
                        Emitir DAM
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="modal__nota">
        Os códigos de barras são gerados automaticamente pelo sistema.
      </p>

      {dadosDAM && (
        <ModalDAM
          key={dadosDAM.boleto.id}
          boleto={dadosDAM.boleto}
          lancamento={lancamento}
          imovel={dadosDAM.imovel}
          contribuinte={dadosDAM.contribuinte}
          boletosDoImovel={dadosDAM.boletosDoImovel}
          aoFechar={() => setBoletoDAM(null)}
        />
      )}
    </Modal>
  )
}
