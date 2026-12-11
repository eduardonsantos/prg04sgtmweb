import { useEffect, useMemo, useState } from 'react'
import { useAutenticacao } from '../../../infrastructure/auth/use-autenticacao.js'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'
import { Selo } from '../../../infrastructure/components/selo.jsx'
import { formatarMoeda } from '../../../infrastructure/utils/formatadores.js'
import { normalizarTexto } from '../../../infrastructure/utils/texto.js'
import { listarContribuintes } from '../../contribuintes/services/contribuinte-service.js'
import { ModalImovel } from '../components/modal-imovel.jsx'
import {
  atualizarImovel,
  criarImovel,
  excluirImovel,
  listarImoveis,
} from '../services/imovel-service.js'
import '../styles/imoveis.css'

export function GerenciarImoveis() {
  const { sessao } = useAutenticacao()
  const [imoveis, setImoveis] = useState([])
  const [contribuintes, setContribuintes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [busca, setBusca] = useState('')
  const [modalAberto, setModalAberto] = useState(false)
  const [imovelEmEdicao, setImovelEmEdicao] = useState(null)
  const [versao, setVersao] = useState(0)

  const podeInativar = sessao?.nivelAcesso !== 'ATENDENTE'

  useEffect(() => {
    let ativo = true

    Promise.allSettled([listarImoveis(), listarContribuintes()]).then(
      ([resultadoImoveis, resultadoContribuintes]) => {
        if (!ativo) return

        if (resultadoImoveis.status === 'fulfilled') {
          setImoveis(Array.isArray(resultadoImoveis.value) ? resultadoImoveis.value : [])
        } else {
          setErro(resultadoImoveis.reason?.message || 'Não foi possível carregar os imóveis.')
        }

        if (resultadoContribuintes.status === 'fulfilled') {
          setContribuintes(
            Array.isArray(resultadoContribuintes.value) ? resultadoContribuintes.value : [],
          )
        } else if (resultadoImoveis.status === 'fulfilled') {
          setErro('Não foi possível carregar os contribuintes.')
        }

        setCarregando(false)
      },
    )

    return () => {
      ativo = false
    }
  }, [versao])

  const contribuintesAtivos = useMemo(
    () => contribuintes.filter((contribuinte) => contribuinte.ativo !== false),
    [contribuintes],
  )

  const imoveisFiltrados = useMemo(() => {
    const termo = normalizarTexto(busca.trim())

    return [...imoveis]
      .filter((imovel) =>
        normalizarTexto(
          `${imovel.inscricaoImobiliaria} ${imovel.contribuinteNome || ''} ${imovel.endereco?.bairro || ''}`,
        ).includes(termo),
      )
      .sort((a, b) =>
        String(a.inscricaoImobiliaria).localeCompare(String(b.inscricaoImobiliaria), 'pt-BR'),
      )
  }, [busca, imoveis])

  function recarregar() {
    setCarregando(true)
    setVersao((atual) => atual + 1)
  }

  async function salvarImovel(dados) {
    if (dados.id) {
      await atualizarImovel(dados)
      setSucesso('Imóvel atualizado com sucesso.')
    } else {
      await criarImovel(dados)
      setSucesso('Imóvel criado com sucesso.')
    }
    setErro('')
    recarregar()
  }

  async function inativarImovel(imovel) {
    if (!window.confirm(`Inativar o imóvel "${imovel.inscricaoImobiliaria}"?`)) return

    setErro('')
    setSucesso('')
    try {
      await excluirImovel(imovel.id)
      setSucesso('Imóvel inativado com sucesso.')
      recarregar()
    } catch (error) {
      setErro(error.message || 'Não foi possível inativar o imóvel.')
    }
  }

  return (
    <>
      <PaginaModulo
        titulo="Imóveis"
        descricao="Cadastro imobiliário do município, com proprietário, áreas e valor venal."
        icone="imoveis"
        acaoCabecalho={
          <button
            type="button"
            className="botao botao--primario"
            onClick={() => {
              setImovelEmEdicao(null)
              setModalAberto(true)
            }}
          >
            <Icone nome="mais" tamanho={18} />
            Novo imóvel
          </button>
        }
        ferramentas={
          <>
            <label className="modulo__busca">
              <Icone nome="busca" tamanho={18} />
              <input
                type="search"
                value={busca}
                onChange={(evento) => setBusca(evento.target.value)}
                placeholder="Buscar por inscrição, proprietário ou bairro..."
                aria-label="Buscar imóveis"
              />
            </label>
            <span className="modulo__contagem">
              <strong>{imoveisFiltrados.length}</strong> imóvel(is)
            </span>
          </>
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
        conteudo={
          <div className="modulo__tabela-wrapper">
            {carregando ? (
              <div className="modulo__vazio">
                <p>Carregando imóveis...</p>
              </div>
            ) : imoveisFiltrados.length === 0 ? (
              <div className="modulo__vazio">
                <span className="modulo__vazio-icone">
                  <Icone nome="imoveis" tamanho={26} />
                </span>
                <p>Nenhum imóvel encontrado.</p>
              </div>
            ) : (
              <table className="modulo__tabela">
                <thead>
                  <tr>
                    <th scope="col">Inscrição</th>
                    <th scope="col">Proprietário</th>
                    <th scope="col">Bairro</th>
                    <th scope="col">Valor venal</th>
                    <th scope="col">Situação</th>
                    <th scope="col" className="modulo__acoes-coluna">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {imoveisFiltrados.map((imovel) => (
                    <tr key={imovel.id}>
                      <td>
                        <strong className="tabela__destaque">{imovel.inscricaoImobiliaria}</strong>
                      </td>
                      <td>
                        <div className="imovel-info">
                          <strong>{imovel.contribuinteNome || 'Não informado'}</strong>
                          <span>Contribuinte #{imovel.contribuinteId ?? '—'}</span>
                        </div>
                      </td>
                      <td>{imovel.endereco?.bairro || '—'}</td>
                      <td>
                        <span className="imovel-valor">{formatarMoeda(imovel.valorVenal)}</span>
                      </td>
                      <td>
                        <Selo tom={imovel.ativo === false ? 'vencido' : 'pago'}>
                          {imovel.ativo === false ? 'Inativo' : 'Ativo'}
                        </Selo>
                      </td>
                      <td className="modulo__acoes-coluna">
                        <div className="acoes-tabela">
                          <button
                            type="button"
                            className="botao-icone"
                            title="Editar imóvel"
                            aria-label={`Editar imóvel ${imovel.inscricaoImobiliaria}`}
                            onClick={() => {
                              setImovelEmEdicao(imovel)
                              setModalAberto(true)
                            }}
                          >
                            <Icone nome="lapis" tamanho={16} />
                          </button>
                          {podeInativar && imovel.ativo !== false && (
                            <button
                              type="button"
                              className="botao-icone"
                              title="Inativar imóvel"
                              aria-label={`Inativar imóvel ${imovel.inscricaoImobiliaria}`}
                              onClick={() => inativarImovel(imovel)}
                            >
                              <Icone nome="bloqueado" tamanho={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        }
        aviso="Quando o valor venal não é informado manualmente, o sistema usa areaTerreno × R$ 500,00 + areaConstruida × R$ 800,00."
      />

      {modalAberto && (
        <ModalImovel
          imovel={imovelEmEdicao}
          contribuintes={contribuintesAtivos}
          aoFechar={() => {
            setModalAberto(false)
            setImovelEmEdicao(null)
          }}
          aoSalvar={salvarImovel}
        />
      )}
    </>
  )
}
