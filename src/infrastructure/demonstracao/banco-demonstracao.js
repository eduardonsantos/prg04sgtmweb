/**
 * Banco de dados fictício usado quando a API do SGTM está indisponível
 * ou quando a sessão está em modo demonstração local.
 * Os dados persistem no localStorage apenas para facilitar os testes de tela.
 */
const CHAVE_ARMAZENAMENTO = 'sgtm_demonstracao_dados'

const USUARIOS = [
  { id: 1, nome: 'Ana Beatriz Souza', login: 'ana.souza', nivelAcesso: 'ADMIN', ativo: true },
  { id: 2, nome: 'Carlos Mendes', login: 'carlos.mendes', nivelAcesso: 'FISCAL', ativo: true },
  { id: 3, nome: 'Joana Ribeiro', login: 'joana.ribeiro', nivelAcesso: 'ATENDENTE', ativo: true },
  { id: 4, nome: 'Marcos Vinícius Lima', login: 'marcos.lima', nivelAcesso: 'FISCAL', ativo: false },
]

const CONTRIBUINTES = [
  {
    id: 1,
    nome: 'Maria das Graças Oliveira',
    cpfCnpj: '12345678900',
    telefone: '75999887766',
    email: 'maria.oliveira@email.com',
    ativo: true,
    endereco: {
      logradouro: 'Rua da Matriz',
      numero: '45',
      complemento: '',
      bairro: 'Centro',
      cidade: 'Central',
      estado: 'BA',
      cep: '44940000',
    },
  },
  {
    id: 2,
    nome: 'José Carlos de Souza',
    cpfCnpj: '98765432100',
    telefone: '75988776655',
    email: 'jose.souza@email.com',
    ativo: true,
    endereco: {
      logradouro: 'Avenida São José',
      numero: '210',
      complemento: 'Casa 2',
      bairro: 'São José',
      cidade: 'Central',
      estado: 'BA',
      cep: '44945000',
    },
  },
  {
    id: 3,
    nome: 'Padaria Pão de Ouro Ltda.',
    cpfCnpj: '12345678000190',
    telefone: '7533214455',
    email: 'contato@paodeouro.com.br',
    ativo: true,
    endereco: {
      logradouro: 'Praça do Comércio',
      numero: '12',
      complemento: 'Loja 1',
      bairro: 'Centro',
      cidade: 'Central',
      estado: 'BA',
      cep: '44940000',
    },
  },
  {
    id: 4,
    nome: 'Ana Paula Santana',
    cpfCnpj: '45678912300',
    telefone: '75977665544',
    email: 'ana.santana@email.com',
    ativo: false,
    endereco: {
      logradouro: 'Rua Bela Vista',
      numero: '88',
      complemento: '',
      bairro: 'Bela Vista',
      cidade: 'Central',
      estado: 'BA',
      cep: '44942000',
    },
  },
]

const IMOVEIS = [
  {
    id: 1,
    inscricaoImobiliaria: '01.002.003.0001',
    areaTerreno: 180,
    areaConstruida: 120,
    valorVenal: 426000,
    ativo: true,
    contribuinteId: 1,
    contribuinteNome: 'Maria das Graças Oliveira',
    endereco: {
      logradouro: 'Rua da Matriz',
      numero: '45',
      complemento: '',
      bairro: 'Centro',
      cidade: 'Central',
      estado: 'BA',
      cep: '44940000',
    },
  },
  {
    id: 2,
    inscricaoImobiliaria: '01.002.004.0002',
    areaTerreno: 120,
    areaConstruida: 80,
    valorVenal: 124000,
    ativo: true,
    contribuinteId: 1,
    contribuinteNome: 'Maria das Graças Oliveira',
    endereco: {
      logradouro: 'Rua da Matriz',
      numero: '47',
      complemento: 'Fundos',
      bairro: 'Centro',
      cidade: 'Central',
      estado: 'BA',
      cep: '44940000',
    },
  },
  {
    id: 3,
    inscricaoImobiliaria: '01.002.004.0003',
    areaTerreno: 200,
    areaConstruida: 150,
    valorVenal: 220000,
    ativo: true,
    contribuinteId: 2,
    contribuinteNome: 'José Carlos de Souza',
    endereco: {
      logradouro: 'Avenida São José',
      numero: '210',
      complemento: 'Casa 2',
      bairro: 'São José',
      cidade: 'Central',
      estado: 'BA',
      cep: '44945000',
    },
  },
  {
    id: 4,
    inscricaoImobiliaria: '02.003.001.0004',
    areaTerreno: 240,
    areaConstruida: 200,
    valorVenal: 280000,
    ativo: true,
    contribuinteId: 3,
    contribuinteNome: 'Padaria Pão de Ouro Ltda.',
    endereco: {
      logradouro: 'Praça do Comércio',
      numero: '12',
      complemento: 'Loja 1',
      bairro: 'Centro',
      cidade: 'Central',
      estado: 'BA',
      cep: '44940000',
    },
  },
]

function clonar(valor) {
  if (typeof structuredClone === 'function') return structuredClone(valor)
  return JSON.parse(JSON.stringify(valor))
}

function semSegredos(registro) {
  if (!registro || typeof registro !== 'object') return registro
  const copia = { ...registro }
  delete copia.senha
  return copia
}

function dadosIniciais() {
  return clonar({ usuarios: USUARIOS, contribuintes: CONTRIBUINTES, imoveis: IMOVEIS })
}

function lerBanco() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_ARMAZENAMENTO) || 'null')
    if (salvo && typeof salvo === 'object') return salvo
  } catch {
    // Em caso de dado corrompido, recomeça com a massa inicial.
  }
  return dadosIniciais()
}

function salvarBanco(banco) {
  try {
    localStorage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify(banco))
  } catch {
    // Sem localStorage disponível, o fallback continua apenas em memória da sessão.
  }
}

function criarRepositorio(nomeColecao) {
  return {
    listar() {
      return (lerBanco()[nomeColecao] || []).map((item) => semSegredos(clonar(item)))
    },
    buscar(id) {
      const registro = (lerBanco()[nomeColecao] || []).find(
        (item) => String(item.id) === String(id),
      )
      return registro ? semSegredos(clonar(registro)) : null
    },
    criar(dados) {
      const banco = lerBanco()
      const colecao = banco[nomeColecao] || []
      const proximoId =
        colecao.reduce((maior, item) => Math.max(maior, Number(item.id) || 0), 0) + 1
      const novo = semSegredos({
        ...clonar(dados),
        id: proximoId,
        ativo: dados.ativo ?? true,
      })
      banco[nomeColecao] = [novo, ...colecao]
      salvarBanco(banco)
      return clonar(novo)
    },
    atualizar(dados) {
      const banco = lerBanco()
      const colecao = banco[nomeColecao] || []
      const indice = colecao.findIndex((item) => String(item.id) === String(dados.id))
      if (indice < 0) throw new Error('Registro não encontrado.')

      colecao[indice] = semSegredos({ ...colecao[indice], ...clonar(dados) })
      banco[nomeColecao] = colecao
      salvarBanco(banco)
      return clonar(colecao[indice])
    },
    excluir(id) {
      const banco = lerBanco()
      banco[nomeColecao] = (banco[nomeColecao] || []).map((item) =>
        String(item.id) === String(id) ? { ...item, ativo: false } : item,
      )
      salvarBanco(banco)
      return { mensagem: 'Registro inativado com sucesso.' }
    },
  }
}

export const bancoDemonstracao = {
  usuarios: criarRepositorio('usuarios'),
  contribuintes: criarRepositorio('contribuintes'),
  imoveis: criarRepositorio('imoveis'),
}
