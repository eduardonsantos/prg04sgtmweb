import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'

const COLUNAS = [
  { chave: 'codigo', rotulo: 'Código', tipo: 'destaque' },
  { chave: 'descricao', rotulo: 'Descrição' },
  { chave: 'tipo', rotulo: 'Tipo' },
  { chave: 'aliquota', rotulo: 'Alíquota / Base' },
  { chave: 'vigencia', rotulo: 'Vigência', tipo: 'data' },
  { chave: 'situacao', rotulo: 'Situação', tipo: 'status' },
]

const LINHAS = [
  { id: 't-01', codigo: 'IPTU-2026', descricao: 'Imposto Predial e Territorial Urbano', tipo: 'IPTU', aliquota: '1,2%', vigencia: '2026-01-01', situacao: 'Ativo' },
  { id: 't-02', codigo: 'ITBI-2026', descricao: 'Imposto sobre Transmissão de Bens Imóveis', tipo: 'ITBI', aliquota: '2,0%', vigencia: '2026-01-01', situacao: 'Ativo' },
  { id: 't-03', codigo: 'ISSQN-2026', descricao: 'Imposto sobre Serviços de Qualquer Natureza', tipo: 'ISSQN', aliquota: '5,0%', vigencia: '2026-01-01', situacao: 'Ativo' },
  { id: 't-04', codigo: 'TX-LIMPEZA', descricao: 'Taxa de Limpeza Pública', tipo: 'Taxa', aliquota: 'Valor fixo', vigencia: '2026-01-01', situacao: 'Ativo' },
  { id: 't-05', codigo: 'TX-ILUMINACAO', descricao: 'Contribuição de Iluminação Pública', tipo: 'Taxa', aliquota: 'Valor fixo', vigencia: '2025-01-01', situacao: 'Inativo' },
]

const FILTROS = [
  { id: 'tipo', rotulo: 'Tipo', opcoes: ['IPTU', 'ITBI', 'ISSQN', 'Taxa'] },
  { id: 'situacao', rotulo: 'Situação', opcoes: ['Ativo', 'Inativo'] },
]

export function GerenciarImpostos() {
  return (
    <PaginaModulo
      titulo="Impostos"
      descricao="Tributos municipais, alíquotas e bases de cálculo vigentes no exercício."
      icone="impostos"
      rotuloNovo="Novo imposto"
      colunas={COLUNAS}
      linhas={LINHAS}
      filtros={FILTROS}
      aviso="Dados de demonstração. Criação e edição de impostos são permitidas aos perfis ADMIN e FISCAL."
    />
  )
}
