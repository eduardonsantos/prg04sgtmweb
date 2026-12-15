import { useState } from 'react'
import { MapaInterativo } from '../../../componentes/mapa-interativo.jsx'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { Modal } from '../../../infrastructure/components/modal.jsx'
import {
  formatarCep,
  formatarCpfCnpj,
  formatarMoeda,
  somenteDigitos,
} from '../../../infrastructure/utils/formatadores.js'

const VALOR_M2_TERRENO = 500
const VALOR_M2_CONSTRUCAO = 800

function coordenadaPreenchida(valor) {
  return valor !== null && valor !== undefined && String(valor).trim() !== ''
}

function coordenadasValidas(latitude, longitude) {
  if (!coordenadaPreenchida(latitude) || !coordenadaPreenchida(longitude)) return false
  const nLat = Number(latitude)
  const nLng = Number(longitude)
  return (
    Number.isFinite(nLat) &&
    Number.isFinite(nLng) &&
    nLat >= -90 &&
    nLat <= 90 &&
    nLng >= -180 &&
    nLng <= 180
  )
}

const ENDERECO_INICIAL = {
  logradouro: '',
  numero: '',
  complemento: '',
  bairro: '',
  cidade: 'Central',
  estado: 'BA',
  cep: '',
}

function enderecoDoImovel(imovel) {
  return {
    ...ENDERECO_INICIAL,
    logradouro: imovel?.endereco?.logradouro || '',
    numero: imovel?.endereco?.numero || '',
    complemento: imovel?.endereco?.complemento || '',
    bairro: imovel?.endereco?.bairro || '',
    cidade: imovel?.endereco?.cidade || 'Central',
    estado: imovel?.endereco?.estado || 'BA',
    cep: formatarCep(imovel?.endereco?.cep || ''),
  }
}

export function ModalImovel({
  imovel,
  contribuintes,
  possuiDebitosEmAberto = false,
  podeAlterarContribuinte = true,
  aoFechar,
  aoSalvar,
}) {
  const editando = Boolean(imovel?.id)
  const temCoordenadasIniciais = coordenadasValidas(imovel?.latitude, imovel?.longitude)
  const [formulario, setFormulario] = useState({
    inscricaoImobiliaria: imovel?.inscricaoImobiliaria || '',
    areaTerreno: imovel?.areaTerreno ?? '',
    areaConstruida: imovel?.areaConstruida ?? '',
    valorVenalManual: imovel?.valorVenal ?? '',
    contribuinteId: imovel?.contribuinteId ? String(imovel.contribuinteId) : '',
    latitude: coordenadaPreenchida(imovel?.latitude) ? String(imovel.latitude) : '',
    longitude: coordenadaPreenchida(imovel?.longitude) ? String(imovel.longitude) : '',
    endereco: enderecoDoImovel(imovel),
  })
  const [centroMapa, setCentroMapa] = useState(
    temCoordenadasIniciais
      ? [Number(imovel.latitude), Number(imovel.longitude)]
      : null,
  )
  const [zoomMapa, setZoomMapa] = useState(temCoordenadasIniciais ? 18 : 16)
  const [obtendoGps, setObtendoGps] = useState(false)
  const [erroGps, setErroGps] = useState('')
  const [transferirComDebitos, setTransferirComDebitos] = useState(false)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  const areaTerreno = Number(formulario.areaTerreno) || 0
  const areaConstruida = Number(formulario.areaConstruida) || 0
  const valorCalculado = areaTerreno * VALOR_M2_TERRENO + areaConstruida * VALOR_M2_CONSTRUCAO
  const valorManual = Number(formulario.valorVenalManual) || 0
  const valorEfetivo = valorManual > 0 ? valorManual : valorCalculado
  const contribuinteAlterado =
    editando &&
    String(formulario.contribuinteId) !== String(imovel?.contribuinteId ?? '')
  const exibirConfirmacaoDebitos =
    contribuinteAlterado && possuiDebitosEmAberto && podeAlterarContribuinte
  const posicaoSelecionada = coordenadasValidas(formulario.latitude, formulario.longitude)
    ? {
        latitude: Number(formulario.latitude),
        longitude: Number(formulario.longitude),
      }
    : null

  function alterar(campo, valor) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }))
  }

  function alterarCoordenada(campo, valor) {
    setErroGps('')
    setFormulario((atual) => {
      const proximo = { ...atual, [campo]: valor }
      if (coordenadasValidas(proximo.latitude, proximo.longitude)) {
        setCentroMapa([Number(proximo.latitude), Number(proximo.longitude)])
      }
      return proximo
    })
  }

  function selecionarNoMapa({ latitude, longitude }) {
    setErroGps('')
    setFormulario((atual) => ({
      ...atual,
      latitude: String(latitude),
      longitude: String(longitude),
    }))
  }

  function usarGpsAtual() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setErroGps('Geolocalização não suportada neste navegador.')
      return
    }

    setErroGps('')
    setObtendoGps(true)

    navigator.geolocation.getCurrentPosition(
      (posicao) => {
        const latitude = Number(posicao.coords.latitude.toFixed(6))
        const longitude = Number(posicao.coords.longitude.toFixed(6))
        setFormulario((atual) => ({
          ...atual,
          latitude: String(latitude),
          longitude: String(longitude),
        }))
        setCentroMapa([latitude, longitude])
        setZoomMapa(18)
        setObtendoGps(false)
      },
      (error) => {
        setObtendoGps(false)
        if (error?.code === 1) {
          setErroGps('Permissão de localização negada no navegador.')
        } else if (error?.code === 2) {
          setErroGps('Sinal de localização indisponível no momento.')
        } else {
          setErroGps('Tempo esgotado ao obter a localização GPS.')
        }
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  function limparLocalizacao() {
    setErroGps('')
    setFormulario((atual) => ({
      ...atual,
      latitude: '',
      longitude: '',
    }))
  }

  function alterarEndereco(campo, valor) {
    setFormulario((atual) => ({
      ...atual,
      endereco: { ...atual.endereco, [campo]: valor },
    }))
  }

  function validar() {
    if (!formulario.inscricaoImobiliaria.trim()) return 'Informe a inscrição imobiliária.'
    if (!formulario.contribuinteId) return 'Selecione o contribuinte proprietário.'
    if (areaTerreno <= 0) return 'A área do terreno deve ser maior que zero.'
    if (areaConstruida < 0) return 'A área construída não pode ser negativa.'
    if (valorManual <= 0 && valorCalculado <= 0) {
      return 'Informe o valor venal ou ao menos uma área maior que zero.'
    }
    if (!formulario.endereco.logradouro.trim()) return 'Informe o logradouro do imóvel.'
    if (!formulario.endereco.numero.trim()) return 'Informe o número do imóvel.'
    if (!formulario.endereco.bairro.trim()) return 'Informe o bairro do imóvel.'
    if (!formulario.endereco.cidade.trim()) return 'Informe a cidade do imóvel.'
    if (formulario.endereco.estado.trim().length !== 2) return 'Informe a UF com 2 caracteres.'
    if (somenteDigitos(formulario.endereco.cep).length !== 8) return 'Informe um CEP com 8 dígitos.'

    const latPreenchida = coordenadaPreenchida(formulario.latitude)
    const lngPreenchida = coordenadaPreenchida(formulario.longitude)
    if (latPreenchida !== lngPreenchida) {
      return 'Informe tanto a latitude quanto a longitude, ou limpe a localização.'
    }
    if (latPreenchida && !coordenadasValidas(formulario.latitude, formulario.longitude)) {
      return 'Informe coordenadas geográficas válidas (latitude entre -90 e 90; longitude entre -180 e 180).'
    }

    return ''
  }

  async function aoEnviar(evento) {
    evento.preventDefault()
    const mensagemValidacao = validar()
    if (mensagemValidacao) {
      setErro(mensagemValidacao)
      return
    }

    setErro('')
    setSalvando(true)

    try {
      const temLocalizacao =
        coordenadaPreenchida(formulario.latitude) && coordenadaPreenchida(formulario.longitude)
      const dados = {
        inscricaoImobiliaria: formulario.inscricaoImobiliaria.trim(),
        areaTerreno,
        areaConstruida,
        valorVenal: valorManual > 0 ? valorManual : null,
        contribuinteId: Number(formulario.contribuinteId),
        latitude: temLocalizacao ? Number(formulario.latitude) : null,
        longitude: temLocalizacao ? Number(formulario.longitude) : null,
        endereco: {
          logradouro: formulario.endereco.logradouro.trim(),
          numero: formulario.endereco.numero.trim(),
          complemento: formulario.endereco.complemento.trim(),
          bairro: formulario.endereco.bairro.trim(),
          cidade: formulario.endereco.cidade.trim(),
          estado: formulario.endereco.estado.trim().toUpperCase(),
          cep: somenteDigitos(formulario.endereco.cep),
        },
      }

      if (editando) dados.id = imovel.id
      if (exibirConfirmacaoDebitos && transferirComDebitos) {
        dados.transferirComDebitos = true
      }

      await aoSalvar(dados)
      aoFechar()
    } catch (error) {
      setErro(error.message || 'Não foi possível salvar o imóvel.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Modal
      titulo={editando ? 'Editar imóvel' : 'Novo imóvel'}
      sobretitulo="Cadastro imobiliário"
      aoFechar={aoFechar}
      largura="ampla"
    >
      {erro && (
        <div className="alerta alerta--erro" role="alert">
          {erro}
        </div>
      )}

      <form className="formulario" onSubmit={aoEnviar}>
        <div className="formulario__grade">
          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">Inscrição imobiliária *</span>
            <input
              className="campo"
              type="text"
              value={formulario.inscricaoImobiliaria}
              onChange={(evento) => alterar('inscricaoImobiliaria', evento.target.value)}
              placeholder="ex.: 01.002.003.0001"
              autoFocus
            />
          </label>

          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">Contribuinte proprietário *</span>
            <select
              className="campo"
              value={formulario.contribuinteId}
              onChange={(evento) => alterar('contribuinteId', evento.target.value)}
              disabled={editando && !podeAlterarContribuinte}
            >
              <option value="">Selecione um contribuinte ativo...</option>
              {contribuintes.map((contribuinte) => (
                <option key={contribuinte.id} value={contribuinte.id}>
                  {contribuinte.nome} · {formatarCpfCnpj(contribuinte.cpfCnpj)}
                </option>
              ))}
            </select>
            {editando && !podeAlterarContribuinte && (
              <span className="formulario__dica">
                Somente perfis ADMIN ou FISCAL podem alterar o proprietário do imóvel.
              </span>
            )}
            {contribuintes.length === 0 && (
              <span className="formulario__dica">
                Nenhum contribuinte ativo disponível. Cadastre um contribuinte antes de criar o
                imóvel.
              </span>
            )}
          </label>

          {exibirConfirmacaoDebitos && (
            <div className="confirmacao-debitos formulario__campo--largo">
              <label>
                <input
                  type="checkbox"
                  checked={transferirComDebitos}
                  onChange={(evento) => setTransferirComDebitos(evento.target.checked)}
                />
                <span>
                  Este imóvel possui débitos em aberto. Confirmo a transferência de propriedade
                  mesmo assim.
                </span>
              </label>
              <p className="formulario__dica">
                O back-end exige <code>transferirComDebitos=true</code> quando há boletos em
                aberto para o imóvel.
              </p>
            </div>
          )}

          <label className="grupo-campo">
            <span className="rotulo">Área do terreno (m²) *</span>
            <input
              className="campo"
              type="number"
              min="0.01"
              step="0.01"
              value={formulario.areaTerreno}
              onChange={(evento) => alterar('areaTerreno', evento.target.value)}
              placeholder="0,00"
            />
          </label>

          <label className="grupo-campo">
            <span className="rotulo">Área construída (m²) *</span>
            <input
              className="campo"
              type="number"
              min="0"
              step="0.01"
              value={formulario.areaConstruida}
              onChange={(evento) => alterar('areaConstruida', evento.target.value)}
              placeholder="0,00"
            />
          </label>

          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">Valor venal manual (opcional)</span>
            <input
              className="campo"
              type="number"
              min="0"
              step="0.01"
              value={formulario.valorVenalManual}
              onChange={(evento) => alterar('valorVenalManual', evento.target.value)}
              placeholder="Deixe em branco para o back-end calcular via PGV"
            />
          </label>
        </div>

        <div className="previa-valor" aria-live="polite">
          <div className="previa-valor__linha">
            <span className="previa-valor__rotulo">
              {valorManual > 0 ? 'Valor venal informado' : 'Valor venal estimado (PGV)'}
            </span>
            <strong className="previa-valor__valor">{formatarMoeda(valorEfetivo)}</strong>
          </div>
          <p>
            Cálculo estimado: área do terreno × R$ 500,00 + área construída × R$ 800,00 ={' '}
            {formatarMoeda(valorCalculado)}
          </p>
          {valorManual > 0 ? (
            <span className="previa-valor__manual">
              O valor manual prevalece sobre o cálculo automático.
            </span>
          ) : (
            <span className="previa-valor__manual">
              Sem valor manual, a API calcula o valor venal pelas áreas (PGV por m²).
            </span>
          )}
        </div>

        <div className="formulario__secao">
          <span className="formulario__secao-titulo">Endereço do imóvel</span>
          <div className="formulario__grade">
            <label className="grupo-campo">
              <span className="rotulo">CEP *</span>
              <input
                className="campo"
                type="text"
                inputMode="numeric"
                value={formulario.endereco.cep}
                onChange={(evento) => alterarEndereco('cep', formatarCep(evento.target.value))}
                placeholder="00000-000"
                maxLength={9}
              />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Logradouro *</span>
              <input
                className="campo"
                type="text"
                value={formulario.endereco.logradouro}
                onChange={(evento) => alterarEndereco('logradouro', evento.target.value)}
                placeholder="Rua, avenida..."
              />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Número *</span>
              <input
                className="campo"
                type="text"
                value={formulario.endereco.numero}
                onChange={(evento) => alterarEndereco('numero', evento.target.value)}
                placeholder="ex.: 45"
              />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Complemento</span>
              <input
                className="campo"
                type="text"
                value={formulario.endereco.complemento}
                onChange={(evento) => alterarEndereco('complemento', evento.target.value)}
                placeholder="Casa, loja, apto..."
              />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Bairro *</span>
              <input
                className="campo"
                type="text"
                value={formulario.endereco.bairro}
                onChange={(evento) => alterarEndereco('bairro', evento.target.value)}
                placeholder="ex.: Centro"
              />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Cidade *</span>
              <input
                className="campo"
                type="text"
                value={formulario.endereco.cidade}
                onChange={(evento) => alterarEndereco('cidade', evento.target.value)}
                placeholder="Central"
              />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">UF *</span>
              <input
                className="campo"
                type="text"
                value={formulario.endereco.estado}
                onChange={(evento) =>
                  alterarEndereco('estado', evento.target.value.toUpperCase().slice(0, 2))
                }
                placeholder="BA"
                maxLength={2}
              />
            </label>
          </div>
        </div>

        <div className="formulario__secao">
          <div className="demarcacao-terreno__cabecalho">
            <span className="formulario__secao-titulo">
              Localização Geográfica do Terreno (Opcional)
            </span>
            <div className="demarcacao-terreno__acoes">
              <button
                type="button"
                className="botao botao--secundario botao--compacto"
                onClick={usarGpsAtual}
                disabled={obtendoGps}
              >
                <Icone nome="local" tamanho={14} />
                {obtendoGps ? 'Obtendo GPS...' : 'Usar GPS atual'}
              </button>
              <button
                type="button"
                className="botao botao--secundario botao--compacto"
                onClick={limparLocalizacao}
                disabled={
                  !coordenadaPreenchida(formulario.latitude) &&
                  !coordenadaPreenchida(formulario.longitude)
                }
              >
                <Icone nome="fechar" tamanho={14} />
                Limpar localização
              </button>
            </div>
          </div>

          <p className="formulario__dica">
            Clique em qualquer lote no mapa (modo Satélite ou Ruas) para posicionar o marcador ou
            informe as coordenadas manualmente.
          </p>

          {erroGps && (
            <p className="formulario__dica formulario__dica--erro" role="alert">
              {erroGps}
            </p>
          )}

          <MapaInterativo
            centro={centroMapa}
            zoom={zoomMapa}
            altura="280px"
            camadaInicial="satelite"
            modoSelecao
            posicaoSelecionada={posicaoSelecionada}
            aoSelecionarPosicao={selecionarNoMapa}
            tituloAria="Mapa para demarcação geográfica do terreno"
          />

          <div className="formulario__grade">
            <label className="grupo-campo">
              <span className="rotulo">Latitude</span>
              <input
                className="campo"
                type="number"
                step="0.000001"
                min="-90"
                max="90"
                value={formulario.latitude}
                onChange={(evento) => alterarCoordenada('latitude', evento.target.value)}
                placeholder="ex.: -11.132500"
              />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Longitude</span>
              <input
                className="campo"
                type="number"
                step="0.000001"
                min="-180"
                max="180"
                value={formulario.longitude}
                onChange={(evento) => alterarCoordenada('longitude', evento.target.value)}
                placeholder="ex.: -42.113500"
              />
            </label>
          </div>
        </div>

        <p className="formulario__dica">
          Os campos seguem exatamente o contrato da API: inscricaoImobiliaria, areaTerreno,
          areaConstruida, valorVenal, contribuinteId, endereco, latitude e longitude.
        </p>

        <div className="formulario__acoes">
          <button type="button" className="botao botao--secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="botao botao--primario" disabled={salvando}>
            {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Criar imóvel'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
