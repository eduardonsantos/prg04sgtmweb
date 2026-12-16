import { Icone } from '../../../infrastructure/components/icone.jsx'
import { formatarMoeda } from '../../../infrastructure/utils/formatadores.js'

/**
 * Gráfico de barras horizontais em HTML/CSS.
 * O valor e o rótulo aparecem sempre em texto; a barra é apenas apoio visual.
 */
export function GraficoBarras({
  titulo,
  descricao,
  itens,
  carregando = false,
  mensagemVazia,
  aoVerDetalhes,
  larguraTotal = false,
}) {
  const lista = Array.isArray(itens) ? itens : []
  const maiorValor = lista.reduce(
    (maior, item) => Math.max(maior, Number(item?.valor) || 0),
    0,
  )

  return (
    <article className={`painel-secao grafico-card${larguraTotal ? ' grafico-card--largo' : ''}`}>
      <div className="painel-secao__cabecalho grafico-card__cabecalho">
        <div>
          <h2>{titulo}</h2>
          <p>{descricao}</p>
        </div>
        {!carregando && lista.length > 0 && aoVerDetalhes && (
          <button
            type="button"
            className="botao botao--secundario botao--compacto"
            onClick={aoVerDetalhes}
          >
            Ver detalhes
          </button>
        )}
      </div>

      {carregando ? (
        <p className="grafico-card__estado">Carregando dados...</p>
      ) : lista.length === 0 ? (
        <div className="grafico-card__vazio">
          <Icone nome="info" tamanho={18} />
          <p>{mensagemVazia}</p>
        </div>
      ) : (
        <ul className={`grafico-barras${larguraTotal ? ' grafico-barras--duas-colunas' : ''}`}>
          {lista.map((item) => {
            const percentual =
              maiorValor > 0
                ? Math.max(2, Math.round(((Number(item.valor) || 0) / maiorValor) * 100))
                : 0

            return (
              <li key={item.rotulo} className="grafico-barras__item">
                <div className="grafico-barras__linha">
                  <span className="grafico-barras__rotulo">{item.rotulo}</span>
                  <span className="grafico-barras__valor">{formatarMoeda(item.valor)}</span>
                </div>
                <div className="grafico-barras__trilho" aria-hidden="true">
                  <span
                    style={{
                      width: `${percentual}%`,
                      background: item.cor || 'var(--color-primary)',
                    }}
                  />
                </div>
                {item.nota && <span className="grafico-barras__nota">{item.nota}</span>}
              </li>
            )
          })}
        </ul>
      )}
    </article>
  )
}
