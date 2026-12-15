import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import QRCode from 'qrcode'
import { Brasao } from '../../../infrastructure/components/brasao.jsx'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import {
  gerarPixCopiaECola,
  gerarSvgCodigoBarras,
  formatarLinhaDigitavel,
} from '../../../infrastructure/utils/documento-arrecadacao.js'
import {
  formatarCep,
  formatarCpfCnpj,
  formatarData,
  formatarDataHora,
  formatarMoeda,
  somenteDigitos,
} from '../../../infrastructure/utils/formatadores.js'
import { obterValorAtualizado } from '../services/boleto-service.js'
import '../styles/dam.css'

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
  const [erroCopia, setErroCopia] = useState('')
  const [copiado, setCopiado] = useState('')
  const [pixQrCode, setPixQrCode] = useState('')
  const [emitidoEm] = useState(() => new Date())

  const total = Number(valor?.valorTotal ?? boleto?.valorBoleto) || 0
  const pixCopiaECola = useMemo(
    () => (boleto ? gerarPixCopiaECola({ boletoId: boleto.id, valor: total }) : ''),
    [boleto, total],
  )

  const bloqueado =
    !boleto ||
    boleto.ativo === false ||
    ['CANCELADO', 'ESTORNADO'].includes(boleto.status) ||
    boleto.estornado === true

  useEffect(() => {
    if (!pixCopiaECola) return undefined

    let ativo = true
    QRCode.toDataURL(pixCopiaECola, {
      margin: 1,
      width: 240,
      errorCorrectionLevel: 'M',
      type: 'image/png',
    })
      .then((url) => {
        if (ativo) setPixQrCode(url)
      })
      .catch(() => {
        if (ativo) setPixQrCode('')
      })

    return () => {
      ativo = false
    }
  }, [pixCopiaECola])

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
  const linhaDigitavel = boleto.numeroCodigoBarras || ''
  const codigoBarrasSvg = gerarSvgCodigoBarras(linhaDigitavel)

  const exercicio =
    lancamento?.ano || boleto.ano || Number(String(boleto.dataVencimento || '').slice(0, 4)) || '—'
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
  const telefoneContribuinte =
    contribuinte?.telefone || imovel?.telefone || boleto.contribuinteTelefone || ''
  const inscricao =
    imovel?.inscricaoImobiliaria || lancamento?.imovelInscricao || boleto.inscricaoImobiliaria
  const enderecoImovel = imovel?.endereco
    ? formatarEndereco(imovel.endereco)
    : lancamento?.imovelEndereco || 'Não informado'

  async function copiarTexto(texto, chave) {
    if (!texto) return
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(chave)
      setErroCopia('')
      window.setTimeout(() => {
        setCopiado((atual) => (atual === chave ? '' : atual))
      }, 2000)
    } catch {
      setErroCopia('Não foi possível copiar automaticamente. Selecione o texto manualmente.')
    }
  }

  function enviarWhatsApp() {
    const mensagem = [
      'DAM - Prefeitura Municipal de Central - BA',
      `Contribuinte: ${nomeContribuinte}`,
      `Inscrição: ${inscricao || 'Não informada'}`,
      `Parcela: ${parcela}`,
      `Vencimento: ${formatarData(boleto.dataVencimento)}`,
      `Valor atualizado: ${formatarMoeda(total)}`,
      `Linha digitável: ${linhaDigitavel || 'Não informada'}`,
      `PIX Copia e Cola: ${pixCopiaECola}`,
    ].join('\n')

    const telefone = somenteDigitos(telefoneContribuinte)
    const destino = telefone ? `55${telefone}` : ''

    window.open(
      `https://wa.me/${destino}?text=${encodeURIComponent(mensagem)}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  const documento = (
    <div
      className="dam-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Documento de Arrecadação Municipal"
    >
      <div className="dam-barra">
        <span className="dam-barra__titulo">DAM · Boleto #{boleto.id}</span>
        <div className="dam-barra__acoes">
          <button type="button" className="botao botao--secundario" onClick={aoFechar}>
            <Icone nome="fechar" tamanho={16} />
            Fechar
          </button>
          <button
            type="button"
            className="botao botao--secundario"
            onClick={enviarWhatsApp}
            disabled={bloqueado}
          >
            <Icone nome="telefone" tamanho={16} />
            Enviar via WhatsApp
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
            Este boleto está cancelado ou estornado e não pode ser emitido.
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
                <strong>
                  {documentoContribuinte
                    ? formatarCpfCnpj(documentoContribuinte)
                    : 'Não informado'}
                </strong>
              </div>
              <div>
                <span>Telefone</span>
                <strong>{telefoneContribuinte || 'Não informado'}</strong>
              </div>
              <div>
                <span>Inscrição imobiliária</span>
                <strong>{inscricao || 'Não informada'}</strong>
              </div>
              <div className="dam-largo">
                <span>Endereço do imóvel</span>
                <strong>{enderecoImovel}</strong>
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
                    <th>Valor Original</th>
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
                    <th>Valor Total Atualizado</th>
                    <td>{carregando ? 'Calculando...' : formatarMoeda(total)}</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="dam-secao dam-pix">
              <h2>PIX</h2>
              <div className="dam-pix__conteudo">
                {pixQrCode ? (
                  <img
                    className="dam-pix__qr"
                    src={pixQrCode}
                    alt="QR Code para pagamento PIX"
                    width={240}
                    height={240}
                  />
                ) : (
                  <div className="dam-pix__qr-vazio">QR Code indisponível</div>
                )}

                <div className="dam-pix__dados">
                  <span className="dam-pix__rotulo">PIX Copia e Cola</span>
                  <code className="dam-pix__codigo">{pixCopiaECola}</code>
                  {erroCopia && <span className="dam-erro">{erroCopia}</span>}
                  <button
                    type="button"
                    className="botao botao--secundario botao--compacto"
                    onClick={() => copiarTexto(pixCopiaECola, 'pix')}
                  >
                    <Icone nome={copiado === 'pix' ? 'check' : 'copiar'} tamanho={14} />
                    {copiado === 'pix' ? 'Copiado' : 'Copiar código PIX'}
                  </button>
                </div>
              </div>
            </section>

            <section className="dam-secao dam-codigo">
              <h2>Ficha de Compensação</h2>

              <div className="dam-codigo__linha">
                <span>Linha Digitável</span>
                <code className="dam-linha-digitavel">
                  {formatarLinhaDigitavel(linhaDigitavel) || 'Não informada'}
                </code>
                <button
                  type="button"
                  className="botao botao--secundario botao--compacto"
                  onClick={() => copiarTexto(linhaDigitavel, 'linha')}
                  disabled={!linhaDigitavel}
                >
                  <Icone nome={copiado === 'linha' ? 'check' : 'copiar'} tamanho={14} />
                  {copiado === 'linha' ? 'Copiado' : 'Copiar linha digitável'}
                </button>
              </div>

              {codigoBarrasSvg ? (
                <div
                  className="dam-codigo-barras"
                  dangerouslySetInnerHTML={{ __html: codigoBarrasSvg }}
                />
              ) : (
                <code className="dam-fallback-barras">
                  {linhaDigitavel || 'Código de barras não informado'}
                </code>
              )}
            </section>
          </>
        )}

        <footer className="dam-rodape">
          <p>Documento gerado pelo SGTM. Código de barras e PIX simulados para fins acadêmicos.</p>
          <span>Emitido em {formatarDataHora(emitidoEm)}</span>
        </footer>
      </article>
    </div>
  )

  if (typeof document === 'undefined') return documento
  return createPortal(documento, document.body)
}
