import { useEffect, useMemo, useState } from 'react'
import { descreverTotalRegistros } from '../../../infrastructure/api/resposta-api.js'
import { useAutenticacao } from '../../../infrastructure/auth/use-autenticacao.js'
import { Icone } from '../../../infrastructure/components/icone.jsx'
import { LimiteDeErro } from '../../../infrastructure/components/error-boundary.jsx'
import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'
import { Selo } from '../../../infrastructure/components/selo.jsx'
import { TabelaFiscal } from '../../../infrastructure/components/tabela-fiscal.jsx'
import {
  formatarCpfCnpj,
  formatarTelefone,
  somenteDigitos,
} from '../../../infrastructure/utils/formatadores.js'
import { useConfirmacao } from '../../../infrastructure/hooks/use-confirmacao.jsx'
import { normalizarTexto } from '../../../infrastructure/utils/texto.js'
import { ModalContribuinte } from '../components/modal-contribuinte.jsx'
import { ModalExtratoContribuinte } from '../components/modal-extrato-contribuinte.jsx'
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
  const { confirmar, elementoConfirmacao } = useConfirmacao()
  const [contribuintes, setContribuintes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [busca, setBusca] = useState('')
  const [situacaoFiltro, setSituacaoFiltro] = useState('TODOS')
  const [modalAberto, setModalAberto] = useState(false)
  const [contribuinteEmEdicao, setContribuinteEmEdicao] = useState(null)
  const [contribuinteImoveis, setContribuinteImoveis] = useState(null)
  const [contribuinteExtrato, setContribuinteExtrato] = useState(null)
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
        const combinaSituacao =
          situacaoFiltro === 'TODOS' ||
          (situacaoFiltro === 'ATIVO'
            ? contribuinte.ativo !== false
            : contribuinte.ativo === false)
        return (combinaNome || combinaDocumento) && combinaSituacao
      })
      .sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR'))
  }, [busca, contribuintes, situacaoFiltro])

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
    const confirmado = await confirmar({
      titulo: 'Inativar contribuinte',
      mensagem: `Inativar o contribuinte "${contribuinte.nome}"?`,
      detalhe: 'Ele deixará de aparecer nas listagens de contribuintes ativos.',
    })
    if (!confirmado) return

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
        trilha={['Início', 'Cadastros', 'Contribuintes']}
        resumo={`Registros: ${contribuintesFiltrados.length} | Ativos: ${contribuintesFiltrados.filter((contribuinte) => contribuinte.ativo !== false).length}`}
        avisoRegistros={descreverTotalRegistros(contribuintes)}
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
            <label className="modulo__filtro">
              <span className="sr-only">Situação</span>
              <select
                className="campo"
                value={situacaoFiltro}
                onChange={(evento) => setSituacaoFiltro(evento.target.value)}
              >
                <option value="TODOS">Situação: todas</option>
                <option value="ATIVO">Ativo</option>
                <option value="INATIVO">Inativo</option>
              </select>
            </label>
            {(busca || situacaoFiltro !== 'TODOS') && (
              <button
                type="button"
                className="botao botao--secundario"
                onClick={() => {
                  setBusca('')
                  setSituacaoFiltro('TODOS')
                }}
              >
                <Icone nome="fechar" tamanho={15} />
                Limpar
              </button>
            )}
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
          <TabelaFiscal
            colunas={[
              {
                chave: 'nome',
                rotulo: 'Contribuinte',
                renderizar: (contribuinte) => (
                  <div className="contribuinte-info">
                    <strong>{contribuinte.nome}</strong>
                    <span>{contribuinte.email}</span>
                  </div>
                ),
              },
              {
                chave: 'cpfCnpj',
                rotulo: 'CPF / CNPJ',
                renderizar: (contribuinte) => (
                  <span className="documento-identificacao">
                    {formatarCpfCnpj(contribuinte.cpfCnpj)}
                  </span>
                ),
              },
              {
                chave: 'telefone',
                rotulo: 'Telefone',
                renderizar: (contribuinte) => formatarTelefone(contribuinte.telefone),
              },
              {
                chave: 'endereco',
                rotulo: 'Endereço',
                renderizar: (contribuinte) => (
                  <span
                    className="endereco-resumido"
                    title={`${contribuinte.endereco?.logradouro}, ${contribuinte.endereco?.numero} · ${contribuinte.endereco?.bairro}`}
                  >
                    {contribuinte.endereco?.logradouro}, {contribuinte.endereco?.numero}
                    {contribuinte.endereco?.bairro
                      ? ` · ${contribuinte.endereco.bairro}`
                      : ''}
                  </span>
                ),
              },
              {
                chave: 'ativo',
                rotulo: 'Situação',
                renderizar: (contribuinte) => (
                  <Selo tom={contribuinte.ativo === false ? 'vencido' : 'pago'}>
                    {contribuinte.ativo === false ? 'Inativo' : 'Ativo'}
                  </Selo>
                ),
              },
            ]}
            linhas={contribuintesFiltrados}
            carregando={carregando}
            mensagemVazia="Nenhum contribuinte encontrado."
            iconeVazio="contribuintes"
            tituloCard={(contribuinte) =>
              `#${contribuinte.id} · ${formatarCpfCnpj(contribuinte.cpfCnpj)}`
            }
            classeAcoes="acoes-tabela--contribuintes"
            acoes={(contribuinte) => [
              {
                rotulo: 'Extrato',
                icone: 'documento',
                onClick: () => setContribuinteExtrato(contribuinte),
              },
              {
                rotulo: 'Imóveis',
                icone: 'imoveis',
                onClick: () => setContribuinteImoveis(contribuinte),
              },
              {
                rotulo: 'Editar',
                icone: 'lapis',
                onClick: () => {
                  setContribuinteEmEdicao(contribuinte)
                  setModalAberto(true)
                },
              },
              {
                rotulo: 'Inativar',
                icone: 'bloqueado',
                variante: 'perigo',
                ocultar: !podeInativar || contribuinte.ativo === false,
                onClick: () => inativarContribuinte(contribuinte),
              },
            ]}
          />
        }
        aviso="O perfil ATENDENTE pode cadastrar e editar, mas não inativar contribuintes."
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

      {contribuinteExtrato && (
        <LimiteDeErro titulo="Extrato indisponível">
          <ModalExtratoContribuinte
            contribuinte={contribuinteExtrato}
            aoFechar={() => setContribuinteExtrato(null)}
          />
        </LimiteDeErro>
      )}

      {elementoConfirmacao}
    </>
  )
}
