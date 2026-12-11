import { useEffect, useMemo, useState } from 'react'
import { useAutenticacao } from '../../../infrastructure/auth/use-autenticacao.js'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'
import { normalizarTexto } from '../../../infrastructure/utils/texto.js'
import { ModalIptu } from '../components/modal-iptu.jsx'
import {
  atualizarImposto,
  criarImposto,
  excluirImposto,
  listarImpostos,
} from '../services/imposto-service.js'
import '../styles/impostos.css'

function formatarPercentual(valor) {
  if (valor === null || valor === undefined || valor === '') return '—'
  return `${Number(valor).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  })}%`
}

export function GerenciarImpostos() {
  const { sessao } = useAutenticacao()
  const podeGerenciar = ['ADMIN', 'FISCAL'].includes(sessao?.nivelAcesso)

  const [impostos, setImpostos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [busca, setBusca] = useState('')
  const [modalAberto, setModalAberto] = useState(false)
  const [impostoEmEdicao, setImpostoEmEdicao] = useState(null)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    let ativo = true

    listarImpostos()
      .then((dados) => {
        if (!ativo) return
        setImpostos(Array.isArray(dados) ? dados : [])
        setErro('')
      })
      .catch((error) => {
        if (ativo) setErro(error.message || 'Não foi possível carregar os impostos.')
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [versao])

  const impostosFiltrados = useMemo(() => {
    const termo = normalizarTexto(busca.trim())
    return [...impostos]
      .filter(
        (imposto) =>
          imposto.ativo !== false &&
          normalizarTexto(`${imposto.descricao} ${imposto.anoExercicio}`).includes(termo),
      )
      .sort((a, b) => Number(b.anoExercicio) - Number(a.anoExercicio))
  }, [busca, impostos])

  function recarregar() {
    setCarregando(true)
    setVersao((atual) => atual + 1)
  }

  async function salvarImposto(dados) {
    if (dados.id) {
      await atualizarImposto(dados)
      setSucesso('Imposto atualizado com sucesso.')
    } else {
      await criarImposto(dados)
      setSucesso('Imposto criado com sucesso.')
    }
    setErro('')
    recarregar()
  }

  async function inativarImposto(imposto) {
    if (!window.confirm(`Inativar o imposto "${imposto.descricao}"?`)) return

    setErro('')
    setSucesso('')
    try {
      await excluirImposto(imposto.id)
      setSucesso('Imposto inativado com sucesso.')
      recarregar()
    } catch (error) {
      setErro(error.message || 'Não foi possível inativar o imposto.')
    }
  }

  return (
    <>
      <PaginaModulo
        titulo="Impostos"
        descricao="Configuração do IPTU municipal: exercício, alíquota do terreno e alíquota da construção."
        icone="impostos"
        acaoCabecalho={
          podeGerenciar ? (
            <button
              type="button"
              className="botao botao--primario"
              onClick={() => {
                setImpostoEmEdicao(null)
                setModalAberto(true)
              }}
            >
              <Icone nome="mais" tamanho={18} />
              Novo IPTU
            </button>
          ) : null
        }
        ferramentas={
          <>
            <label className="modulo__busca">
              <Icone nome="busca" tamanho={18} />
              <input
                type="search"
                value={busca}
                onChange={(evento) => setBusca(evento.target.value)}
                placeholder="Buscar por descrição ou exercício..."
                aria-label="Buscar impostos"
              />
            </label>
            <span className="modulo__contagem">
              <strong>{impostosFiltrados.length}</strong> imposto(s) ativo(s)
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
            {!podeGerenciar && (
              <div className="alerta alerta--info" role="status">
                Seu perfil tem acesso somente para consulta dos impostos.
              </div>
            )}
          </>
        }
        conteudo={
          <div className="modulo__tabela-wrapper">
            {carregando ? (
              <div className="modulo__vazio">
                <p>Carregando impostos...</p>
              </div>
            ) : impostosFiltrados.length === 0 ? (
              <div className="modulo__vazio">
                <span className="modulo__vazio-icone">
                  <Icone nome="impostos" tamanho={26} />
                </span>
                <p>Nenhum imposto ativo encontrado.</p>
              </div>
            ) : (
              <table className="modulo__tabela">
                <thead>
                  <tr>
                    <th scope="col">Descrição</th>
                    <th scope="col">Exercício</th>
                    <th scope="col">Alíq. terreno</th>
                    <th scope="col">Alíq. construção</th>
                    {podeGerenciar && (
                      <th scope="col" className="modulo__acoes-coluna">
                        Ações
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {impostosFiltrados.map((imposto) => (
                    <tr key={imposto.id}>
                      <td>
                        <div className="imposto-info">
                          <strong>{imposto.descricao}</strong>
                          <span>ID {imposto.id}</span>
                        </div>
                      </td>
                      <td>{imposto.anoExercicio}</td>
                      <td>
                        <span className="percentual">
                          {formatarPercentual(imposto.aliquotaTerreno)}
                        </span>
                      </td>
                      <td>
                        <span className="percentual">
                          {formatarPercentual(imposto.aliquotaConstrucao)}
                        </span>
                      </td>
                      {podeGerenciar && (
                        <td className="modulo__acoes-coluna">
                          <div className="acoes-tabela">
                            <button
                              type="button"
                              className="botao-icone"
                              title="Editar imposto"
                              aria-label={`Editar ${imposto.descricao}`}
                              onClick={() => {
                                setImpostoEmEdicao(imposto)
                                setModalAberto(true)
                              }}
                            >
                              <Icone nome="lapis" tamanho={16} />
                            </button>
                            <button
                              type="button"
                              className="botao-icone"
                              title="Inativar imposto"
                              aria-label={`Inativar ${imposto.descricao}`}
                              onClick={() => inativarImposto(imposto)}
                            >
                              <Icone nome="bloqueado" tamanho={16} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        }
        aviso="A listagem usa GET /impostos/findall. Ações de cadastro e inativação exigem perfil ADMIN ou FISCAL."
      />

      {modalAberto && podeGerenciar && (
        <ModalIptu
          imposto={impostoEmEdicao}
          aoFechar={() => {
            setModalAberto(false)
            setImpostoEmEdicao(null)
          }}
          aoSalvar={salvarImposto}
        />
      )}
    </>
  )
}
