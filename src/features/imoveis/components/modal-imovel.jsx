import { useState } from 'react'
import { MapaInterativo } from '../../../componentes/mapa-interativo.jsx'
import { ErroCampo } from '../../../infrastructure/components/erro-campo.jsx'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { Modal } from '../../../infrastructure/components/modal.jsx'
import { useValidacaoFormulario } from '../../../infrastructure/hooks/use-validacao-formulario.js'
import { calcularValorVenalPorAreas } from '../../../infrastructure/utils/calculo-tributario.js'
import {
  formatarCep,
  formatarCpfCnpj,
  formatarMoeda,
  somenteDigitos,
} from '../../../infrastructure/utils/formatadores.js'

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
  const valorVenalSalvo = Number(imovel?.valorVenal) || 0
  const valorVenalCalculadoInicial = calcularValorVenalPorAreas(
    imovel?.areaTerreno,
    imovel?.areaConstruida,
  )
  // Só preenche o campo manual se o valor salvo divergir do cálculo pelas áreas.
  const valorVenalManualInicial =
    editando &&
    valorVenalSalvo > 0 &&
    Math.round(valorVenalSalvo * 100) !== Math.round(valorVenalCalculadoInicial * 100)
      ? imovel.valorVenal
      : ''
  const [formulario, setFormulario] = useState({
    inscricaoImobiliaria: imovel?.inscricaoImobiliaria || '',
    areaTerreno: imovel?.areaTerreno ?? '',
    areaConstruida: imovel?.areaConstruida ?? '',
    valorVenalManual: valorVenalManualInicial,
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
  const {
    containerRef,
    erros,
    validar: validarCampos,
    limparErro,
  } = useValidacaoFormulario()

  const areaTerreno = Number(formulario.areaTerreno) || 0
  const areaConstruida = Number(formulario.areaConstruida) || 0
  const valorCalculado = calcularValorVenalPorAreas(areaTerreno, areaConstruida)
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
    limparErro(campo)
    setFormulario((atual) => ({ ...atual, [campo]: valor }))
  }

  function alterarCoordenada(campo, valor) {
    setErroGps('')
    limparErro('latitude')
    limparErro('longitude')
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
    limparErro('latitude')
    limparErro('longitude')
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
    limparErro('latitude')
    limparErro('longitude')
    setFormulario((atual) => ({
      ...atual,
      latitude: '',
      longitude: '',
    }))
  }

  function alterarEndereco(campo, valor) {
    limparErro(`endereco.${campo}`)
    setFormulario((atual) => ({
      ...atual,
      endereco: { ...atual.endereco, [campo]: valor },
    }))
  }

  function validar() {
    const latPreenchida = coordenadaPreenchida(formulario.latitude)
    const lngPreenchida = coordenadaPreenchida(formulario.longitude)

    return validarCampos([
      !formulario.inscricaoImobiliaria.trim() && {
        campo: 'inscricaoImobiliaria',
        mensagem: 'Informe a inscrição imobiliária',
      },
      !formulario.contribuinteId && {
        campo: 'contribuinteId',
        mensagem: 'Selecione o contribuinte',
      },
      areaTerreno <= 0 && {
        campo: 'areaTerreno',
        mensagem: 'Informe uma área maior que zero',
      },
      areaConstruida < 0 && {
        campo: 'areaConstruida',
        mensagem: 'A área não pode ser negativa',
      },
      valorManual <= 0 &&
        valorCalculado <= 0 && {
          campo: 'valorVenalManual',
          mensagem: 'Informe o valor venal ou uma área',
        },
      !formulario.endereco.logradouro.trim() && {
        campo: 'endereco.logradouro',
        mensagem: 'Informe o logradouro',
      },
      !formulario.endereco.numero.trim() && {
        campo: 'endereco.numero',
        mensagem: 'Informe o número',
      },
      !formulario.endereco.bairro.trim() && {
        campo: 'endereco.bairro',
        mensagem: 'Informe o bairro',
      },
      !formulario.endereco.cidade.trim() && {
        campo: 'endereco.cidade',
        mensagem: 'Informe a cidade',
      },
      formulario.endereco.estado.trim().length !== 2 && {
        campo: 'endereco.estado',
        mensagem: 'Informe a UF com 2 letras',
      },
      somenteDigitos(formulario.endereco.cep).length !== 8 && {
        campo: 'endereco.cep',
        mensagem: 'Informe um CEP com 8 dígitos',
      },
      latPreenchida !== lngPreenchida && {
        campo: 'latitude',
        mensagem: 'Informe latitude e longitude, ou limpe',
      },
      latPreenchida &&
        !coordenadasValidas(formulario.latitude, formulario.longitude) && {
          campo: 'latitude',
          mensagem: 'Coordenadas inválidas',
        },
    ])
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

      <form className="formulario" onSubmit={aoEnviar} ref={containerRef} noValidate>
        <div className="formulario__grade">
          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">Inscrição imobiliária *</span>
            <input
              className={`campo${erros.inscricaoImobiliaria ? ' campo--invalido' : ''}`}
              data-campo="inscricaoImobiliaria"
              type="text"
              value={formulario.inscricaoImobiliaria}
              onChange={(evento) => alterar('inscricaoImobiliaria', evento.target.value)}
              placeholder="ex.: 01.002.003.0001"
              autoFocus
            />
            <ErroCampo mensagem={erros.inscricaoImobiliaria} />
          </label>

          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">Contribuinte proprietário *</span>
            <select
              className={`campo${erros.contribuinteId ? ' campo--invalido' : ''}`}
              data-campo="contribuinteId"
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
            <ErroCampo mensagem={erros.contribuinteId} />
            {editando && !podeAlterarContribuinte && (
              <span className="formulario__dica">
                Somente Administrador, Gerente do Setor ou Fiscal podem alterar o proprietário do imóvel.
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
                A transferência com débitos em aberto precisa ser confirmada.
              </p>
            </div>
          )}

          <label className="grupo-campo">
            <span className="rotulo">Área do terreno (m²) *</span>
            <input
              className={`campo${erros.areaTerreno ? ' campo--invalido' : ''}`}
              data-campo="areaTerreno"
              type="number"
              min="0.01"
              step="0.01"
              value={formulario.areaTerreno}
              onChange={(evento) => alterar('areaTerreno', evento.target.value)}
              placeholder="0,00"
            />
            <ErroCampo mensagem={erros.areaTerreno} />
          </label>

          <label className="grupo-campo">
            <span className="rotulo">Área construída (m²) *</span>
            <input
              className={`campo${erros.areaConstruida ? ' campo--invalido' : ''}`}
              data-campo="areaConstruida"
              type="number"
              min="0"
              step="0.01"
              value={formulario.areaConstruida}
              onChange={(evento) => alterar('areaConstruida', evento.target.value)}
              placeholder="0,00"
            />
            <ErroCampo mensagem={erros.areaConstruida} />
          </label>

          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo rotulo--com-acao">
              Valor venal manual (opcional)
              {valorManual > 0 && (
                <button
                  type="button"
                  className="botao-discreto"
                  onClick={() => alterar('valorVenalManual', '')}
                >
                  Usar cálculo automático
                </button>
              )}
            </span>
            <input
              className={`campo${erros.valorVenalManual ? ' campo--invalido' : ''}`}
              data-campo="valorVenalManual"
              type="number"
              min="0"
              step="0.01"
              value={formulario.valorVenalManual}
              onChange={(evento) => alterar('valorVenalManual', evento.target.value)}
              placeholder="Deixe em branco para calcular automaticamente"
            />
            <span className="formulario__dica">
              Preencha apenas se o valor venal for diferente do calculado pela metragem.
            </span>
            <span className="formulario__dica formulario__dica--discreta">
              Cálculo automático: (Área do terreno × R$ 500,00) + (Área construída × R$
              800,00).
            </span>
            <ErroCampo mensagem={erros.valorVenalManual} />
          </label>
        </div>

        <div className="previa-valor" aria-live="polite">
          <div className="previa-valor__linha">
            <span className="previa-valor__rotulo">
              {valorManual > 0 ? 'Valor venal informado' : 'Valor venal estimado'}
            </span>
            <strong className="previa-valor__valor">{formatarMoeda(valorEfetivo)}</strong>
          </div>
          {valorManual > 0 ? (
            <span className="previa-valor__manual">
              O valor manual prevalece sobre o cálculo automático.
            </span>
          ) : (
            <span className="previa-valor__manual">
              O valor venal será calculado automaticamente.
            </span>
          )}
        </div>

        <div className="formulario__secao">
          <span className="formulario__secao-titulo">Endereço do imóvel</span>
          <div className="formulario__grade">
            <label className="grupo-campo">
              <span className="rotulo">CEP *</span>
              <input
                className={`campo${erros['endereco.cep'] ? ' campo--invalido' : ''}`}
                data-campo="endereco.cep"
                type="text"
                inputMode="numeric"
                value={formulario.endereco.cep}
                onChange={(evento) => alterarEndereco('cep', formatarCep(evento.target.value))}
                placeholder="00000-000"
                maxLength={9}
              />
              <ErroCampo mensagem={erros['endereco.cep']} />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Logradouro *</span>
              <input
                className={`campo${erros['endereco.logradouro'] ? ' campo--invalido' : ''}`}
                data-campo="endereco.logradouro"
                type="text"
                value={formulario.endereco.logradouro}
                onChange={(evento) => alterarEndereco('logradouro', evento.target.value)}
                placeholder="Rua, avenida..."
              />
              <ErroCampo mensagem={erros['endereco.logradouro']} />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Número *</span>
              <input
                className={`campo${erros['endereco.numero'] ? ' campo--invalido' : ''}`}
                data-campo="endereco.numero"
                type="text"
                value={formulario.endereco.numero}
                onChange={(evento) => alterarEndereco('numero', evento.target.value)}
                placeholder="ex.: 45"
              />
              <ErroCampo mensagem={erros['endereco.numero']} />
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
                className={`campo${erros['endereco.bairro'] ? ' campo--invalido' : ''}`}
                data-campo="endereco.bairro"
                type="text"
                value={formulario.endereco.bairro}
                onChange={(evento) => alterarEndereco('bairro', evento.target.value)}
                placeholder="ex.: Centro"
              />
              <ErroCampo mensagem={erros['endereco.bairro']} />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Cidade *</span>
              <input
                className={`campo${erros['endereco.cidade'] ? ' campo--invalido' : ''}`}
                data-campo="endereco.cidade"
                type="text"
                value={formulario.endereco.cidade}
                onChange={(evento) => alterarEndereco('cidade', evento.target.value)}
                placeholder="Central"
              />
              <ErroCampo mensagem={erros['endereco.cidade']} />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">UF *</span>
              <input
                className={`campo${erros['endereco.estado'] ? ' campo--invalido' : ''}`}
                data-campo="endereco.estado"
                type="text"
                value={formulario.endereco.estado}
                onChange={(evento) =>
                  alterarEndereco('estado', evento.target.value.toUpperCase().slice(0, 2))
                }
                placeholder="BA"
                maxLength={2}
              />
              <ErroCampo mensagem={erros['endereco.estado']} />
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
                className={`campo${erros.latitude ? ' campo--invalido' : ''}`}
                data-campo="latitude"
                type="number"
                step="0.000001"
                min="-90"
                max="90"
                value={formulario.latitude}
                onChange={(evento) => alterarCoordenada('latitude', evento.target.value)}
                placeholder="ex.: -11.132500"
              />
              <ErroCampo mensagem={erros.latitude} />
            </label>

            <label className="grupo-campo">
              <span className="rotulo">Longitude</span>
              <input
                className={`campo${erros.longitude ? ' campo--invalido' : ''}`}
                data-campo="longitude"
                type="number"
                step="0.000001"
                min="-180"
                max="180"
                value={formulario.longitude}
                onChange={(evento) => alterarCoordenada('longitude', evento.target.value)}
                placeholder="ex.: -42.113500"
              />
              <ErroCampo mensagem={erros.longitude} />
            </label>
          </div>
        </div>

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
