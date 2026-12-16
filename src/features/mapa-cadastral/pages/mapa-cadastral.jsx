import { useEffect, useMemo, useState } from 'react'
import { MapaInterativo } from '../../../componentes/mapa-interativo.jsx'
import { useAutenticacao } from '../../../infrastructure/auth/use-autenticacao.js'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'
import { Selo } from '../../../infrastructure/components/selo.jsx'
import { formatarMoeda, formatarNumero } from '../../../infrastructure/utils/formatadores.js'
import { normalizarTexto } from '../../../infrastructure/utils/texto.js'
import { listarBoletos } from '../../boletos/services/boleto-service.js'
import { listarContribuintes } from '../../contribuintes/services/contribuinte-service.js'
import { ModalImovel } from '../../imoveis/components/modal-imovel.jsx'
import { atualizarImovel, listarImoveis } from '../../imoveis/services/imovel-service.js'
import { listarLancamentos } from '../../lancamentos/services/lancamento-service.js'
import {
  classificarSituacaoFiscalImovel,
  formatarEnderecoImovel,
  possuiCoordenadasImovel,
  SITUACOES_FISCAIS,
} from '../services/mapa-cadastral-servico.js'
import '../styles/mapa-cadastral.css'

export function MapaCadastral() {
  const { sessao } = useAutenticacao()
  const podeAlterarContribuinte = ['ADMIN', 'GERENTE', 'FISCAL'].includes(sessao?.nivelAcesso)

  const [imoveis, setImoveis] = useState([])
  const [contribuintes, setContribuintes] = useState([])
  const [lancamentos, setLancamentos] = useState([])
  const [boletos, setBoletos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  const [busca, setBusca] = useState('')
  const [situacaoFiltro, setSituacaoFiltro] = useState('TODOS')
  const [imovelSelecionadoId, setImovelSelecionadoId] = useState(null)
  const [centroMapa, setCentroMapa] = useState(null)
  const [zoomMapa, setZoomMapa] = useState(16)
  const [imovelParaDemarcar, setImovelParaDemarcar] = useState(null)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    let ativo = true

    Promise.allSettled([
      listarImoveis(),
      listarLancamentos(),
      listarBoletos(),
      listarContribuintes(),
    ]).then(([resImoveis, resLancamentos, resBoletos, resContribuintes]) => {
      if (!ativo) return

      if (resImoveis.status === 'fulfilled') {
        setImoveis(Array.isArray(resImoveis.value) ? resImoveis.value : [])
      } else {
        setErro(resImoveis.reason?.message || 'Não foi possível carregar os imóveis.')
      }

      if (resLancamentos.status === 'fulfilled') {
        setLancamentos(Array.isArray(resLancamentos.value) ? resLancamentos.value : [])
      }

      if (resBoletos.status === 'fulfilled') {
        setBoletos(Array.isArray(resBoletos.value) ? resBoletos.value : [])
      }

      if (resContribuintes.status === 'fulfilled') {
        setContribuintes(Array.isArray(resContribuintes.value) ? resContribuintes.value : [])
      }

      setCarregando(false)
    })

    return () => {
      ativo = false
    }
  }, [versao])

  const contribuintesAtivos = useMemo(
    () => contribuintes.filter((contribuinte) => contribuinte.ativo !== false),
    [contribuintes],
  )

  const imoveisClassificados = useMemo(() => {
    return imoveis
      .filter((imovel) => imovel.ativo !== false)
      .map((imovel) => {
        const situacaoFiscal = classificarSituacaoFiscalImovel(imovel, lancamentos, boletos)
        const georreferenciado = possuiCoordenadasImovel(imovel)
        const enderecoFormatado = formatarEnderecoImovel(imovel.endereco)
        return {
          ...imovel,
          situacaoFiscal,
          georreferenciado,
          enderecoFormatado,
        }
      })
      .sort((a, b) =>
        String(a.inscricaoImobiliaria).localeCompare(String(b.inscricaoImobiliaria), 'pt-BR'),
      )
  }, [boletos, imoveis, lancamentos])

  const totalGeorreferenciados = useMemo(
    () => imoveisClassificados.filter((imovel) => imovel.georreferenciado).length,
    [imoveisClassificados],
  )

  const contagemPorSituacao = useMemo(() => {
    const contagem = {
      ADIMPLENTE: 0,
      PENDENTE: 0,
      INADIMPLENTE: 0,
      SEM_LANCAMENTO: 0,
    }
    imoveisClassificados.forEach((imovel) => {
      const codigo = imovel.situacaoFiscal.codigo
      if (codigo in contagem) contagem[codigo] += 1
    })
    return contagem
  }, [imoveisClassificados])

  const imoveisFiltrados = useMemo(() => {
    const termo = normalizarTexto(busca.trim())

    return imoveisClassificados.filter((imovel) => {
      const textoBusca = normalizarTexto(
        `${imovel.inscricaoImobiliaria} ${imovel.contribuinteNome || ''} ${imovel.enderecoFormatado} ${imovel.endereco?.cep || ''}`,
      )
      const combinaBusca = !termo || textoBusca.includes(termo)
      const combinaSituacao =
        situacaoFiltro === 'TODOS' || imovel.situacaoFiscal.codigo === situacaoFiltro
      return combinaBusca && combinaSituacao
    })
  }, [busca, imoveisClassificados, situacaoFiltro])

  const marcadoresMapa = useMemo(
    () =>
      imoveisFiltrados
        .filter((imovel) => imovel.georreferenciado)
        .map((imovel) => ({
          id: imovel.id,
          latitude: Number(imovel.latitude),
          longitude: Number(imovel.longitude),
          cor: imovel.situacaoFiscal.cor,
          titulo: `${imovel.inscricaoImobiliaria} · ${imovel.situacaoFiscal.rotulo}`,
          imovel,
        })),
    [imoveisFiltrados],
  )

  const imovelSelecionado = useMemo(
    () =>
      imoveisClassificados.find(
        (imovel) =>
          imovel.georreferenciado && String(imovel.id) === String(imovelSelecionadoId),
      ) || null,
    [imoveisClassificados, imovelSelecionadoId],
  )

  // Em foco, somente o pino selecionado é renderizado.
  const marcadoresExibidos = useMemo(() => {
    if (!imovelSelecionado) return marcadoresMapa

    return [
      {
        id: imovelSelecionado.id,
        latitude: Number(imovelSelecionado.latitude),
        longitude: Number(imovelSelecionado.longitude),
        cor: imovelSelecionado.situacaoFiscal.cor,
        titulo: `${imovelSelecionado.inscricaoImobiliaria} · ${imovelSelecionado.situacaoFiscal.rotulo}`,
        imovel: imovelSelecionado,
      },
    ]
  }, [imovelSelecionado, marcadoresMapa])

  const imovelPossuiDebitosEmAberto = useMemo(() => {
    const lancamentosPorImovel = new Map()
    lancamentos
      .filter((lancamento) => lancamento.ativo !== false)
      .forEach((lancamento) => {
        const chave = String(lancamento.imovelId)
        const lista = lancamentosPorImovel.get(chave) || []
        lista.push(String(lancamento.id))
        lancamentosPorImovel.set(chave, lista)
      })

    return (imovelId) => {
      const idsLancamentos = new Set(lancamentosPorImovel.get(String(imovelId)) || [])
      return boletos.some(
        (boleto) =>
          boleto.ativo !== false &&
          ['PENDENTE', 'VENCIDO'].includes(boleto.status) &&
          idsLancamentos.has(String(boleto.lancamentoId)),
      )
    }
  }, [boletos, lancamentos])

  function recarregar() {
    setCarregando(true)
    setVersao((atual) => atual + 1)
  }

  function voltarVisaoGeral() {
    setImovelSelecionadoId(null)
    setCentroMapa([-11.1325, -42.1135])
    setZoomMapa(16)
  }

  function selecionarImovelGeorreferenciado(imovel) {
    if (!possuiCoordenadasImovel(imovel)) return

    // Clicar novamente no imóvel já selecionado volta para a visão geral.
    if (String(imovelSelecionadoId) === String(imovel.id)) {
      voltarVisaoGeral()
      return
    }

    setImovelSelecionadoId(imovel.id)
    setCentroMapa([Number(imovel.latitude), Number(imovel.longitude)])
    setZoomMapa(18)
  }

  function limparFiltros() {
    setBusca('')
    setSituacaoFiltro('TODOS')
    voltarVisaoGeral()
  }

  async function salvarDemarcacao(dados) {
    const atualizado = await atualizarImovel(dados)
    setSucesso(`Localização do imóvel ${dados.inscricaoImobiliaria} atualizada com sucesso.`)
    setErro('')
    recarregar()

    const imovelComCoordenadas = atualizado || dados
    if (possuiCoordenadasImovel(imovelComCoordenadas)) {
      setImovelSelecionadoId(imovelComCoordenadas.id)
      setCentroMapa([
        Number(imovelComCoordenadas.latitude),
        Number(imovelComCoordenadas.longitude),
      ])
      setZoomMapa(18)
    }
  }

  return (
    <>
      <PaginaModulo
        titulo="Mapa Cadastral"
        descricao="Georreferenciamento dos imóveis de Central-BA com situação fiscal dos tributos e demarcação de terrenos."
        icone="mapa"
        trilha={['Início', 'Cadastros', 'Mapa Cadastral']}
        resumo={`Georreferenciados: ${totalGeorreferenciados} de ${imoveisClassificados.length}`}
        acaoCabecalho={
          <button type="button" className="botao botao--secundario" onClick={recarregar}>
            <Icone nome="filtro" tamanho={15} />
            Atualizar mapa
          </button>
        }
        alerta={
          <>
            {erro && (
              <div className="alerta alerta--erro" role="alert">
                {erro}
              </div>
            )}
            {sucesso && (
              <div className="alerta alerta--sucesso" role="status">
                {sucesso}
              </div>
            )}
          </>
        }
        ferramentas={
          <>
            <div
              className="mapa-cadastral__legenda"
              role="group"
              aria-label="Legenda e filtro rápido por situação fiscal"
            >
              {SITUACOES_FISCAIS.map((situacao) => {
                const ativo = situacaoFiltro === situacao.codigo
                return (
                  <button
                    key={situacao.codigo}
                    type="button"
                    className={`legenda-situacao${ativo ? ' legenda-situacao--ativo' : ''}`}
                    style={{ '--cor': situacao.cor, '--cor-texto': situacao.corTexto }}
                    aria-pressed={ativo}
                    title={situacao.descricao}
                    onClick={() =>
                      setSituacaoFiltro((atual) =>
                        atual === situacao.codigo ? 'TODOS' : situacao.codigo,
                      )
                    }
                  >
                    <span className="legenda-situacao__ponto" aria-hidden="true" />
                    <span>{situacao.rotulo}</span>
                    <span className="legenda-situacao__qtd">
                      {contagemPorSituacao[situacao.codigo] ?? 0}
                    </span>
                  </button>
                )
              })}
            </div>

            {(busca || situacaoFiltro !== 'TODOS') && (
              <button
                type="button"
                className="botao botao--secundario botao--compacto"
                onClick={limparFiltros}
              >
                <Icone nome="fechar" tamanho={14} />
                Limpar filtros
              </button>
            )}
          </>
        }
        conteudo={
          <div className="mapa-cadastral__layout">
            <aside className="mapa-cadastral__lista" aria-label="Lista de imóveis cadastrados">
              <div className="mapa-cadastral__lista-cabecalho">
                <h2>Imóveis cadastrados</h2>
                <span className="mapa-cadastral__georref-resumo">
                  {totalGeorreferenciados}/{imoveisClassificados.length} georreferenciados
                </span>
              </div>

              <div className="mapa-cadastral__controles-lista">
                <label className="modulo__busca">
                  <Icone nome="busca" tamanho={17} />
                  <input
                    type="search"
                    value={busca}
                    onChange={(evento) => setBusca(evento.target.value)}
                    placeholder="Buscar por inscrição, proprietário ou endereço..."
                    aria-label="Buscar imóveis no mapa cadastral"
                  />
                </label>

                <label className="modulo__filtro">
                  <span className="sr-only">Filtrar por situação fiscal</span>
                  <select
                    className="campo"
                    value={situacaoFiltro}
                    onChange={(evento) => setSituacaoFiltro(evento.target.value)}
                  >
                    <option value="TODOS">Situação fiscal: todas</option>
                    {SITUACOES_FISCAIS.map((situacao) => (
                      <option key={situacao.codigo} value={situacao.codigo}>
                        {situacao.rotulo}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <ul className="mapa-cadastral__itens">
                {carregando && (
                  <li className="modulo__vazio">
                    <p>Carregando cadastro imobiliário...</p>
                  </li>
                )}

                {!carregando && imoveisFiltrados.length === 0 && (
                  <li className="modulo__vazio">
                    <span className="modulo__vazio-icone">
                      <Icone nome="imoveis" tamanho={22} />
                    </span>
                    <p>Nenhum imóvel encontrado para os filtros informados.</p>
                  </li>
                )}

                {!carregando &&
                  imoveisFiltrados.map((imovel) => {
                    const selecionado = String(imovelSelecionadoId) === String(imovel.id)

                    return (
                      <li
                        key={imovel.id}
                        className={`imovel-mapa-item${selecionado ? ' imovel-mapa-item--ativo' : ''}`}
                      >
                        {imovel.georreferenciado ? (
                          <button
                            type="button"
                            className="imovel-mapa-item__botao"
                            aria-pressed={selecionado}
                            onClick={() => selecionarImovelGeorreferenciado(imovel)}
                          >
                            <div className="imovel-mapa-item__topo">
                              <span className="imovel-mapa-item__inscricao">
                                <span
                                  className="imovel-mapa-item__pino-cor"
                                  style={{ background: imovel.situacaoFiscal.cor }}
                                  aria-hidden="true"
                                />
                                {imovel.inscricaoImobiliaria}
                              </span>

                              <div className="imovel-mapa-item__selos">
                                <Selo tom={imovel.situacaoFiscal.tom}>
                                  {imovel.situacaoFiscal.rotulo}
                                </Selo>
                              </div>
                            </div>

                            <div className="imovel-mapa-item__corpo">
                              <strong>
                                {imovel.contribuinteNome || 'Proprietário não informado'}
                              </strong>
                              <span>{imovel.enderecoFormatado}</span>
                            </div>
                          </button>
                        ) : (
                          <div className="imovel-mapa-item__conteudo">
                            <div className="imovel-mapa-item__topo">
                              <span className="imovel-mapa-item__inscricao">
                                <span
                                  className="imovel-mapa-item__pino-cor"
                                  style={{ background: imovel.situacaoFiscal.cor }}
                                  aria-hidden="true"
                                />
                                {imovel.inscricaoImobiliaria}
                              </span>

                              <div className="imovel-mapa-item__selos">
                                <Selo tom="neutro">Sem pino</Selo>
                                <Selo tom={imovel.situacaoFiscal.tom}>
                                  {imovel.situacaoFiscal.rotulo}
                                </Selo>
                              </div>
                            </div>

                            <div className="imovel-mapa-item__corpo">
                              <strong>
                                {imovel.contribuinteNome || 'Proprietário não informado'}
                              </strong>
                              <span>{imovel.enderecoFormatado}</span>
                            </div>

                            <div className="imovel-mapa-item__acao">
                              <button
                                type="button"
                                className="botao botao--primario botao--compacto"
                                onClick={() => setImovelParaDemarcar(imovel)}
                              >
                                <Icone nome="local" tamanho={14} />
                                Demarcar no mapa
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    )
                  })}
              </ul>
            </aside>

            <section className="mapa-cadastral__painel-mapa" aria-label="Mapa cadastral interativo">
              <MapaInterativo
                centro={centroMapa}
                zoom={zoomMapa}
                altura="500px"
                camadaInicial="satelite"
                marcadores={marcadoresExibidos}
                marcadorSelecionadoId={imovelSelecionadoId}
                aoClicarMarcador={(marcador) => {
                  if (marcador?.imovel) {
                    selecionarImovelGeorreferenciado(marcador.imovel)
                  }
                }}
                tituloAria="Mapa cadastral dos imóveis de Central-BA"
              >
                <div className="mapa-cadastral__status-mapa" aria-live="polite">
                  {imovelSelecionado ? (
                    <span className="mapa-cadastral__foco-badge">
                      <Icone nome="local" tamanho={13} />
                      Modo foco: 1 imóvel em exibição
                    </span>
                  ) : (
                    <span className="mapa-cadastral__contador-pinos">
                      {marcadoresExibidos.length} pino(s) exibido(s)
                    </span>
                  )}
                </div>

                {imovelSelecionado && (
                  <button
                    type="button"
                    className="botao botao--primario botao--compacto mapa-cadastral__voltar-mapa"
                    onClick={voltarVisaoGeral}
                  >
                    <Icone nome="seta" tamanho={14} />
                    Voltar para visão geral
                  </button>
                )}
              </MapaInterativo>

              {imovelSelecionado ? (
                <div className="mapa-cadastral__detalhes" aria-live="polite">
                  <div className="mapa-cadastral__detalhes-topo">
                    <div>
                      <span className="mapa-cadastral__detalhes-sobretitulo">
                        Imóvel selecionado
                      </span>
                      <h3>Inscrição {imovelSelecionado.inscricaoImobiliaria}</h3>
                    </div>

                    <div className="mapa-cadastral__detalhes-acoes">
                      <Selo tom={imovelSelecionado.situacaoFiscal.tom}>
                        {imovelSelecionado.situacaoFiscal.rotulo}
                      </Selo>
                      <button
                        type="button"
                        className="botao botao--secundario botao--compacto"
                        onClick={() => setImovelParaDemarcar(imovelSelecionado)}
                      >
                        <Icone nome="lapis" tamanho={14} />
                        Reposicionar pino
                      </button>
                      <button
                        type="button"
                        className="botao botao--secundario botao--compacto"
                        onClick={voltarVisaoGeral}
                      >
                        <Icone nome="seta" tamanho={14} />
                        Voltar para visão geral
                      </button>
                    </div>
                  </div>

                  <dl className="mapa-cadastral__ficha">
                    <div>
                      <dt>Inscrição Imobiliária</dt>
                      <dd>{imovelSelecionado.inscricaoImobiliaria}</dd>
                    </div>
                    <div>
                      <dt>Proprietário</dt>
                      <dd>{imovelSelecionado.contribuinteNome || 'Não informado'}</dd>
                    </div>
                    <div>
                      <dt>Situação Fiscal</dt>
                      <dd>{imovelSelecionado.situacaoFiscal.rotulo}</dd>
                    </div>
                    <div>
                      <dt>Área (Terreno / Construída)</dt>
                      <dd>
                        {formatarNumero(imovelSelecionado.areaTerreno)} m² /{' '}
                        {formatarNumero(imovelSelecionado.areaConstruida)} m²
                      </dd>
                    </div>
                    <div>
                      <dt>Valor Venal</dt>
                      <dd>{formatarMoeda(imovelSelecionado.valorVenal)}</dd>
                    </div>
                    <div>
                      <dt>Endereço</dt>
                      <dd>{imovelSelecionado.enderecoFormatado}</dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <div className="mapa-cadastral__dica-selecao">
                  <Icone nome="info" tamanho={16} />
                  <span>
                    Clique em um pino no mapa ou em um imóvel georreferenciado na lista à esquerda
                    para centralizar o lote e visualizar a ficha cadastral completa.
                  </span>
                </div>
              )}
            </section>
          </div>
        }
        aviso="Use a rolagem do mouse para zoom direto e alterne entre Satélite e Mapa de Ruas no canto superior direito do mapa."
      />

      {imovelParaDemarcar && (
        <ModalImovel
          imovel={imovelParaDemarcar}
          contribuintes={contribuintesAtivos}
          possuiDebitosEmAberto={imovelPossuiDebitosEmAberto(imovelParaDemarcar.id)}
          podeAlterarContribuinte={podeAlterarContribuinte}
          aoFechar={() => setImovelParaDemarcar(null)}
          aoSalvar={salvarDemarcacao}
        />
      )}
    </>
  )
}
