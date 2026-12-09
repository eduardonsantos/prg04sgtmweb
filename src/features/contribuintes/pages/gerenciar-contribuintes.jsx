import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'

const COLUNAS = [
  { chave: 'nome', rotulo: 'Nome / Razão social', tipo: 'destaque' },
  { chave: 'documento', rotulo: 'CPF / CNPJ', tipo: 'documento' },
  { chave: 'tipo', rotulo: 'Tipo' },
  { chave: 'inscricao', rotulo: 'Inscrição municipal', tipo: 'documento' },
  { chave: 'imoveis', rotulo: 'Imóveis', tipo: 'numero' },
  { chave: 'situacao', rotulo: 'Situação', tipo: 'status' },
  { chave: 'cadastro', rotulo: 'Cadastro', tipo: 'data' },
]

const LINHAS = [
  { id: 'c-01', nome: 'Maria das Graças Oliveira', documento: '123.456.789-00', tipo: 'Pessoa física', inscricao: '0001.234.56', imoveis: 2, situacao: 'Ativo', cadastro: '2024-03-12' },
  { id: 'c-02', nome: 'José Carlos de Souza', documento: '987.654.321-00', tipo: 'Pessoa física', inscricao: '0002.345.67', imoveis: 1, situacao: 'Ativo', cadastro: '2024-08-05' },
  { id: 'c-03', nome: 'Padaria Pão de Ouro Ltda.', documento: '12.345.678/0001-90', tipo: 'Pessoa jurídica', inscricao: '0003.456.78', imoveis: 1, situacao: 'Ativo', cadastro: '2025-01-22' },
  { id: 'c-04', nome: 'Ana Paula Santana', documento: '456.789.123-00', tipo: 'Pessoa física', inscricao: '0004.567.89', imoveis: 3, situacao: 'Inativo', cadastro: '2023-11-30' },
  { id: 'c-05', nome: 'Construtora Central Empreendimentos', documento: '98.765.432/0001-10', tipo: 'Pessoa jurídica', inscricao: '0005.678.90', imoveis: 5, situacao: 'Ativo', cadastro: '2025-09-18' },
]

const FILTROS = [
  { id: 'tipo', rotulo: 'Tipo', opcoes: ['Pessoa física', 'Pessoa jurídica'] },
  { id: 'situacao', rotulo: 'Situação', opcoes: ['Ativo', 'Inativo'] },
]

export function GerenciarContribuintes() {
  return (
    <PaginaModulo
      titulo="Contribuintes"
      descricao="Cadastro de pessoas físicas e jurídicas vinculadas aos imóveis e tributos do município."
      icone="contribuintes"
      rotuloNovo="Novo contribuinte"
      colunas={COLUNAS}
      linhas={LINHAS}
      filtros={FILTROS}
      aviso="Dados de demonstração. A integração usará os endpoints de /contribuintes da API do SGTM."
    />
  )
}
