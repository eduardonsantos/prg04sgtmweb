import { Icone } from '../../../infrastructure/components/icone.jsx'
import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'
import { listarServicos, listarUnidadesAtendimento } from '../services/mapa-servicos-servico.js'
import '../styles/mapa-servicos.css'

const COLUNAS = [
  { chave: 'servico', rotulo: 'Serviço', tipo: 'destaque' },
  { chave: 'categoria', rotulo: 'Categoria' },
  { chave: 'canal', rotulo: 'Canal' },
  { chave: 'prazo', rotulo: 'Prazo' },
  { chave: 'situacao', rotulo: 'Situação', tipo: 'status' },
]

const FILTROS = [
  { id: 'categoria', rotulo: 'Categoria', opcoes: ['Tributos', 'Cadastro', 'Atendimento'] },
  { id: 'situacao', rotulo: 'Situação', opcoes: ['Disponível', 'Em análise', 'Indisponível'] },
]

export function MapaServicos() {
  const servicos = listarServicos()
  const unidades = listarUnidadesAtendimento()

  return (
    <PaginaModulo
      titulo="Mapa de serviços"
      descricao="Catálogo dos serviços tributários e de atendimento disponíveis ao contribuinte de Central-BA."
      icone="mapa"
      rotuloNovo="Novo serviço"
      colunas={COLUNAS}
      linhas={servicos}
      filtros={FILTROS}
      aviso="Catálogo local de demonstração. Será integrado aos serviços municipais na próxima etapa."
    >
      <div className="mapa-servicos__grade">
        <section className="mapa-servicos__unidades" aria-labelledby="titulo-unidades">
          <h2 id="titulo-unidades">Unidades de atendimento</h2>
          <ul>
            {unidades.map((unidade) => (
              <li key={unidade.nome} className="unidade">
                <span className="unidade__icone">
                  <Icone nome="local" tamanho={18} />
                </span>
                <div>
                  <strong>{unidade.nome}</strong>
                  <span>{unidade.endereco}</span>
                  <span>{unidade.horario}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div
          className="mapa-ilustrativo"
          role="img"
          aria-label="Mapa ilustrativo das unidades de atendimento no centro de Central-BA"
        >
          <span className="mapa-ilustrativo__quadra mapa-ilustrativo__quadra--a" />
          <span className="mapa-ilustrativo__quadra mapa-ilustrativo__quadra--b" />
          <span className="mapa-ilustrativo__quadra mapa-ilustrativo__quadra--c" />
          <span className="mapa-ilustrativo__rio" />
          {unidades.map((unidade, indice) => (
            <span
              key={unidade.nome}
              className="mapa-ilustrativo__pino"
              style={{ left: unidade.posicao[0], top: unidade.posicao[1] }}
            >
              <Icone nome="local" tamanho={15} />
              <small>{indice + 1}</small>
            </span>
          ))}
          <span className="mapa-ilustrativo__legenda">Centro · Central-BA</span>
        </div>
      </div>
    </PaginaModulo>
  )
}
