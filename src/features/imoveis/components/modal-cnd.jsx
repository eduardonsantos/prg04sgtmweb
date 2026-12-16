import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import QRCode from 'qrcode'
import { Brasao } from '../../../infrastructure/components/brasao.jsx'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import {
  formatarCep,
  formatarCpfCnpj,
  formatarData,
  formatarDataHora,
  formatarMoeda,
  somenteDigitos,
} from '../../../infrastructure/utils/formatadores.js'
import '../styles/cnd.css'

const STATUS_EM_ABERTO = ['PENDENTE', 'VENCIDO']
const VALIDADE_DIAS = 30

function formatarEndereco(endereco) {
  if (!endereco) return 'Não informado'

  const logradouro = [endereco.logradouro, endereco.numero].filter(Boolean).join(', ')
  const localidade = [
    endereco.bairro,
    endereco.cidade && `${endereco.cidade}/${endereco.estado || ''}`,
  ]
    .filter(Boolean)
    .join(' · ')
  const cep = endereco.cep ? `CEP ${formatarCep(endereco.cep)}` : ''

  return [logradouro, localidade, cep].filter(Boolean).join(' · ') || 'Não informado'
}

function somarDias(data, dias) {
  const resultado = new Date(data)
  resultado.setDate(resultado.getDate() + dias)
  return resultado
}

function gerarCodigoVerificador(base) {
  let hash = 0
  for (let indice = 0; indice < base.length; indice += 1) {
    hash = (hash * 31 + base.charCodeAt(indice)) >>> 0
  }
  return hash.toString(36).toUpperCase().padStart(7, '0').slice(-7)
}

function carimboDeData(data) {
  return [
    data.getFullYear(),
    String(data.getMonth() + 1).padStart(2, '0'),
    String(data.getDate()).padStart(2, '0'),
    String(data.getHours()).padStart(2, '0'),
    String(data.getMinutes()).padStart(2, '0'),
    String(data.getSeconds()).padStart(2, '0'),
  ].join('')
}

export function ModalCND({ imovel, boletos = [], contribuinte, aoFechar }) {
  const navegar = useNavigate()
  const [emitidoEm] = useState(() => new Date())
  const [qrCode, setQrCode] = useState('')

  const debitosEmAberto = useMemo(
    () =>
      boletos.filter(
        (boleto) =>
          boleto.ativo !== false &&
          !['CANCELADO', 'ESTORNADO'].includes(boleto.status) &&
          STATUS_EM_ABERTO.includes(boleto.status),
      ),
    [boletos],
  )

  const totalEmAberto = useMemo(
    () =>
      debitosEmAberto.reduce((soma, boleto) => {
        const valor =
          boleto.valorAtualizado ?? boleto.valorTotalAtualizado ?? boleto.valorBoleto
        return soma + (Number(valor) || 0)
      }, 0),
    [debitosEmAberto],
  )

  const inscricao = imovel?.inscricaoImobiliaria || 'Não informada'
  const inscricaoDigitos = somenteDigitos(inscricao) || String(imovel?.id ?? '000')
  const numeroControle = useMemo(
    () => `CND.${inscricaoDigitos}.${carimboDeData(emitidoEm)}`,
    [emitidoEm, inscricaoDigitos],
  )
  const codigoVerificador = useMemo(
    () => gerarCodigoVerificador(`${numeroControle}|${inscricao}`),
    [numeroControle, inscricao],
  )
  const textoAutenticidade = useMemo(
    () =>
      [
        'SGTM-CND',
        numeroControle,
        codigoVerificador,
        inscricao,
        emitidoEm.toISOString(),
      ].join('|'),
    [numeroControle, codigoVerificador, inscricao, emitidoEm],
  )

  const validade = useMemo(() => somarDias(emitidoEm, VALIDADE_DIAS), [emitidoEm])

  const nomeProprietario =
    contribuinte?.nome || imovel?.contribuinteNome || 'Não informado'
  const documentoProprietario =
    contribuinte?.cpfCnpj || imovel?.contribuinteCpfCnpj || ''
  const enderecoImovel = formatarEndereco(imovel?.endereco)

  const temDebitos = debitosEmAberto.length > 0

  useEffect(() => {
    let ativo = true

    QRCode.toDataURL(textoAutenticidade, {
      margin: 1,
      width: 220,
      errorCorrectionLevel: 'M',
      type: 'image/png',
    })
      .then((url) => {
        if (ativo) setQrCode(url)
      })
      .catch(() => {
        if (ativo) setQrCode('')
      })

    return () => {
      ativo = false
    }
  }, [textoAutenticidade])

  useEffect(() => {
    function aoTeclar(evento) {
      if (evento.key === 'Escape') aoFechar()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [aoFechar])

  if (!imovel) return null

  function irParaBoletos() {
    aoFechar()
    navegar('/boletos')
  }

  const documento = (
    <div
      className="cnd-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Certidão Negativa de Débitos Imobiliários"
    >
      <div className="cnd-barra">
        <span className="cnd-barra__titulo">
          CND · Imóvel {inscricao}
        </span>
        <div className="cnd-barra__acoes">
          <button type="button" className="botao botao--secundario" onClick={aoFechar}>
            <Icone nome="fechar" tamanho={16} />
            Fechar
          </button>
          {!temDebitos && (
            <button
              type="button"
              className="botao botao--primario"
              onClick={() => window.print()}
            >
              <Icone nome="documento" tamanho={16} />
              Imprimir / Salvar PDF
            </button>
          )}
        </div>
      </div>

      {temDebitos ? (
        <section className="cnd-bloqueio" role="alert">
          <header className="cnd-bloqueio__cabecalho">
            <span className="cnd-bloqueio__icone">
              <Icone nome="alerta" tamanho={22} />
            </span>
            <div>
              <h1>Certidão Negativa Indisponível</h1>
              <p>
                Constam débitos em aberto vinculados à inscrição imobiliária{' '}
                <strong>{inscricao}</strong>. A emissão da certidão exige a
                regularização prévia de todos os tributos vencidos ou pendentes.
              </p>
            </div>
          </header>

          <dl className="cnd-bloqueio__resumo">
            <div>
              <dt>Parcelas pendentes</dt>
              <dd>{debitosEmAberto.length}</dd>
            </div>
            <div>
              <dt>Valor total em aberto</dt>
              <dd>{formatarMoeda(totalEmAberto)}</dd>
            </div>
          </dl>

          <p className="cnd-bloqueio__orientacao">
            Regularize os boletos em aberto na aba <strong>Boletos / DAM</strong>,
            emitindo a guia atualizada e efetuando o pagamento. Após a baixa dos
            débitos, solicite novamente a Certidão Negativa de Débitos.
          </p>

          <div className="cnd-bloqueio__acoes">
            <button type="button" className="botao botao--primario" onClick={irParaBoletos}>
              <Icone nome="boletos" tamanho={16} />
              Ir para Boletos / DAM
            </button>
            <button type="button" className="botao botao--secundario" onClick={aoFechar}>
              Fechar
            </button>
          </div>
        </section>
      ) : (
        <article className="cnd-documento">
          <header className="cnd-cabecalho">
            <Brasao tamanho={54} />
            <div className="cnd-cabecalho__identidade">
              <strong>Prefeitura Municipal de Central – Bahia</strong>
              <span>Secretaria Municipal da Fazenda</span>
            </div>
            <div className="cnd-cabecalho__emissao">
              <span>Emissão</span>
              <strong>{formatarDataHora(emitidoEm)}</strong>
            </div>
          </header>

          <h1>Certidão Negativa de Débitos Imobiliários</h1>

          <div className="cnd-controle">
            <div>
              <span>Número de controle</span>
              <strong>{numeroControle}</strong>
            </div>
            <div>
              <span>Validade</span>
              <strong>{formatarData(validade)}</strong>
            </div>
          </div>

          <section className="cnd-secao">
            <h2>Identificação do imóvel</h2>
            <dl className="cnd-grade cnd-grade--3">
              <div>
                <dt>Inscrição imobiliária</dt>
                <dd>{inscricao}</dd>
              </div>
              <div>
                <dt>Bairro</dt>
                <dd>{imovel.endereco?.bairro || 'Não informado'}</dd>
              </div>
              <div>
                <dt>Valor venal</dt>
                <dd>{formatarMoeda(imovel.valorVenal)}</dd>
              </div>
              <div className="cnd-largo">
                <dt>Endereço</dt>
                <dd>{enderecoImovel}</dd>
              </div>
              <div>
                <dt>Área do terreno</dt>
                <dd>
                  {imovel.areaTerreno !== null && imovel.areaTerreno !== undefined
                    ? `${Number(imovel.areaTerreno).toLocaleString('pt-BR')} m²`
                    : 'Não informada'}
                </dd>
              </div>
              <div>
                <dt>Área construída</dt>
                <dd>
                  {imovel.areaConstruida !== null && imovel.areaConstruida !== undefined
                    ? `${Number(imovel.areaConstruida).toLocaleString('pt-BR')} m²`
                    : 'Não informada'}
                </dd>
              </div>
              <div>
                <dt>Situação cadastral</dt>
                <dd>{imovel.ativo === false ? 'Inativo' : 'Ativo'}</dd>
              </div>
            </dl>
          </section>

          <section className="cnd-secao">
            <h2>Proprietário / responsável</h2>
            <dl className="cnd-grade cnd-grade--2">
              <div>
                <dt>Nome</dt>
                <dd>{nomeProprietario}</dd>
              </div>
              <div>
                <dt>CPF / CNPJ</dt>
                <dd>
                  {documentoProprietario
                    ? formatarCpfCnpj(documentoProprietario)
                    : 'Não informado'}
                </dd>
              </div>
            </dl>
          </section>

          <section className="cnd-secao cnd-texto">
            <h2>Certificação</h2>
            <p>
              Certificamos, para os devidos fins, que até a presente data não constam
              débitos tributários municipais vencidos ou pendentes incidentes sobre o
              imóvel identificado nesta certidão, conforme os registros da Secretaria
              Municipal da Fazenda de Central – Bahia.
            </p>
            <p>
              Esta certidão tem validade de <strong>30 (trinta) dias</strong> a contar
              da data de sua emissão, expirando em <strong>{formatarData(validade)}</strong>.
            </p>
            <p className="cnd-ressalva">
              A presente certidão não dispensa o cumprimento das obrigações tributárias
              posteriores à sua emissão nem substitui eventuais certidões de outras
              esferas administrativas.
            </p>
          </section>

          <div className="cnd-assinatura">
            <span>Secretaria Municipal da Fazenda</span>
            <small>Documento emitido eletronicamente pelo SGTM.</small>
          </div>

          <footer className="cnd-rodape">
            <div className="cnd-rodape__autenticidade">
              {qrCode ? (
                <img
                  className="cnd-qr"
                  src={qrCode}
                  alt="QR Code de autenticidade da certidão"
                  width={74}
                  height={74}
                />
              ) : (
                <div className="cnd-qr-vazio">QR Code indisponível</div>
              )}
              <div>
                <span>Autenticidade</span>
                <strong>{codigoVerificador}</strong>
                <small>Confira o código no rodapé e no QR Code.</small>
              </div>
            </div>
            <div className="cnd-rodape__emissao">
              <span>Central – Bahia, {formatarDataHora(emitidoEm)}</span>
              <small>Código verificador: {codigoVerificador}</small>
            </div>
          </footer>
        </article>
      )}
    </div>
  )

  if (typeof document === 'undefined') return documento
  return createPortal(documento, document.body)
}
