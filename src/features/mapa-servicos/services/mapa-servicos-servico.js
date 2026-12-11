/**
 * Catálogo dos pontos de atendimento públicos de Central-BA.
 * As coordenadas são aproximadas em torno do centro da cidade e servem
 * para a visualização urbana do mapa de serviços.
 */
export const CENTRO_MAPA = [-11.1358, -42.1128]
export const ZOOM_MAPA = 15

export const CATEGORIAS_SERVICOS = [
  { id: 'todos', rotulo: 'Todos', cor: '#0B4F9F', icone: 'mapa' },
  { id: 'administracao', rotulo: 'Administração', cor: '#0B4F9F', icone: 'cidade' },
  { id: 'saude', rotulo: 'Saúde', cor: '#15803D', icone: 'saude' },
  { id: 'educacao', rotulo: 'Educação', cor: '#D97706', icone: 'educacao' },
  { id: 'lazer', rotulo: 'Lazer', cor: '#0E7490', icone: 'lazer' },
]

export const PONTOS_SERVICOS = [
  {
    id: 'prefeitura',
    nome: 'Prefeitura Municipal de Central',
    categoria: 'administracao',
    endereco: 'Praça José de Castro Dourado, Centro',
    horario: 'Seg. a sex., 8h às 17h',
    descricao: 'Sede do executivo municipal de Central-BA.',
    posicao: [-11.1358, -42.1128],
  },
  {
    id: 'secretaria-financas',
    nome: 'Secretaria Municipal de Finanças / Tributos',
    categoria: 'administracao',
    endereco: 'Praça José de Castro Dourado, anexo, Centro',
    horario: 'Seg. a sex., 8h às 14h',
    descricao: 'Atendimento tributário, IPTU, certidões e parcelamentos.',
    posicao: [-11.1361, -42.1121],
  },
  {
    id: 'ubs-central',
    nome: 'UBS Central',
    categoria: 'saude',
    endereco: 'Rua da Matriz, Centro',
    horario: 'Seg. a sex., 7h às 17h',
    descricao: 'Unidade Básica de Saúde do centro.',
    posicao: [-11.1348, -42.1138],
  },
  {
    id: 'ubs-sao-jose',
    nome: 'UBS São José',
    categoria: 'saude',
    endereco: 'Avenida São José, São José',
    horario: 'Seg. a sex., 7h às 17h',
    descricao: 'Unidade Básica de Saúde do bairro São José.',
    posicao: [-11.1392, -42.1096],
  },
  {
    id: 'escola-centro',
    nome: 'Escola Municipal do Centro',
    categoria: 'educacao',
    endereco: 'Rua Nova, Centro',
    horario: 'Seg. a sex., 7h às 17h',
    descricao: 'Unidade de ensino fundamental da rede municipal.',
    posicao: [-11.1342, -42.1114],
  },
  {
    id: 'escola-sao-jose',
    nome: 'Escola Municipal de São José',
    categoria: 'educacao',
    endereco: 'Travessa São José, São José',
    horario: 'Seg. a sex., 7h às 17h',
    descricao: 'Unidade de ensino fundamental da rede municipal.',
    posicao: [-11.1398, -42.1132],
  },
  {
    id: 'praca-castro-dourado',
    nome: 'Praça José de Castro Dourado',
    categoria: 'lazer',
    endereco: 'Centro',
    horario: 'Acesso livre, todos os dias',
    descricao: 'Praça central, ao lado da sede da Prefeitura.',
    posicao: [-11.1353, -42.1134],
  },
  {
    id: 'praca-matriz',
    nome: 'Praça da Matriz',
    categoria: 'lazer',
    endereco: 'Centro',
    horario: 'Acesso livre, todos os dias',
    descricao: 'Espaço público de convivência e eventos.',
    posicao: [-11.1367, -42.1112],
  },
  {
    id: 'praca-bandeira',
    nome: 'Praça da Bandeira',
    categoria: 'lazer',
    endereco: 'Centro',
    horario: 'Acesso livre, todos os dias',
    descricao: 'Praça arborizada com espaço para feiras e encontros.',
    posicao: [-11.1345, -42.1145],
  },
]

export function listarPontosServicos() {
  return PONTOS_SERVICOS
}

export function obterCategoria(id) {
  return CATEGORIAS_SERVICOS.find((categoria) => categoria.id === id)
}
