/**
 * Catálogo local de serviços e unidades de atendimento.
 * O SGTM ainda não expõe um endpoint próprio para o mapa de serviços;
 * quando expuser, substitua a implementação por chamadas ao clienteHttp.
 */
export const SERVICOS_MUNICIPAIS = [
  { id: 's-01', servico: '2ª via do IPTU', categoria: 'Tributos', canal: 'Portal / Presencial', prazo: 'Imediato', situacao: 'Disponível' },
  { id: 's-02', servico: 'Certidão negativa de débitos', categoria: 'Tributos', canal: 'Portal', prazo: 'Até 2 dias úteis', situacao: 'Disponível' },
  { id: 's-03', servico: 'Solicitação de isenção de IPTU', categoria: 'Tributos', canal: 'Presencial', prazo: 'Até 15 dias', situacao: 'Em análise' },
  { id: 's-04', servico: 'Atualização cadastral', categoria: 'Cadastro', canal: 'Presencial', prazo: 'Imediato', situacao: 'Disponível' },
  { id: 's-05', servico: 'Parcelamento de débitos', categoria: 'Tributos', canal: 'Presencial', prazo: 'Até 5 dias úteis', situacao: 'Disponível' },
  { id: 's-06', servico: 'Reclamação e recursos', categoria: 'Atendimento', canal: 'Portal / Presencial', prazo: 'Até 30 dias', situacao: 'Em análise' },
]

export const UNIDADES_ATENDIMENTO = [
  {
    nome: 'Paço Municipal',
    endereco: 'Praça da Matriz, 1 · Centro',
    horario: 'Seg. a sex., 8h às 17h',
    posicao: ['32%', '44%'],
  },
  {
    nome: 'Posto de Atendimento Tributário',
    endereco: 'Rua Nova, 120 · Centro',
    horario: 'Seg. a sex., 8h às 14h',
    posicao: ['64%', '60%'],
  },
]

export function listarServicos() {
  return SERVICOS_MUNICIPAIS
}

export function listarUnidadesAtendimento() {
  return UNIDADES_ATENDIMENTO
}
