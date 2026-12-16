import { Modal } from '../../../infrastructure/components/modal.jsx'

/** Tabela completa por trás de cada gráfico do painel. */
export function ModalDetalhesGrafico({ titulo, descricao, colunas, linhas, aoFechar }) {
  return (
    <Modal
      titulo={titulo}
      sobretitulo="Detalhes do gráfico"
      aoFechar={aoFechar}
      largura="ampla"
    >
      {descricao && <p className="modal__nota">{descricao}</p>}

      <div className="modulo__tabela-wrapper">
        <table className="modulo__tabela">
          <thead>
            <tr>
              {colunas.map((coluna) => (
                <th key={coluna.chave} scope="col">
                  {coluna.rotulo}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map((linha, indice) => (
              <tr key={linha.chave ?? indice}>
                {colunas.map((coluna) => (
                  <td key={coluna.chave}>{coluna.valor(linha)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="formulario__acoes">
        <button type="button" className="botao botao--primario" onClick={aoFechar}>
          Fechar
        </button>
      </div>
    </Modal>
  )
}
