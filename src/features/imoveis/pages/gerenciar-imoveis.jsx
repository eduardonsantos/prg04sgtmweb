import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'

const COLUNAS = [
  { chave: 'inscricao', rotulo: 'Inscrição imobiliária', tipo: 'documento' },
  { chave: 'proprietario', rotulo: 'Proprietário', tipo: 'destaque' },
  { chave: 'bairro', rotulo: 'Bairro' },
  { chave: 'tipo', rotulo: 'Tipo' },
  { chave: 'area', rotulo: 'Área (m²)', tipo: 'numero' },
  { chave: 'valorVenal', rotulo: 'Valor venal', tipo: 'moeda' },
  { chave: 'situacao', rotulo: 'Situação', tipo: 'status' },
]

const LINHAS = [
  { id: 'i-01', inscricao: '01.002.003.0001', proprietario: 'Maria das Graças Oliveira', bairro: 'Centro', tipo: 'Residencial', area: 180, valorVenal: 245000, situacao: 'Ativo' },
  { id: 'i-02', inscricao: '01.002.004.0002', proprietario: 'José Carlos de Souza', bairro: 'São José', tipo: 'Residencial', area: 120, valorVenal: 168000, situacao: 'Ativo' },
  { id: 'i-03', inscricao: '02.003.001.0003', proprietario: 'Padaria Pão de Ouro Ltda.', bairro: 'Centro', tipo: 'Comercial', area: 240, valorVenal: 512000, situacao: 'Ativo' },
  { id: 'i-04', inscricao: '03.001.006.0004', proprietario: 'Ana Paula Santana', bairro: 'Bela Vista', tipo: 'Terreno', area: 360, valorVenal: 98000, situacao: 'Inativo' },
  { id: 'i-05', inscricao: '04.002.002.0005', proprietario: 'Construtora Central Empreendimentos', bairro: 'Jardim das Acácias', tipo: 'Residencial', area: 1250, valorVenal: 1840000, situacao: 'Ativo' },
]

const FILTROS = [
  { id: 'tipo', rotulo: 'Tipo', opcoes: ['Residencial', 'Comercial', 'Terreno'] },
  { id: 'situacao', rotulo: 'Situação', opcoes: ['Ativo', 'Inativo'] },
]

export function GerenciarImoveis() {
  return (
    <PaginaModulo
      titulo="Imóveis"
      descricao="Cadastro imobiliário do município, com inscrição, área, valor venal e vínculo ao contribuinte."
      icone="imoveis"
      rotuloNovo="Novo imóvel"
      colunas={COLUNAS}
      linhas={LINHAS}
      filtros={FILTROS}
      aviso="Dados de demonstração. A integração usará os endpoints de /imoveis, incluindo a consulta por contribuinte."
    />
  )
}
