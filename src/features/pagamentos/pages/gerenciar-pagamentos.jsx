import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'

const COLUNAS = [
  { chave: 'recibo', rotulo: 'Recibo', tipo: 'destaque' },
  { chave: 'contribuinte', rotulo: 'Contribuinte' },
  { chave: 'boleto', rotulo: 'Boleto', tipo: 'documento' },
  { chave: 'data', rotulo: 'Data', tipo: 'data' },
  { chave: 'valor', rotulo: 'Valor pago', tipo: 'moeda' },
  { chave: 'forma', rotulo: 'Forma' },
  { chave: 'status', rotulo: 'Status', tipo: 'status' },
]

const LINHAS = [
  { id: 'p-01', recibo: 'REC-2026-00031', contribuinte: 'Maria das Graças Oliveira', boleto: '2026-000184', data: '2026-01-14', valor: 842.5, forma: 'PIX', status: 'Confirmado' },
  { id: 'p-02', recibo: 'REC-2026-00032', contribuinte: 'Construtora Central Empreendimentos', boleto: '2025-000188', data: '2026-01-20', valor: 4250, forma: 'Boleto', status: 'Confirmado' },
  { id: 'p-03', recibo: 'REC-2026-00033', contribuinte: 'José Carlos de Souza', boleto: '2025-000142', data: '2026-02-02', valor: 390.2, forma: 'Cartão', status: 'Estornado' },
  { id: 'p-04', recibo: 'REC-2026-00034', contribuinte: 'Ana Paula Santana', boleto: '2026-000170', data: '2026-02-11', valor: 368.9, forma: 'PIX', status: 'Confirmado' },
  { id: 'p-05', recibo: 'REC-2026-00035', contribuinte: 'Padaria Pão de Ouro Ltda.', boleto: '2026-000155', data: '2026-02-18', valor: 1280, forma: 'Boleto', status: 'Confirmado' },
]

const FILTROS = [
  { id: 'forma', rotulo: 'Forma', opcoes: ['PIX', 'Boleto', 'Cartão'] },
  { id: 'status', rotulo: 'Status', opcoes: ['Confirmado', 'Estornado'] },
]

export function GerenciarPagamentos() {
  return (
    <PaginaModulo
      titulo="Pagamentos"
      descricao="Registro de baixas e estornos dos boletos quitados pelos contribuintes."
      icone="pagamentos"
      rotuloNovo="Registrar pagamento"
      colunas={COLUNAS}
      linhas={LINHAS}
      filtros={FILTROS}
      aviso="Dados de demonstração. O estorno é exclusivo dos perfis ADMIN e FISCAL na API do SGTM."
    />
  )
}
