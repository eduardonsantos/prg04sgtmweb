import { useMemo, useState } from 'react'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'
import {
  CATEGORIAS_SERVICOS,
  listarPontosServicos,
  obterCategoria,
} from '../services/mapa-servicos-servico.js'
import '../styles/mapa-servicos.css'

export function MapaServicos() {
  const pontos = listarPontosServicos()
  const [categoriaAtiva, setCategoriaAtiva] = useState('todos')
  const [pontoSelecionado, setPontoSelecionado] = useState(pontos[0] ?? null)
  const [modoMapa, setModoMapa] = useState('mapa')
  const [zoom, setZoom] = useState(17)

  const pontosFiltrados = useMemo(
    () =>
      categoriaAtiva === 'todos'
        ? pontos
        : pontos.filter((ponto) => ponto.categoria === categoriaAtiva),
    [categoriaAtiva, pontos],
  )

  const urlMapa = useMemo(() => {
    if (!pontoSelecionado) return ''
    const visao = modoMapa === 'satelite' ? '&t=k' : ''
    return `https://maps.google.com/maps?q=${encodeURIComponent(pontoSelecionado.consultaMapa)}&z=${zoom}&output=embed${visao}`
  }, [modoMapa, pontoSelecionado, zoom])

  const urlExterna = useMemo(() => {
    if (!pontoSelecionado) return ''
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(pontoSelecionado.consultaMapa)}`
  }, [pontoSelecionado])

  function selecionarCategoria(id) {
    setCategoriaAtiva(id)
    const filtrados =
      id === 'todos' ? pontos : pontos.filter((ponto) => ponto.categoria === id)
    setPontoSelecionado(filtrados[0] ?? null)
  }

  function alterarZoom(delta) {
    setZoom((atual) => Math.min(20, Math.max(14, atual + delta)))
  }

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
                onClick={() => selecionarCategoria(categoria.id)}
              >
                <Icone nome={categoria.icone} tamanho={15} />
                {categoria.rotulo}
              </button>
            ))}
          </div>
          <span className="modulo__contagem">
            <strong>{pontosFiltrados.length}</strong> ponto(s)
          </span>
          <button
            type="button"
            className="botao botao--primario"
            onClick={() => selecionarCategoria(categoriaAtiva)}
          >
            <Icone nome="filtro" tamanho={15} />
            Filtrar
          </button>
          <button
            type="button"
            className="botao botao--secundario"
            onClick={() => selecionarCategoria('todos')}
          >
            <Icone nome="fechar" tamanho={15} />
            Limpar
          </button>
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

          <section className="mapa-servicos__mapa" aria-label="Mapa do ponto selecionado">
            <div className="mapa-servicos__mapa-cabecalho">
              <div className="mapa-servicos__ponto">
                <span className="mapa-servicos__ponto-rotulo">Ponto selecionado</span>
                <strong>{pontoSelecionado?.nome || 'Selecione um ponto'}</strong>
                <span>{pontoSelecionado?.endereco || 'Escolha um item na lista ao lado.'}</span>
                {pontoSelecionado?.horario && (
                  <span className="mapa-servicos__ponto-horario">
                    <Icone nome="relogio" tamanho={12} /> {pontoSelecionado.horario}
                  </span>
                )}
              </div>

              <div className="mapa-servicos__controles">
                <div className="mapa-servicos__modos" role="group" aria-label="Visão do mapa">
                  <button
                    type="button"
                    className={`botao-visao${modoMapa === 'mapa' ? ' botao-visao--ativo' : ''}`}
                    aria-pressed={modoMapa === 'mapa'}
                    onClick={() => setModoMapa('mapa')}
                  >
                    Mapa
                  </button>
                  <button
                    type="button"
                    className={`botao-visao${modoMapa === 'satelite' ? ' botao-visao--ativo' : ''}`}
                    aria-pressed={modoMapa === 'satelite'}
                    onClick={() => setModoMapa('satelite')}
                  >
                    Satélite
                  </button>
                </div>

                <div className="mapa-servicos__zoom" role="group" aria-label="Controle de zoom">
                  <button
                    type="button"
                    className="botao-zoom"
                    aria-label="Diminuir zoom"
                    disabled={zoom <= 14}
                    onClick={() => alterarZoom(-1)}
                  >
                    −
                  </button>
                  <span className="mapa-servicos__zoom-nivel" aria-live="polite">
                    {zoom}x
                  </span>
                  <button
                    type="button"
                    className="botao-zoom"
                    aria-label="Aumentar zoom"
                    disabled={zoom >= 20}
                    onClick={() => alterarZoom(1)}
                  >
                    +
                  </button>
                </div>

                <span className="mapa-servicos__zoom-aviso">
                  Use Ctrl + scroll ou duplo clique para zoom
                </span>

                {urlExterna && (
                  <a
                    className="botao botao--secundario botao--compacto"
                    href={urlExterna}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Icone nome="seta" tamanho={14} />
                    Abrir no Google Maps
                  </a>
                )}
              </div>
            </div>

            {urlMapa ? (
              <iframe
                key={urlMapa}
                className="mapa-google"
                title={`Mapa de ${pontoSelecionado?.nome || 'Central-BA'}`}
                src={urlMapa}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            ) : (
              <div className="modulo__vazio">
                <span className="modulo__vazio-icone">
                  <Icone nome="mapa" tamanho={24} />
                </span>
                <p>Selecione um ponto de atendimento para visualizar o mapa.</p>
              </div>
            )}
          </section>
        </div>
      }
      aviso="Mapa incorporado pelo Google Maps Embed, sem chave de API. Ao clicar em um ponto da lista, o mapa consulta o endereço correspondente."
    />
  )
}
