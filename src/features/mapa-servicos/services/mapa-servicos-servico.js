/**
 * Catálogo dos pontos de atendimento públicos de Central-BA.
 * Os endereços são usados como consulta no embed oficial do Google Maps.
 */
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
    endereco: 'Av. Antônio Carlos Magalhães, 1180, Central - BA',
    horario: 'Seg–Sex 08h–12h e 13h–17h',
    consultaMapa: 'Av. Antônio Carlos Magalhães, 1180, Central - BA, 44940-000',
  },
  {
    id: 'camara-municipal',
    nome: 'Câmara Municipal de Central',
    categoria: 'administracao',
    endereco: 'Praça Lelinda Dias de Souza, s/n, Centro, Central - BA',
    horario: 'Seg–Sex 07h–13h',
    consultaMapa: 'Praça Lelinda Dias de Souza, s/n, Centro, Central - BA, 44940-000',
  },
  {
    id: 'hospital-municipal',
    nome: 'Hospital Municipal de Central',
    categoria: 'saude',
    endereco: 'Travessa da Avenida ACM, 22, Centro, Central - BA',
    horario: '24h',
    consultaMapa: 'Hospital Municipal, R. Projetada, 66, Central - BA, 44940-000',
  },
  {
    id: 'centro-saude',
    nome: 'Centro de Saúde de Central',
    categoria: 'saude',
    endereco: 'Rua Sr. Lopes, 87-149, Central - BA',
    horario: 'Seg–Sáb 08h–18h',
    consultaMapa: 'Rua Sr. Lopes, 87-149, Central - BA, 44940-000',
  },
  {
    id: 'usf-zona-oeste',
    nome: 'USF Zona Oeste',
    categoria: 'saude',
    endereco: 'Rua Djalma Bessa, Central - BA',
    horario: 'Seg–Sex 08h–17h',
    consultaMapa: 'Rua Djalma Bessa, Central - BA, 44940-000',
  },
  {
    id: 'psf-central',
    nome: 'PSF Central',
    categoria: 'saude',
    endereco: 'Travessa Nobelino Dourado, 138-158, Central - BA',
    horario: 'Seg–Sex 08h–17h',
    consultaMapa: 'Travessa Nobelino Dourado, 138-158, Central - BA, 44940-000',
  },
  {
    id: 'colegio-jose-machado',
    nome: 'Colégio Estadual de Tempo Integral José de Souza Machado',
    categoria: 'educacao',
    endereco: 'Av. Antônio Carlos Magalhães, Centro, Central - BA',
    horario: 'Seg–Sex 07h–21h30',
    consultaMapa: 'Av. Antônio Carlos Magalhães, Centro, Central - BA, 44940-000',
  },
  {
    id: 'praca-castro-dourado',
    nome: 'Praça José de Castro Dourado',
    categoria: 'lazer',
    endereco: 'Centro, Central - BA',
    horario: 'Acesso livre',
    consultaMapa: 'Praça José de Castro Dourado, Centro, Central - BA, 44940-000',
  },
  {
    id: 'museu-arqueologico',
    nome: 'Museu Arqueológico de Central',
    categoria: 'lazer',
    endereco: 'Praça do Mercado, Central - BA',
    horario: 'Horário de visitação: consultar',
    consultaMapa: 'Museu Arqueológico de Central, Praça do Mercado, Central - BA, 44940-000',
  },
]

export function listarPontosServicos() {
  return PONTOS_SERVICOS
}

export function obterCategoria(id) {
  return CATEGORIAS_SERVICOS.find((categoria) => categoria.id === id)
}
