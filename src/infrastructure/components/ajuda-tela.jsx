import { useState } from 'react'
import { Icone } from './icone.jsx'
import { Modal } from './modal.jsx'
import './ajuda-tela.css'

const PASSOS_POR_TELA = {
  'Painel Geral': [
    'Os quatro cartões no topo mostram os valores do ano. "Quanto está atrasado" inclui boletos pendentes com vencimento já passado.',
    'Use o bloco "O que fazer agora" para ir direto às tarefas do dia, como emitir DAM ou registrar pagamento.',
    'Os gráficos mostram a arrecadação por mês, a situação dos boletos e os valores por imposto. Clique em "Ver detalhes" para abrir a tabela.',
    'Para imprimir um resumo do ano, use o botão "Relatório para impressão".',
  ],
  Contribuintes: [
    'Use a busca para localizar a pessoa pelo nome ou pelo CPF/CNPJ.',
    'Clique em "Extrato" para ver os débitos, os pagamentos e o total devido do contribuinte.',
    'Clique em "Imóveis" para ver os imóveis vinculados a ele.',
    'O perfil Atendente pode cadastrar e editar, mas não pode inativar contribuintes.',
  ],
  Imóveis: [
    'Use a busca por inscrição imobiliária, bairro ou contribuinte.',
    'O valor venal é calculado pelas áreas do terreno e da construção. Se precisar, informe o valor manual.',
    'Use as ações da lista para editar o imóvel ou consultar a certidão.',
  ],
  Impostos: [
    'Cadastre aqui as alíquotas e as regras de cada tributo municipal.',
    'A criação e a edição de impostos são exclusivas do Gerente do Setor ou do Administrador.',
    'Use as ações da lista para editar ou inativar um imposto.',
  ],
  Lançamentos: [
    'Escolha o imóvel e o imposto para gerar o lançamento do exercício.',
    'Marque "Cota Única" para dar 10% de desconto no pagamento à vista.',
    'Depois de salvar, abra os boletos do lançamento para emitir as guias.',
  ],
  Boletos: [
    'Use a busca e os filtros para encontrar boletos por inscrição, contribuinte ou status.',
    'O atalho "Em atraso" mostra boletos vencidos e também pendentes com vencimento passado.',
    'Clique em "Emitir DAM" para imprimir a guia e em "Registrar Pagamento" para dar baixa.',
    'O código de barras aparece resumido na lista; clique em "Copiar" para copiar os 44 dígitos.',
  ],
  Pagamentos: [
    'A lista mostra os pagamentos confirmados e também os estornados, com motivo e responsável.',
    'Use "Exportar CSV" para abrir os dados em uma planilha.',
    'Para devolver um pagamento, use "Estornar". O sistema exige um motivo e registra a data e o responsável.',
  ],
  'Mapa Cadastral': [
    'Clique em um pino para ver os dados do imóvel na lateral.',
    'Use a legenda para filtrar os imóveis pela situação fiscal.',
    'O botão "Atualizar mapa" recarrega os dados do mapa.',
  ],
}

const PASSOS_PADRAO = [
  'Use a busca e os filtros para localizar os registros.',
  'Confira os dados na tabela e use os botões de ação de cada linha.',
  'As mensagens de erro ou sucesso aparecem no topo da tela.',
]

export function BotaoAjuda({ tela }) {
  const [aberto, setAberto] = useState(false)
  const passos = PASSOS_POR_TELA[tela] || PASSOS_PADRAO

  return (
    <>
      <button
        type="button"
        className="botao botao--secundario"
        onClick={() => setAberto(true)}
        title="Abrir ajuda rápida desta tela"
      >
        <Icone nome="info" tamanho={16} />
        Como usar esta tela
      </button>

      {aberto && (
        <Modal
          titulo={`Como usar: ${tela}`}
          sobretitulo="Ajuda rápida"
          aoFechar={() => setAberto(false)}
          largura="compacta"
        >
          <ol className="ajuda-tela__passos">
            {passos.map((passo) => (
              <li key={passo}>{passo}</li>
            ))}
          </ol>

          <div className="formulario__acoes">
            <button
              type="button"
              className="botao botao--primario"
              onClick={() => setAberto(false)}
            >
              Entendi
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
