import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import './mapa-interativo.css'

const CENTRO_CENTRAL_BA = [-11.1325, -42.1135]
const ZOOM_PADRAO_MAPA = 16
const ZOOM_MAXIMO_MAPA = 20

// GIF transparente de 1x1 usado quando um tile falha ao carregar.
const TILE_TRANSPARENTE =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

const CAMADAS_TILE = {
  ruas: {
    rotulo: 'Mapa de Ruas',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    opcoes: {
      attribution: '&copy; OpenStreetMap',
      maxNativeZoom: 19,
      maxZoom: ZOOM_MAXIMO_MAPA,
      errorTileUrl: TILE_TRANSPARENTE,
    },
  },
  satelite: {
    rotulo: 'Satélite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    opcoes: {
      attribution: '&copy; Esri',
      maxNativeZoom: 18,
      maxZoom: ZOOM_MAXIMO_MAPA,
      errorTileUrl: TILE_TRANSPARENTE,
    },
  },
}

function criarIconePino(cor = '#0B4F9F', selecionado = false) {
  const largura = selecionado ? 36 : 28
  const altura = selecionado ? 46 : 36
  const borda = selecionado ? '#0F172A' : '#FFFFFF'
  const espessura = selecionado ? 2.4 : 2

  const html = `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 32 42" style="display:block;filter:drop-shadow(0 2px 4px rgba(15,23,42,0.38));"><path d="M16 1.5C8.54 1.5 2.5 7.54 2.5 15c0 10.1 13.5 24.8 13.5 24.8S29.5 25.1 29.5 15C29.5 7.54 23.46 1.5 16 1.5Z" fill="${cor}" stroke="${borda}" stroke-width="${espessura}"/><circle cx="16" cy="15" r="5.5" fill="#FFFFFF"/></svg>`

  return L.divIcon({
    className: `mapa-interativo__pino${selecionado ? ' mapa-interativo__pino--selecionado' : ''}`,
    html,
    iconSize: [largura, altura],
    iconAnchor: [largura / 2, altura - 2],
    popupAnchor: [0, -(altura - 6)],
  })
}

function coordenadaValida(lat, lng) {
  if (lat === null || lat === undefined || lat === '') return false
  if (lng === null || lng === undefined || lng === '') return false
  const nLat = Number(lat)
  const nLng = Number(lng)
  return (
    Number.isFinite(nLat) &&
    Number.isFinite(nLng) &&
    nLat >= -90 &&
    nLat <= 90 &&
    nLng >= -180 &&
    nLng <= 180
  )
}

/**
 * Mapa interativo baseado em Leaflet puro (sem react-leaflet), com suporte
 * a alternância entre Mapa de Ruas (OSM) e Satélite (Esri World Imagery),
 * pinos SVG personalizados e modo de seleção de coordenadas por clique.
 */
export function MapaInterativo({
  centro = CENTRO_CENTRAL_BA,
  zoom = ZOOM_PADRAO_MAPA,
  altura = '460px',
  camadaInicial = 'ruas',
  modoSelecao = false,
  posicaoSelecionada = null,
  aoSelecionarPosicao,
  marcadores = [],
  marcadorSelecionadoId = null,
  aoClicarMarcador,
  tituloAria = 'Mapa interativo de Central-BA',
  className = '',
}) {
  const containerRef = useRef(null)
  const mapaRef = useRef(null)
  const camadaTileRef = useRef(null)
  const camadaMarcadoresRef = useRef(null)
  const aoSelecionarPosicaoRef = useRef(aoSelecionarPosicao)
  const aoClicarMarcadorRef = useRef(aoClicarMarcador)
  const modoSelecaoRef = useRef(modoSelecao)

  const [camadaAtiva, setCamadaAtiva] = useState(
    camadaInicial === 'satelite' ? 'satelite' : 'ruas',
  )

  useEffect(() => {
    aoSelecionarPosicaoRef.current = aoSelecionarPosicao
  }, [aoSelecionarPosicao])

  useEffect(() => {
    aoClicarMarcadorRef.current = aoClicarMarcador
  }, [aoClicarMarcador])

  useEffect(() => {
    modoSelecaoRef.current = modoSelecao
  }, [modoSelecao])

  const latCentro = Number(centro?.[0])
  const lngCentro = Number(centro?.[1])
  const [centroLatEfetivo, centroLngEfetivo] = coordenadaValida(latCentro, lngCentro)
    ? [latCentro, lngCentro]
    : CENTRO_CENTRAL_BA
  const zoomEfetivo = Number.isFinite(Number(zoom)) ? Number(zoom) : ZOOM_PADRAO_MAPA

  useEffect(() => {
    const elemento = containerRef.current
    if (!elemento) return undefined

    const mapa = L.map(elemento, {
      center: [centroLatEfetivo, centroLngEfetivo],
      zoom: zoomEfetivo,
      maxZoom: ZOOM_MAXIMO_MAPA,
      scrollWheelZoom: true,
    })

    const grupoMarcadores = L.layerGroup().addTo(mapa)
    mapaRef.current = mapa
    camadaMarcadoresRef.current = grupoMarcadores

    function aoClicarMapa(evento) {
      if (!modoSelecaoRef.current || !aoSelecionarPosicaoRef.current) return
      const { lat, lng } = evento.latlng
      aoSelecionarPosicaoRef.current({
        latitude: Number(lat.toFixed(6)),
        longitude: Number(lng.toFixed(6)),
      })
    }

    mapa.on('click', aoClicarMapa)

    let observador = null
    if (typeof ResizeObserver !== 'undefined') {
      observador = new ResizeObserver(() => {
        mapa.invalidateSize({ pan: false })
      })
      observador.observe(elemento)
    }

    function invalidarTamanho() {
      mapa.invalidateSize({ pan: false })
    }

    // Garante o cálculo correto do container quando o mapa é montado dentro
    // de um modal, inclusive durante/logo após a animação de abertura.
    let quadroInvalidacao = null
    if (typeof requestAnimationFrame !== 'undefined') {
      quadroInvalidacao = requestAnimationFrame(invalidarTamanho)
    }

    const temporizadores = [
      setTimeout(invalidarTamanho, 180),
      setTimeout(invalidarTamanho, 400),
    ]

    return () => {
      if (quadroInvalidacao !== null && typeof cancelAnimationFrame !== 'undefined') {
        cancelAnimationFrame(quadroInvalidacao)
      }
      temporizadores.forEach((temporizador) => clearTimeout(temporizador))
      observador?.disconnect()
      mapa.off('click', aoClicarMapa)
      mapa.remove()
      mapaRef.current = null
      camadaTileRef.current = null
      camadaMarcadoresRef.current = null
    }
    // Inicializa a instância do Leaflet apenas na montagem do componente.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const mapa = mapaRef.current
    if (!mapa) return

    if (camadaTileRef.current) {
      mapa.removeLayer(camadaTileRef.current)
    }

    const configuracao = CAMADAS_TILE[camadaAtiva] || CAMADAS_TILE.ruas
    const novaCamada = L.tileLayer(configuracao.url, configuracao.opcoes)
    novaCamada.addTo(mapa)
    camadaTileRef.current = novaCamada
  }, [camadaAtiva])

  useEffect(() => {
    const mapa = mapaRef.current
    if (!mapa) return
    mapa.setView([centroLatEfetivo, centroLngEfetivo], zoomEfetivo, { animate: true })
  }, [centroLatEfetivo, centroLngEfetivo, zoomEfetivo])

  useEffect(() => {
    const grupo = camadaMarcadoresRef.current
    if (!grupo) return

    grupo.clearLayers()

    if (
      modoSelecao &&
      coordenadaValida(posicaoSelecionada?.latitude, posicaoSelecionada?.longitude)
    ) {
      L.marker(
        [Number(posicaoSelecionada.latitude), Number(posicaoSelecionada.longitude)],
        {
          icon: criarIconePino('#0B4F9F', true),
        },
      ).addTo(grupo)
      return
    }

    if (!Array.isArray(marcadores) || marcadores.length === 0) return

    marcadores.forEach((marcador) => {
      if (!coordenadaValida(marcador.latitude, marcador.longitude)) return

      const selecionado =
        marcadorSelecionadoId !== null &&
        marcadorSelecionadoId !== undefined &&
        String(marcador.id) === String(marcadorSelecionadoId)

      const pino = L.marker([Number(marcador.latitude), Number(marcador.longitude)], {
        icon: criarIconePino(marcador.cor || '#0B4F9F', selecionado),
      })

      if (marcador.titulo) {
        pino.bindTooltip(marcador.titulo, {
          direction: 'top',
          offset: [0, -34],
        })
      }

      pino.on('click', () => {
        aoClicarMarcadorRef.current?.(marcador)
      })

      pino.addTo(grupo)
    })
  }, [marcadores, marcadorSelecionadoId, modoSelecao, posicaoSelecionada])

  return (
    <div
      className={`mapa-interativo${modoSelecao ? ' mapa-interativo--selecao' : ''} ${className}`.trim()}
      style={{ height: altura }}
    >
      <div
        ref={containerRef}
        className="mapa-interativo__canvas"
        role="region"
        aria-label={tituloAria}
      />

      <div
        className="mapa-interativo__controles"
        role="group"
        aria-label="Camada do mapa"
      >
        <button
          type="button"
          className={`mapa-interativo__camada${camadaAtiva === 'ruas' ? ' mapa-interativo__camada--ativo' : ''}`}
          aria-pressed={camadaAtiva === 'ruas'}
          onClick={() => setCamadaAtiva('ruas')}
        >
          Mapa de Ruas
        </button>
        <button
          type="button"
          className={`mapa-interativo__camada${camadaAtiva === 'satelite' ? ' mapa-interativo__camada--ativo' : ''}`}
          aria-pressed={camadaAtiva === 'satelite'}
          onClick={() => setCamadaAtiva('satelite')}
        >
          Satélite
        </button>
      </div>
    </div>
  )
}
