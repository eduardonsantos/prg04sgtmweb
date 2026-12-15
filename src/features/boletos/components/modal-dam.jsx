import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Brasao } from '../../../infrastructure/components/brasao.jsx'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import {
  formatarCep,
  formatarCpfCnpj,
  formatarData,
  formatarDataHora,
  formatarMoeda,
} from '../../../infrastructure/utils/formatadores.js'
import { obterValorAtualizado } from '../services/boleto-service.js'
import '../styles/dam.css'

// Padrões do Interleaved 2 of 5: 1 = módulo estreito, 2 = módulo largo.
const PADROES_ITF = {
  0: [1, 1, 2, 2, 1],
  1: [2, 1, 1, 1, 2],
  2: [1, 2, 1, 1, 2],
  3: [2, 2, 1, 1, 1],
  4: [1, 1, 2, 1, 2],
  5: [2, 1, 2, 1, 1],
  6: [1, 2, 2, 1, 1],
  7: [1, 1, 1, 2, 2],
  8: [2, 1, 1, 2, 1],
  9: [1, 2, 1, 2, 1],
}

function gerarModulosITF(valor) {
  const digitos = String(valor || '').replace(/\D/g, '')
  if (digitos.length < 2 || digitos.length % 2 !== 0) return null

  const modulos = []
  const adicionar = (largura, barra) => {
    for (let i = 0; i < largura; i += 1) modulos.push(barra)
  }

  adicionar(1, true)
  adicionar(1, false)
  adicionar(1, true)
  adicionar(1, false)

  for (let i = 0; i < digitos.length; i += 2) {
    const barras = PADROES_ITF[digitos[i]]
    const espacos = PADROES_ITF[digitos[i + 1]]
    if (!barras || !espacos) return null
    for (let j = 0; j < 5; j += 1) {
      adicionar(barras[j], true)
      adicionar(espacos[j], false)
    }
  }

  adicionar(2, true)
  adicionar(1, false)
  adicionar(1, true)

  return modulos
}

function CodigoBarrasITF({ valor, altura = 64, unidade = 2 }) {
  const modulos = useMemo(() => gerarModulosITF(valor), [valor])
  if (!modulos) return null

  const largura = modulos.length * unidade
  let x = 0
  const barras = []

  modulos.forEach((barra, indice) => {
    if (barra) {
      barras.push(
        <rect key={indice} x={x} y={0} width={unidade} height={altura} fill="#000000" />,
      )
    }
    x += unidade
  })

  return (
    <svg
      className="dam-codigo-barras"
      width={largura}
      height={altura}
      viewBox={`0 0 ${largura} ${altura}`}
      role="img"
      aria-label="Código de barras do DAM"
    >
      {barras}
    </svg>
  )
}

function formatarEndereco(endereco) {
  if (!endereco) return 'Não informado'

  const logradouro = [endereco.logradouro, endereco.numero].filter(Boolean).join(', ')
  const localidade = [endereco.bairro, endereco.cidade && `${endereco.cidade}/${endereco.estado || ''}`]
    .filter(Boolean)
    .join(' · ')
  const cep = endereco.cep ? `CEP ${formatarCep(endereco.cep)}` : ''

  return [logradouro, localidade, cep].filter(Boolean).join(' · ') || 'Não informado'
}

export function ModalDAM({ boleto, lancamento, imovel, contribuinte, aoFechar }) {
  const [valor, setValor] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [emitidoEm] = useState(() => new Date())

  const bloqueado =
    !boleto ||
    boleto.ativo === false ||
    boleto.status === 'ESTORNADO' ||
    boleto.estornado === true

  useEffect(() => {
    function aoTeclar(evento) {
      if (evento.key === 'Escape') aoFechar()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [aoFechar])

  useEffect(() => {
    if (bloqueado || !boleto?.id) return undefined

    let ativo = true

    obterValorAtualizado(boleto.id)
      .then((dados) => {
        if (ativo) setValor(dados)
      })
      .catch((error) => {
        if (ativo) setErro(error.message || 'Não foi possível calcular os valores atualizados.')
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [bloqueado, boleto?.id])

  if (!boleto) return null

  const pago = boleto.status === 'PAGO' || valor?.status === 'PAGO'
  const valorOriginal = Number(valor?.valorOriginal ?? boleto.valorBoleto) || 0
  const multa = Number(valor?.multa) || 0
  const juros = Number(valor?.juros) || 0
  const total = Number(valor?.valorTotal ?? boleto.valorBoleto) || 0

  const exercicio =
    lancamento?.ano ||
    boleto.ano ||
    Number(String(boleto.dataVencimento || '').slice(0, 4)) ||
    '—'
  const tipoImposto = lancamento?.impostoDescricao || boleto.impostoDescricao || 'IPTU'
  const totalParcelas = lancamento?.quantidadeBoletos || boleto.quantidadeParcelas
  const parcela = boleto.numeroParcela
    ? `${boleto.numeroParcela}/${totalParcelas || '?'}`
    : 'Única'

  const nomeContribuinte =
    contribuinte?.nome ||
    imovel?.contribuinteNome ||
    boleto.contribuinteNome ||
    lancamento?.contribuinteNome ||
    'Não informado'
  const documentoContribuinte =
    contribuinte?.cpfCnpj ||
    imovel?.contribuinteCpfCnpj ||
    boleto.contribuinteCpfCnpj ||
    lancamento?.contribuinteCpfCnpj ||
    ''
  const inscricao =
    imovel?.inscricaoImobiliaria || lancamento?.imovelInscricao || boleto.inscricaoImobiliaria

  const documento = (
    <div
      className="dam-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Documento de Arrecadação Municipal"
    >
      <div className="dam-barra">
        <span className="dam-barra__titulo">
          DAM · Boleto #{boleto.id}
        </span>
        <div className="dam-barra__acoes">
          <button type="button" className="botao botao--secundario" onClick={aoFechar}>
            <Icone nome="fechar" tamanho={16} />
            Fechar
          </button>
          <button
            type="button"
            className="botao botao--primario"
            onClick={() => window.print()}
            disabled={bloqueado}
          >
            <Icone nome="documento" tamanho={16} />
            Imprimir / Salvar em PDF
          </button>
        </div>
      </div>

      <article className="dam-documento">
        <header className="dam-cabecalho">
          <Brasao tamanho={52} />
          <div className="dam-cabecalho__identidade">
            <strong>Prefeitura Municipal de Central - BA</strong>
            <span>Secretaria Municipal da Fazenda</span>
          </div>
          <div className="dam-cabecalho__emissao">
            <span>Emissão</span>
            <strong>{formatarDataHora(emitidoEm)}</strong>
          </div>
        </header>

        <h1>Documento de Arrecadação Municipal (DAM)</h1>

        {pago && <div className="dam-selo-pago">PAGO</div>}

        {bloqueado ? (
          <p className="dam-bloqueado">
            Este boleto está estornado ou inativo e não pode ser emitido.
          </p>
        ) : (
          <>
            <section className="dam-secao dam-identificacao">
              <div>
                <span>Contribuinte</span>
                <strong>{nomeContribuinte}</strong>
              </div>
              <div>
                <span>CPF/CNPJ</span>
                <strong>{documentoContribuinte ? formatarCpfCnpj(documentoContribuinte) : 'Não informado'}</strong>
              </div>
              <div>
                <span>Inscrição imobiliária</span>
                <strong>{inscricao || 'Não informada'}</strong>
              </div>
              <div className="dam-largo">
                <span>Endereço do imóvel</span>
                <strong>{formatarEndereco(imovel?.endereco)}</strong>
              </div>
            </section>

            <section className="dam-secao dam-dados">
              <div>
                <span>Exercício</span>
                <strong>{exercicio}</strong>
              </div>
              <div>
                <span>Tipo de imposto</span>
                <strong>{tipoImposto}</strong>
              </div>
              <div>
                <span>Parcela</span>
                <strong>{parcela}</strong>
              </div>
              <div>
                <span>Vencimento</span>
                <strong>{formatarData(boleto.dataVencimento)}</strong>
              </div>
            </section>

            <section className="dam-secao">
              <h2>Discriminativo</h2>

              {erro && (
                <p className="dam-erro" role="alert">
                  {erro} Exibindo os valores originais do boleto.
                </p>
              )}

              <table className="dam-valores">
                <tbody>
                  <tr>
                    <th>Valor original</th>
                    <td>{formatarMoeda(valorOriginal)}</td>
                  </tr>
                  <tr>
                    <th>Multa</th>
                    <td>{formatarMoeda(multa)}</td>
                  </tr>
                  <tr>
                    <th>Juros</th>
                    <td>{formatarMoeda(juros)}</td>
                  </tr>
                  <tr className="dam-valores__total">
                    <th>Total atualizado</th>
                    <td>{carregando ? 'Calculando...' : formatarMoeda(total)}</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="dam-secao dam-codigo">
              <h2>Linha digitável</h2>
              <code className="dam-linha-digitavel">
                {boleto.numeroCodigoBarras || 'Não informada'}
              </code>
              <CodigoBarrasITF valor={boleto.numeroCodigoBarras} />
            </section>
          </>
        )}

        <footer className="dam-rodape">
          <p>Documento gerado pelo SGTM. Código de barras simulado para fins acadêmicos.</p>
          <span>Emitido em {formatarDataHora(emitidoEm)}</span>
        </footer>
      </article>
    </div>
  )

  if (typeof document === 'undefined') return documento
  return createPortal(documento, document.body)
}
