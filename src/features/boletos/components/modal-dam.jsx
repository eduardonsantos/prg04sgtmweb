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

const MENSAGEM_PDF_BAIXADO =
  'PDF gerado e baixado! Anexe o arquivo na conversa do WhatsApp aberta.'

function formatarEndereco(endereco) {
  if (!endereco) return 'Não informado'

  const logradouro = [endereco.logradouro, endereco.numero].filter(Boolean).join(', ')
  const localidade = [endereco.bairro, endereco.cidade && `${endereco.cidade}/${endereco.estado || ''}`]
    .filter(Boolean)
    .join(' · ')
  const cep = endereco.cep ? `CEP ${formatarCep(endereco.cep)}` : ''

  return [logradouro, localidade, cep].filter(Boolean).join(' · ') || 'Não informado'
}

function boletoBloqueado(boleto) {
  return (
    !boleto ||
    boleto.ativo === false ||
    ['CANCELADO', 'ESTORNADO'].includes(boleto.status) ||
    boleto.estornado === true
  )
}

function abrirEmNovaAba(url) {
  const link = document.createElement('a')
  link.href = url
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  document.body.appendChild(link)
  link.click()
  link.remove()
}

function suportaCompartilharArquivo(arquivo) {
  try {
    return Boolean(
      arquivo &&
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [arquivo] }),
    )
  } catch {
    return false
  }
}

function arquivoPdfDeTeste() {
  if (typeof File === 'undefined') return null
  return new File([''], 'documento.pdf', { type: 'application/pdf' })
}

function GuiaDAM({
  boleto,
  lancamento,
  imovel,
  contribuinte,
  valor,
  carregando,
  erro,
  pixCopiaECola,
  pixQrCode,
  emitidoEm,
  copiado,
  erroCopia,
  aoCopiar,
}) {
  const bloqueado = boletoBloqueado(boleto)
  const pago = boleto.status === 'PAGO' || valor?.status === 'PAGO'
  const total = Number(valor?.valorTotal ?? boleto.valorBoleto) || 0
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

  const chavePix = `${boleto.id}:pix`
  const chaveLinha = `${boleto.id}:linha`

  return (
    <article className="dam-documento" data-dam-guia>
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
                  onClick={() => aoCopiar(pixCopiaECola, chavePix)}
                >
                  <Icone nome={copiado === chavePix ? 'check' : 'copiar'} tamanho={14} />
                  {copiado === chavePix ? 'Copiado' : 'Copiar código PIX'}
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
                onClick={() => aoCopiar(linhaDigitavel, chaveLinha)}
                disabled={!linhaDigitavel}
              >
                <Icone nome={copiado === chaveLinha ? 'check' : 'copiar'} tamanho={14} />
                {copiado === chaveLinha ? 'Copiado' : 'Copiar linha digitável'}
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
  )
}

export function ModalDAM({
  boleto,
  lancamento,
  imovel,
  contribuinte,
  boletosDoImovel = [],
  aoFechar,
}) {
  const [visao, setVisao] = useState('parcela')
  const [valores, setValores] = useState({})
  const [pixQrCodes, setPixQrCodes] = useState({})
  const [copiado, setCopiado] = useState('')
  const [erroCopia, setErroCopia] = useState('')
  const [aviso, setAviso] = useState('')
  const [erroAcao, setErroAcao] = useState('')
  const [gerandoPdf, setGerandoPdf] = useState(false)
  const [emitidoEm] = useState(() => new Date())

  const temCarne = boletosDoImovel.length > 1

  const guias = useMemo(() => {
    const base = visao === 'carne' && temCarne ? boletosDoImovel : [boleto]
    const vistos = new Set()

    return base
      .filter(Boolean)
      .filter((item) => {
        const id = String(item.id)
        if (vistos.has(id)) return false
        vistos.add(id)
        return true
      })
      .sort((a, b) => Number(a.numeroParcela || 0) - Number(b.numeroParcela || 0))
  }, [visao, temCarne, boleto, boletosDoImovel])

  useEffect(() => {
    let ativo = true
    const alvos = guias.filter((item) => !boletoBloqueado(item))

    if (!alvos.length) {
      return undefined
    }

    Promise.allSettled(
      alvos.map((item) =>
        obterValorAtualizado(item.id).then((dados) => ({ id: item.id, dados })),
      ),
    ).then((resultados) => {
      if (!ativo) return

      setValores(() => {
        const proximo = {}
        resultados.forEach((resultado, indice) => {
          const { id } = alvos[indice]
          if (resultado.status === 'fulfilled') {
            proximo[id] = { carregando: false, valor: resultado.value.dados, erro: '' }
          } else {
            proximo[id] = {
              carregando: false,
              valor: null,
              erro:
                resultado.reason?.message ||
                'Não foi possível calcular os valores atualizados.',
            }
          }
        })
        return proximo
      })
    })

    return () => {
      ativo = false
    }
  }, [guias])

  const pixPorBoleto = useMemo(() => {
    const mapa = {}
    guias.forEach((item) => {
      if (boletoBloqueado(item)) {
        mapa[item.id] = ''
        return
      }

      const total = Number(valores[item.id]?.valor?.valorTotal ?? item.valorBoleto) || 0
      mapa[item.id] = gerarPixCopiaECola({ boletoId: item.id, valor: total })
    })
    return mapa
  }, [guias, valores])

  const carregandoValores = guias.some(
    (item) => !boletoBloqueado(item) && (!valores[item.id] || valores[item.id].carregando),
  )

  useEffect(() => {
    let ativo = true
    const entradas = Object.entries(pixPorBoleto).filter(([, texto]) => Boolean(texto))

    if (!entradas.length) {
      return undefined
    }

    Promise.all(
      entradas.map(([id, texto]) =>
        QRCode.toDataURL(texto, {
          margin: 1,
          width: 240,
          errorCorrectionLevel: 'M',
          type: 'image/png',
        })
          .then((url) => [id, url])
          .catch(() => [id, '']),
      ),
    ).then((pares) => {
      if (ativo) setPixQrCodes(Object.fromEntries(pares))
    })

    return () => {
      ativo = false
    }
  }, [pixPorBoleto])

  useEffect(() => {
    function aoTeclar(evento) {
      if (evento.key === 'Escape') aoFechar()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [aoFechar])

  if (!boleto) return null

  const bloqueado = boletoBloqueado(boleto)
  const totalParcelas = lancamento?.quantidadeBoletos || boletosDoImovel.length || 1
  const rotuloParcelaAtual = boleto.numeroParcela
    ? `Parcela atual (${boleto.numeroParcela}/${totalParcelas})`
    : 'Parcela atual (única)'

  const nomeContribuinte =
    contribuinte?.nome ||
    imovel?.contribuinteNome ||
    boleto.contribuinteNome ||
    lancamento?.contribuinteNome ||
    'Não informado'
  const telefoneContribuinte =
    contribuinte?.telefone || imovel?.telefone || boleto.contribuinteTelefone || ''
  const inscricao =
    imovel?.inscricaoImobiliaria || lancamento?.imovelInscricao || boleto.inscricaoImobiliaria
  const inscricaoArquivo = somenteDigitos(inscricao) || 'imovel'
  const nomeArquivo =
    visao === 'carne' && temCarne
      ? `Carne_IPTU_${inscricaoArquivo}.pdf`
      : `DAM_${inscricaoArquivo}_parcela_${boleto.numeroParcela ?? 1}.pdf`

  function valorDoBoleto(item) {
    return Number(valores[item.id]?.valor?.valorTotal ?? item.valorBoleto) || 0
  }

  function mensagemParcelaUnica() {
    return [
      'DAM - Prefeitura Municipal de Central - BA',
      `Contribuinte: ${nomeContribuinte}`,
      `Inscrição: ${inscricao || 'Não informada'}`,
      `Parcela: ${boleto.numeroParcela ? `${boleto.numeroParcela}/${totalParcelas}` : 'Única'}`,
      `Vencimento: ${formatarData(boleto.dataVencimento)}`,
      `Valor atualizado: ${formatarMoeda(valorDoBoleto(boleto))}`,
      `Linha digitável: ${boleto.numeroCodigoBarras || 'Não informada'}`,
      `PIX Copia e Cola: ${pixPorBoleto[boleto.id] || 'Não informado'}`,
    ].join('\n')
  }

  function mensagemCarne() {
    const total = guias.reduce((soma, item) => soma + valorDoBoleto(item), 0)

    return [
      'DAM - Prefeitura Municipal de Central - BA',
      `Contribuinte: ${nomeContribuinte}`,
      `Inscrição: ${inscricao || 'Não informada'}`,
      `Carnê completo: ${guias.length} parcelas`,
      `Valor total: ${formatarMoeda(total)}`,
      '',
      'Parcelas:',
      ...guias.map((item) => {
        const numero = item.numeroParcela ?? 'única'
        const status = item.status || '—'
        return `Parcela ${numero} · Vencimento ${formatarData(
          item.dataVencimento,
        )} · ${formatarMoeda(valorDoBoleto(item))} · ${status}`
      }),
    ].join('\n')
  }

  function mensagemAtual() {
    return visao === 'carne' && temCarne ? mensagemCarne() : mensagemParcelaUnica()
  }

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

  async function gerarPdf() {
    const elementos = Array.from(document.querySelectorAll('[data-dam-guia]'))
    if (!elementos.length) {
      throw new Error('Nenhuma guia disponível para gerar o PDF.')
    }

    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import('html2canvas'),
      import('jspdf'),
    ])

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
    const larguraPagina = pdf.internal.pageSize.getWidth()
    const alturaPagina = pdf.internal.pageSize.getHeight()

    for (let indice = 0; indice < elementos.length; indice += 1) {
      const canvas = await html2canvas(elementos[indice], {
        scale: 2,
        backgroundColor: '#FFFFFF',
        useCORS: true,
        logging: false,
        ignoreElements: (elemento) => elemento.tagName === 'BUTTON',
      })
      const proporcao = Math.min(larguraPagina / canvas.width, alturaPagina / canvas.height)
      const largura = canvas.width * proporcao
      const altura = canvas.height * proporcao

      if (indice > 0) pdf.addPage()
      pdf.addImage(
        canvas.toDataURL('image/png'),
        'PNG',
        (larguraPagina - largura) / 2,
        0,
        largura,
        altura,
      )
    }

    return pdf
  }

  async function baixarPdf() {
    setGerandoPdf(true)
    setAviso('')
    setErroAcao('')

    try {
      const pdf = await gerarPdf()
      pdf.save(nomeArquivo)
    } catch (error) {
      setErroAcao(error.message || 'Não foi possível gerar o PDF. Tente novamente.')
    } finally {
      setGerandoPdf(false)
    }
  }

  async function enviarWhatsApp() {
    setGerandoPdf(true)
    setAviso('')
    setErroAcao('')

    const mensagem = mensagemAtual()
    const telefone = somenteDigitos(telefoneContribuinte)
    const destino = telefone ? `55${telefone}` : ''
    const enderecoWhatsApp = `https://wa.me/${destino}?text=${encodeURIComponent(mensagem)}`
    const compartilhamentoNativo = suportaCompartilharArquivo(arquivoPdfDeTeste())
    let janelaWhatsApp = null

    if (!compartilhamentoNativo) {
      janelaWhatsApp = window.open(enderecoWhatsApp, '_blank')
      try {
        if (janelaWhatsApp) janelaWhatsApp.opener = null
      } catch {
        // Alguns navegadores bloqueiam a alteração do opener em janelas externas.
      }
    }

    try {
      const pdf = await gerarPdf()
      const blob = pdf.output('blob')
      const arquivo = new File([blob], nomeArquivo, { type: 'application/pdf' })

      if (suportaCompartilharArquivo(arquivo)) {
        if (janelaWhatsApp && !janelaWhatsApp.closed) janelaWhatsApp.close()
        try {
          await navigator.share({
            files: [arquivo],
            title: 'DAM - Prefeitura de Central-BA',
            text: mensagem,
          })
          return
        } catch (error) {
          if (error?.name === 'AbortError') return
        }
      }

      pdf.save(nomeArquivo)
      setAviso(MENSAGEM_PDF_BAIXADO)
      if (!janelaWhatsApp || janelaWhatsApp.closed) abrirEmNovaAba(enderecoWhatsApp)
    } catch (error) {
      if (janelaWhatsApp && !janelaWhatsApp.closed) janelaWhatsApp.close()
      setErroAcao(error.message || 'Não foi possível gerar o PDF. Tente novamente.')
    } finally {
      setGerandoPdf(false)
    }
  }

  const documento = (
    <div
      className="dam-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Documento de Arrecadação Municipal"
    >
      <div className="dam-barra">
        <span className="dam-barra__titulo">
          {visao === 'carne' && temCarne
            ? `DAM · Carnê do imóvel ${inscricao || ''}`.trim()
            : `DAM · Boleto #${boleto.id}`}
        </span>
        <div className="dam-barra__acoes">
          <button type="button" className="botao botao--secundario" onClick={aoFechar}>
            <Icone nome="fechar" tamanho={16} />
            Fechar
          </button>
          <button
            type="button"
            className="botao botao--secundario"
            onClick={enviarWhatsApp}
            disabled={bloqueado || gerandoPdf || carregandoValores}
          >
            <Icone nome="telefone" tamanho={16} />
            {gerandoPdf ? 'Gerando PDF...' : 'Enviar via WhatsApp'}
          </button>
          <button
            type="button"
            className="botao botao--secundario"
            onClick={baixarPdf}
            disabled={bloqueado || gerandoPdf || carregandoValores}
          >
            <Icone nome="documento" tamanho={16} />
            {gerandoPdf ? 'Gerando PDF...' : 'Baixar PDF'}
          </button>
          <button
            type="button"
            className="botao botao--primario"
            onClick={() => window.print()}
            disabled={bloqueado || gerandoPdf}
          >
            <Icone nome="documento" tamanho={16} />
            Imprimir
          </button>
        </div>
      </div>

      {temCarne && (
        <div className="dam-visao" role="tablist" aria-label="Visão do documento">
          <button
            type="button"
            role="tab"
            aria-selected={visao === 'parcela'}
            className={`dam-visao__aba ${visao === 'parcela' ? 'dam-visao__aba--ativa' : ''}`}
            onClick={() => {
              setVisao('parcela')
              setAviso('')
              setErroAcao('')
            }}
          >
            <Icone nome="documento" tamanho={16} />
            {rotuloParcelaAtual}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={visao === 'carne'}
            className={`dam-visao__aba ${visao === 'carne' ? 'dam-visao__aba--ativa' : ''}`}
            onClick={() => {
              setVisao('carne')
              setAviso('')
              setErroAcao('')
            }}
          >
            <Icone nome="boletos" tamanho={16} />
            Carnê completo do imóvel (todas as {boletosDoImovel.length} parcelas)
          </button>
        </div>
      )}

      {(aviso || erroAcao) && (
        <div className="dam-avisos">
          {aviso && (
            <p className="dam-aviso dam-aviso--sucesso" role="status">
              {aviso}
            </p>
          )}
          {erroAcao && (
            <p className="dam-aviso dam-aviso--erro" role="alert">
              {erroAcao}
            </p>
          )}
        </div>
      )}

      {guias.map((item, indice) => (
        <div className="dam-guia" key={item.id}>
          {guias.length > 1 && (
            <span className="dam-guia__rotulo">
              Guia {indice + 1} de {guias.length}
            </span>
          )}
          <GuiaDAM
            boleto={item}
            lancamento={lancamento}
            imovel={imovel}
            contribuinte={contribuinte}
            valor={valores[item.id]?.valor}
            carregando={!boletoBloqueado(item) && !valores[item.id]}
            erro={valores[item.id]?.erro || ''}
            pixCopiaECola={pixPorBoleto[item.id] || ''}
            pixQrCode={pixQrCodes[item.id] || ''}
            emitidoEm={emitidoEm}
            copiado={copiado}
            erroCopia={erroCopia}
            aoCopiar={copiarTexto}
          />
        </div>
      ))}
    </div>
  )

  if (typeof document === 'undefined') return documento
  return createPortal(documento, document.body)
}
