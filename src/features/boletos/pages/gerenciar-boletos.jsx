import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'

const COLUNAS = [
  { chave: 'numero', rotulo: 'Nº do boleto', tipo: 'destaque' },
  { chave: 'contribuinte', rotulo: 'Contribuinte' },
  { chave: 'parcela', rotulo: 'Parcela' },
  { chave: 'vencimento', rotulo: 'Vencimento', tipo: 'data' },
  { chave: 'valor', rotulo: 'Valor', tipo: 'moeda' },
  { chave: 'status', rotulo: 'Status', tipo: 'status' },
]

const LINHAS = [
  { id: 'b-01', numero: '2026-000184', contribuinte: 'Maria das Graças Oliveira', parcela: '1/4', vencimento: '2026-01-15', valor: 842.5, status: 'Pago', exercicio: 2026 },
  { id: 'b-02', numero: '2026-000185', contribuinte: 'José Carlos de Souza', parcela: '1/3', vencimento: '2026-02-10', valor: 512.3, status: 'Pendente', exercicio: 2026 },
  { id: 'b-03', numero: '2025-000186', contribuinte: 'Padaria Pão de Ouro Ltda.', parcela: '4/4', vencimento: '2025-12-20', valor: 1280, status: 'Vencido', exercicio: 2025 },
  { id: 'b-04', numero: '2026-000187', contribuinte: 'Ana Paula Santana', parcela: '2/4', vencimento: '2026-03-05', valor: 368.9, status: 'Pendente', exercicio: 2026 },
  { id: 'b-05', numero: '2025-000188', contribuinte: 'Construtora Central Empreendimentos', parcela: '1/1', vencimento: '2025-11-30', valor: 4250, status: 'Pago', exercicio: 2025 },
]

const FILTROS = [
  { id: 'status', rotulo: 'Status', opcoes: ['Pendente', 'Pago', 'Vencido', 'Cancelado'] },
  { id: 'exercicio', rotulo: 'Exercício', opcoes: ['2026', '2025'] },
]

export function GerenciarBoletos() {
  return (
    <PaginaModulo
      titulo="Boletos"
      descricao="Emissão, acompanhamento e atualização dos boletos de arrecadação municipal."
      icone="boletos"
      rotuloNovo="Emitir boleto"
      colunas={COLUNAS}
      linhas={LINHAS}
      filtros={FILTROS}
      aviso="Dados de demonstração. Os serviços de valor atualizado e boletos pendentes já estão preparados: /boletos/{id}/valor-atualizado e /boletos/pendentes."
    />
  )
}
