/**
 * Banco de dados fictício usado quando a API do SGTM está indisponível
 * ou quando a sessão está em modo demonstração local.
 * Os dados persistem no localStorage apenas para facilitar os testes de tela.
 */
import { gerarCodigoBarras } from '../utils/codigo-barras.js'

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
    latitude: -11.13245,
    longitude: -42.11352,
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
    latitude: -11.13262,
    longitude: -42.11328,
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
    latitude: -11.1312,
    longitude: -42.11495,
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
    latitude: -11.1331,
    longitude: -42.1127,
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

const IMPOSTOS = [
  {
    id: 1,
    descricao: 'IPTU - Exercício 2026',
    anoExercicio: 2026,
    aliquotaTerreno: 0.8,
    aliquotaConstrucao: 1.2,
    ativo: true,
  },
  {
    id: 2,
    descricao: 'IPTU - Exercício 2025',
    anoExercicio: 2025,
    aliquotaTerreno: 0.7,
    aliquotaConstrucao: 1,
    ativo: false,
  },
]

const LANCAMENTOS = [
  {
    id: 1,
    ano: 2026,
    valorTotalCalculado: 5112,
    dataLancamento: '2026-01-10',
    ativo: true,
    imovelId: 1,
    imovelInscricao: '01.002.003.0001',
    contribuinteId: 1,
    impostoId: 1,
    impostoDescricao: 'IPTU - Exercício 2026',
    valorVenalCalculado: 426000,
    aliquotaAplicada: 1.2,
    quantidadeBoletos: 4,
  },
  {
    id: 2,
    ano: 2026,
    valorTotalCalculado: 1680,
    dataLancamento: '2026-02-12',
    ativo: true,
    imovelId: 3,
    imovelInscricao: '01.002.004.0003',
    contribuinteId: 2,
    impostoId: 1,
    impostoDescricao: 'IPTU - Exercício 2026',
    valorVenalCalculado: 220000,
    aliquotaAplicada: 1.2,
    quantidadeBoletos: 2,
  },
  {
    id: 3,
    ano: 2026,
    valorTotalCalculado: 2480,
    dataLancamento: '2026-03-05',
    ativo: true,
    imovelId: 4,
    imovelInscricao: '02.003.001.0004',
    contribuinteId: 3,
    impostoId: 1,
    impostoDescricao: 'IPTU - Exercício 2026',
    valorVenalCalculado: 280000,
    aliquotaAplicada: 1.2,
    quantidadeBoletos: 1,
  },
]

function criarBoletoInicial({
  id,
  lancamentoId,
  parcela,
  valorBoleto,
  dataVencimento,
  status,
  imovelId,
  impostoId,
  ano = 2026,
}) {
  return {
    id,
    numeroCodigoBarras: gerarCodigoBarras({
      lancamentoId,
      parcela,
      ano,
      imovelId,
      impostoId,
    }),
    valorBoleto,
    dataVencimento,
    numeroParcela: parcela,
    status,
    ativo: true,
    lancamentoId,
  }
}

const BOLETOS = [
  criarBoletoInicial({ id: 1, lancamentoId: 1, parcela: 1, valorBoleto: 1278, dataVencimento: '2026-06-10', status: 'PAGO', imovelId: 1, impostoId: 1 }),
  criarBoletoInicial({ id: 2, lancamentoId: 1, parcela: 2, valorBoleto: 1278, dataVencimento: '2026-07-10', status: 'VENCIDO', imovelId: 1, impostoId: 1 }),
  criarBoletoInicial({ id: 3, lancamentoId: 1, parcela: 3, valorBoleto: 1278, dataVencimento: '2026-12-10', status: 'VENCIDO', imovelId: 1, impostoId: 1 }),
  criarBoletoInicial({ id: 4, lancamentoId: 1, parcela: 4, valorBoleto: 1278, dataVencimento: '2027-01-10', status: 'PENDENTE', imovelId: 1, impostoId: 1 }),
  criarBoletoInicial({ id: 5, lancamentoId: 2, parcela: 1, valorBoleto: 840, dataVencimento: '2026-11-10', status: 'VENCIDO', imovelId: 3, impostoId: 1 }),
  criarBoletoInicial({ id: 6, lancamentoId: 2, parcela: 2, valorBoleto: 840, dataVencimento: '2027-02-10', status: 'PENDENTE', imovelId: 3, impostoId: 1 }),
  criarBoletoInicial({ id: 7, lancamentoId: 3, parcela: 1, valorBoleto: 2480, dataVencimento: '2027-03-10', status: 'PENDENTE', imovelId: 4, impostoId: 1 }),
]

const PAGAMENTOS = [
  {
    id: 1,
    dataPagamento: '2026-06-05',
    valorPago: 1278,
    status: 'APROVADO',
    ativo: true,
    boletoId: 1,
    usuarioId: 1,
    usuarioNome: 'Ana Beatriz Souza',
    meioPagamento: 'PIX',
    codigoAutenticacao: 'E1278PIX20260605',
    motivoEstorno: null,
    estornadoPor: null,
    estornadoEm: null,
  },
  {
    id: 2,
    dataPagamento: '2026-08-01',
    valorPago: 840,
    status: 'ESTORNADO',
    ativo: false,
    boletoId: 5,
    usuarioId: 2,
    usuarioNome: 'Carlos Mendes',
    meioPagamento: 'BOLETO',
    codigoAutenticacao: 'NSU-840-20260801',
    motivoEstorno: 'Pagamento registrado em duplicidade.',
    estornadoPor: 'Carlos Mendes',
    estornadoEm: '2026-08-03T10:15:00',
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
  return clonar({
    usuarios: USUARIOS,
    contribuintes: CONTRIBUINTES,
    imoveis: IMOVEIS,
    impostos: IMPOSTOS,
    lancamentos: LANCAMENTOS,
    boletos: BOLETOS,
    pagamentos: PAGAMENTOS,
  })
}

function lerBanco() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_ARMAZENAMENTO) || 'null')
    if (salvo && typeof salvo === 'object') {
      const iniciais = dadosIniciais()
      Object.keys(iniciais).forEach((colecao) => {
        if (!Array.isArray(salvo[colecao])) salvo[colecao] = iniciais[colecao]
      })
      const coordenadasIniciais = new Map(
        iniciais.imoveis.map((imovel) => [String(imovel.id), imovel]),
      )
      salvo.imoveis = salvo.imoveis.map((imovel) => {
        if (imovel.latitude === undefined && imovel.longitude === undefined) {
          const base = coordenadasIniciais.get(String(imovel.id))
          if (base) {
            return { ...imovel, latitude: base.latitude, longitude: base.longitude }
          }
        }
        return imovel
      })
      return salvo
    }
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
  impostos: criarRepositorio('impostos'),
  lancamentos: criarRepositorio('lancamentos'),
  boletos: criarRepositorio('boletos'),
  pagamentos: criarRepositorio('pagamentos'),
}
