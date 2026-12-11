import { useEffect, useState } from 'react'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { Modal } from '../../../infrastructure/components/modal.jsx'
import { Selo } from '../../../infrastructure/components/selo.jsx'
import { formatarData, formatarMoeda } from '../../../infrastructure/utils/formatadores.js'
import { listarBoletosPorLancamento } from '../../boletos/services/boleto-service.js'

const TONS_STATUS = {
  PAGO: 'pago',
  PENDENTE: 'pendente',
  VENCIDO: 'vencido',
}

export function ModalBoletosLancamento({ lancamento, aoFechar }) {
  const [boletos, setBoletos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true

    listarBoletosPorLancamento(lancamento.id)
      .then((dados) => {
        if (!ativo) return
        setBoletos(Array.isArray(dados) ? dados : [])
      })
      .catch((error) => {
        if (ativo) setErro(error.message || 'Não foi possível carregar os boletos.')
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [lancamento.id])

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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="modal__nota">
        Os códigos de barras são simulados no layout de 44 dígitos do SGTM.
      </p>
    </Modal>
  )
}
