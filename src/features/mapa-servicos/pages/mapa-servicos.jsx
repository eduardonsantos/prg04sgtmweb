import { useEffect, useMemo, useState } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'
import {
  CATEGORIAS_SERVICOS,
  CENTRO_MAPA,
  ZOOM_MAPA,
  listarPontosServicos,
  obterCategoria,
} from '../services/mapa-servicos-servico.js'
import '../styles/mapa-servicos.css'

function ControladorMapa({ ponto }) {
  const mapa = useMap()

  useEffect(() => {
    if (!ponto) return
    mapa.flyTo(ponto.posicao, 17, { duration: 0.8 })
  }, [ponto, mapa])

  return null
}

export function MapaServicos() {
  const [categoriaAtiva, setCategoriaAtiva] = useState('todos')
  const [pontoSelecionado, setPontoSelecionado] = useState(null)
  const pontos = listarPontosServicos()

  const pontosFiltrados = useMemo(
    () =>
      categoriaAtiva === 'todos'
        ? pontos
        : pontos.filter((ponto) => ponto.categoria === categoriaAtiva),
    [categoriaAtiva, pontos],
  )

  const icones = useMemo(() => {
    const mapa = {}
    CATEGORIAS_SERVICOS.filter((categoria) => categoria.id !== 'todos').forEach(
      (categoria) => {
        mapa[categoria.id] = L.divIcon({
          className: 'marcador-mapa',
          html: `<span class="marcador-mapa__pino" style="--cor:${categoria.cor}"></span>`,
          iconSize: [30, 30],
          iconAnchor: [15, 30],
          popupAnchor: [0, -26],
        })
      },
    )
    return mapa
  }, [])

  return (
    <PaginaModulo
      titulo="Mapa de serviços"
      descricao="Pontos de atendimento público de Central-BA: administração, saúde, educação e lazer em um só lugar."
      icone="mapa"
      trilha={['Início', 'Serviços', 'Mapa de Serviços']}
      acaoCabecalho={null}
      ferramentas={
        <>
          <div
            className="mapa-servicos__filtros"
            role="group"
            aria-label="Filtrar pontos por categoria"
          >
            {CATEGORIAS_SERVICOS.map((categoria) => (
              <button
                key={categoria.id}
                type="button"
                className={`filtro-categoria${categoriaAtiva === categoria.id ? ' filtro-categoria--ativo' : ''}`}
                style={{ '--cor': categoria.cor }}
                aria-pressed={categoriaAtiva === categoria.id}
                onClick={() => {
                  setCategoriaAtiva(categoria.id)
                  setPontoSelecionado(null)
                }}
              >
                <Icone nome={categoria.icone} tamanho={15} />
                {categoria.rotulo}
              </button>
            ))}
          </div>
          <span className="modulo__contagem">
            <strong>{pontosFiltrados.length}</strong> ponto(s)
          </span>
        </>
      }
      conteudo={
        <div className="mapa-servicos__layout">
          <aside className="mapa-servicos__lista" aria-label="Lista de pontos de atendimento">
            <div className="mapa-servicos__lista-cabecalho">
              <h2>Pontos de atendimento</h2>
              <span>{pontosFiltrados.length}</span>
            </div>

            <ul>
              {pontosFiltrados.map((ponto) => {
                const categoria = obterCategoria(ponto.categoria)
                const selecionado = pontoSelecionado?.id === ponto.id

                return (
                  <li key={ponto.id}>
                    <button
                      type="button"
                      className={`ponto-servico${selecionado ? ' ponto-servico--ativo' : ''}`}
                      onClick={() => setPontoSelecionado(ponto)}
                    >
                      <span
                        className="ponto-servico__icone"
                        style={{ '--cor': categoria?.cor || '#0B4F9F' }}
                      >
                        <Icone nome={categoria?.icone || 'local'} tamanho={18} />
                      </span>
                      <span className="ponto-servico__texto">
                        <strong>{ponto.nome}</strong>
                        <span>{ponto.endereco}</span>
                        <span className="ponto-servico__horario">
                          <Icone nome="relogio" tamanho={12} /> {ponto.horario}
                        </span>
                      </span>
                      <Icone nome="seta" tamanho={15} className="ponto-servico__seta" />
                    </button>
                  </li>
                )
              })}
            </ul>
          </aside>

          <div className="mapa-servicos__mapa">
            <MapContainer
              center={CENTRO_MAPA}
              zoom={ZOOM_MAPA}
              scrollWheelZoom={false}
              className="mapa-leaflet"
            >
              <TileLayer
                attribution="&copy; contribuidores do OpenStreetMap"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {pontosFiltrados.map((ponto) => (
                <Marker
                  key={ponto.id}
                  position={ponto.posicao}
                  icon={icones[ponto.categoria]}
                  eventHandlers={{ click: () => setPontoSelecionado(ponto) }}
                >
                  <Popup>
                    <div className="popup-servico">
                      <strong>{ponto.nome}</strong>
                      <span>{ponto.endereco}</span>
                      <span>{ponto.horario}</span>
                      <span>{ponto.descricao}</span>
                    </div>
                  </Popup>
                </Marker>
              ))}

              <ControladorMapa ponto={pontoSelecionado} />
            </MapContainer>
          </div>
        </div>
      }
      aviso="As coordenadas são aproximadas e servem para a visualização urbana. O mapa usa Leaflet + OpenStreetMap e não depende de chaves de API."
    />
  )
}
