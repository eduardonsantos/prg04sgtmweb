import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'

const COLUNAS = [
  { chave: 'numero', rotulo: 'Nº do lançamento', tipo: 'destaque' },
  { chave: 'contribuinte', rotulo: 'Contribuinte' },
  { chave: 'inscricao', rotulo: 'Inscrição do imóvel', tipo: 'documento' },
  { chave: 'imposto', rotulo: 'Imposto' },
  { chave: 'exercicio', rotulo: 'Exercício', tipo: 'numero' },
  { chave: 'valor', rotulo: 'Valor', tipo: 'moeda' },
  { chave: 'status', rotulo: 'Status', tipo: 'status' },
]

const LINHAS = [
  { id: 'l-01', numero: 'LAN-2026-0001', contribuinte: 'Maria das Graças Oliveira', inscricao: '01.002.003.0001', imposto: 'IPTU-2026', exercicio: 2026, valor: 842.5, status: 'Pago' },
  { id: 'l-02', numero: 'LAN-2026-0002', contribuinte: 'José Carlos de Souza', inscricao: '01.002.004.0002', imposto: 'IPTU-2026', exercicio: 2026, valor: 512.3, status: 'Pendente' },
  { id: 'l-03', numero: 'LAN-2026-0003', contribuinte: 'Padaria Pão de Ouro Ltda.', inscricao: '02.003.001.0003', imposto: 'ISSQN-2026', exercicio: 2026, valor: 1280, status: 'Vencido' },
  { id: 'l-04', numero: 'LAN-2026-0004', contribuinte: 'Ana Paula Santana', inscricao: '03.001.006.0004', imposto: 'IPTU-2026', exercicio: 2026, valor: 368.9, status: 'Pendente' },
  { id: 'l-05', numero: 'LAN-2025-0087', contribuinte: 'Construtora Central Empreendimentos', inscricao: '04.002.002.0005', imposto: 'IPTU-2025', exercicio: 2025, valor: 4250, status: 'Pago' },
  { id: 'l-06', numero: 'LAN-2026-0005', contribuinte: 'Igreja Matriz de Central', inscricao: '05.001.001.0006', imposto: 'IPTU-2026', exercicio: 2026, valor: 0, status: 'Isento' },
]

const FILTROS = [
  { id: 'exercicio', rotulo: 'Exercício', opcoes: ['2026', '2025'] },
  { id: 'status', rotulo: 'Status', opcoes: ['Pendente', 'Pago', 'Vencido', 'Isento'] },
]

export function GerenciarLancamentos() {
  return (
    <PaginaModulo
      titulo="Lançamentos"
      descricao="Lançamentos tributários por contribuinte, imóvel e exercício, com valores e parcelas."
      icone="lancamentos"
      rotuloNovo="Novo lançamento"
      colunas={COLUNAS}
      linhas={LINHAS}
      filtros={FILTROS}
      aviso="Dados de demonstração. A integração usará /lancamentos, incluindo consulta por imóvel."
    />
  )
}
