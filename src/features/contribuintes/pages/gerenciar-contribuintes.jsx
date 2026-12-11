import { useEffect, useMemo, useState } from 'react'
import { useAutenticacao } from '../../../infrastructure/auth/use-autenticacao.js'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'
import { Selo } from '../../../infrastructure/components/selo.jsx'
import {
  formatarCpfCnpj,
  formatarTelefone,
  somenteDigitos,
} from '../../../infrastructure/utils/formatadores.js'
import { normalizarTexto } from '../../../infrastructure/utils/texto.js'
import { ModalContribuinte } from '../components/modal-contribuinte.jsx'
import { ModalImoveisContribuinte } from '../components/modal-imoveis-contribuinte.jsx'
import {
  atualizarContribuinte,
  criarContribuinte,
  excluirContribuinte,
  listarContribuintes,
} from '../services/contribuinte-service.js'
import '../styles/contribuintes.css'

export function GerenciarContribuintes() {
  const { sessao } = useAutenticacao()
  const [contribuintes, setContribuintes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [busca, setBusca] = useState('')
  const [modalAberto, setModalAberto] = useState(false)
  const [contribuinteEmEdicao, setContribuinteEmEdicao] = useState(null)
  const [contribuinteImoveis, setContribuinteImoveis] = useState(null)
  const [versao, setVersao] = useState(0)

  const podeInativar = sessao?.nivelAcesso !== 'ATENDENTE'

  useEffect(() => {
    let ativo = true

    listarContribuintes()
      .then((dados) => {
        if (!ativo) return
        setContribuintes(Array.isArray(dados) ? dados : [])
        setErro('')
      })
      .catch((error) => {
        if (ativo) setErro(error.message || 'Não foi possível carregar os contribuintes.')
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [versao])

  const contribuintesFiltrados = useMemo(() => {
    const termo = normalizarTexto(busca.trim())
    const digitos = somenteDigitos(busca)

    return [...contribuintes]
      .filter((contribuinte) => {
        const combinaNome = normalizarTexto(contribuinte.nome).includes(termo)
        const combinaDocumento =
          digitos.length > 0 && somenteDigitos(contribuinte.cpfCnpj).includes(digitos)
        return combinaNome || combinaDocumento
      })
      .sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR'))
  }, [busca, contribuintes])

  function recarregar() {
    setCarregando(true)
    setVersao((atual) => atual + 1)
  }

  async function salvarContribuinte(dados) {
    if (dados.id) {
      await atualizarContribuinte(dados)
      setSucesso('Contribuinte atualizado com sucesso.')
    } else {
      await criarContribuinte(dados)
      setSucesso('Contribuinte criado com sucesso.')
    }
    setErro('')
    recarregar()
  }

  async function inativarContribuinte(contribuinte) {
    if (!window.confirm(`Inativar o contribuinte "${contribuinte.nome}"?`)) return

    setErro('')
    setSucesso('')
    try {
      await excluirContribuinte(contribuinte.id)
      setSucesso('Contribuinte inativado com sucesso.')
      recarregar()
    } catch (error) {
      setErro(error.message || 'Não foi possível inativar o contribuinte.')
    }
  }

  return (
    <>
      <PaginaModulo
        titulo="Contribuintes"
        descricao="Pessoas físicas e jurídicas vinculadas aos imóveis e tributos do município."
        icone="contribuintes"
        acaoCabecalho={
          <button
            type="button"
            className="botao botao--primario"
            onClick={() => {
              setContribuinteEmEdicao(null)
              setModalAberto(true)
            }}
          >
            <Icone nome="mais" tamanho={18} />
            Novo contribuinte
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
                placeholder="Buscar por nome ou CPF/CNPJ..."
                aria-label="Buscar contribuintes"
              />
            </label>
            <span className="modulo__contagem">
              <strong>{contribuintesFiltrados.length}</strong> contribuinte(s)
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
                <p>Carregando contribuintes...</p>
              </div>
            ) : contribuintesFiltrados.length === 0 ? (
              <div className="modulo__vazio">
                <span className="modulo__vazio-icone">
                  <Icone nome="contribuintes" tamanho={26} />
                </span>
                <p>Nenhum contribuinte encontrado.</p>
              </div>
            ) : (
              <table className="modulo__tabela">
                <thead>
                  <tr>
                    <th scope="col">Contribuinte</th>
                    <th scope="col">CPF / CNPJ</th>
                    <th scope="col">Telefone</th>
                    <th scope="col">Endereço</th>
                    <th scope="col">Situação</th>
                    <th scope="col" className="modulo__acoes-coluna">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {contribuintesFiltrados.map((contribuinte) => (
                    <tr key={contribuinte.id}>
                      <td>
                        <div className="contribuinte-info">
                          <strong>{contribuinte.nome}</strong>
                          <span>{contribuinte.email}</span>
                        </div>
                      </td>
                      <td>
                        <span className="documento-identificacao">
                          {formatarCpfCnpj(contribuinte.cpfCnpj)}
                        </span>
                      </td>
                      <td>{formatarTelefone(contribuinte.telefone)}</td>
                      <td>
                        <span
                          className="endereco-resumido"
                          title={`${contribuinte.endereco?.logradouro}, ${contribuinte.endereco?.numero} · ${contribuinte.endereco?.bairro}`}
                        >
                          {contribuinte.endereco?.logradouro}, {contribuinte.endereco?.numero}
                          {contribuinte.endereco?.bairro
                            ? ` · ${contribuinte.endereco.bairro}`
                            : ''}
                        </span>
                      </td>
                      <td>
                        <Selo tom={contribuinte.ativo === false ? 'vencido' : 'pago'}>
                          {contribuinte.ativo === false ? 'Inativo' : 'Ativo'}
                        </Selo>
                      </td>
                      <td className="modulo__acoes-coluna">
                        <div className="acoes-tabela">
                          <button
                            type="button"
                            className="botao-icone"
                            title="Ver imóveis"
                            aria-label={`Ver imóveis de ${contribuinte.nome}`}
                            onClick={() => setContribuinteImoveis(contribuinte)}
                          >
                            <Icone nome="imoveis" tamanho={16} />
                          </button>
                          <button
                            type="button"
                            className="botao-icone"
                            title="Editar contribuinte"
                            aria-label={`Editar ${contribuinte.nome}`}
                            onClick={() => {
                              setContribuinteEmEdicao(contribuinte)
                              setModalAberto(true)
                            }}
                          >
                            <Icone nome="lapis" tamanho={16} />
                          </button>
                          {podeInativar && contribuinte.ativo !== false && (
                            <button
                              type="button"
                              className="botao-icone"
                              title="Inativar contribuinte"
                              aria-label={`Inativar ${contribuinte.nome}`}
                              onClick={() => inativarContribuinte(contribuinte)}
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
        aviso="A listagem usa GET /contribuintes/findall. O perfil ATENDENTE pode cadastrar e editar, mas não inativar contribuintes."
      />

      {modalAberto && (
        <ModalContribuinte
          contribuinte={contribuinteEmEdicao}
          aoFechar={() => {
            setModalAberto(false)
            setContribuinteEmEdicao(null)
          }}
          aoSalvar={salvarContribuinte}
        />
      )}

      {contribuinteImoveis && (
        <ModalImoveisContribuinte
          contribuinte={contribuinteImoveis}
          aoFechar={() => setContribuinteImoveis(null)}
        />
      )}
    </>
  )
}
