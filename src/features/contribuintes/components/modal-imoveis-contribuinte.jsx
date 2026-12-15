import { useEffect, useState } from 'react'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { Modal } from '../../../infrastructure/components/modal.jsx'
import { Selo } from '../../../infrastructure/components/selo.jsx'
import { formatarCpfCnpj, formatarMoeda } from '../../../infrastructure/utils/formatadores.js'
import { listarImoveisPorContribuinte } from '../../imoveis/services/imovel-service.js'

export function ModalImoveisContribuinte({ contribuinte, aoFechar }) {
  const [imoveis, setImoveis] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true

    listarImoveisPorContribuinte(contribuinte.id)
      .then((dados) => {
        if (!ativo) return
        setImoveis(Array.isArray(dados) ? dados : [])
        setErro('')
      })
      .catch((error) => {
        if (ativo) setErro(error.message || 'Não foi possível carregar os imóveis.')
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [contribuinte.id])

  return (
    <Modal
      titulo="Imóveis do contribuinte"
      sobretitulo={contribuinte.nome}
      aoFechar={aoFechar}
      largura="ampla"
    >
      <div className="imoveis-vinculados">
        <div className="imoveis-vinculados__resumo">
          <span className="imoveis-vinculados__documento">
            CPF/CNPJ {formatarCpfCnpj(contribuinte.cpfCnpj)}
          </span>
          <span>{imoveis.length} imóvel(is) vinculado(s)</span>
        </div>

        {erro && (
          <div className="alerta alerta--erro" role="alert">
            {erro}
          </div>
        )}

        {carregando ? (
          <p className="imoveis-vinculados__estado">Carregando imóveis...</p>
        ) : imoveis.length === 0 ? (
          <div className="modulo__vazio">
            <span className="modulo__vazio-icone">
              <Icone nome="imoveis" tamanho={26} />
            </span>
            <p>Nenhum imóvel vinculado a este contribuinte.</p>
          </div>
        ) : (
          <div className="modulo__tabela-wrapper">
            <table className="modulo__tabela">
              <thead>
                <tr>
                  <th scope="col">Inscrição</th>
                  <th scope="col">Bairro</th>
                  <th scope="col">Valor venal</th>
                  <th scope="col">Situação</th>
                </tr>
              </thead>
              <tbody>
                {imoveis.map((imovel) => (
                  <tr key={imovel.id}>
                    <td>
                      <strong className="tabela__destaque">{imovel.inscricaoImobiliaria}</strong>
                    </td>
                    <td>{imovel.endereco?.bairro || '—'}</td>
                    <td>{formatarMoeda(imovel.valorVenal)}</td>
                    <td>
                      <Selo tom={imovel.ativo === false ? 'vencido' : 'pago'}>
                        {imovel.ativo === false ? 'Inativo' : 'Ativo'}
                      </Selo>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Modal>
  )
}
