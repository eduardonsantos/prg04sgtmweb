import { Component } from 'react'
import { Icone } from './icone.jsx'
import './error-boundary.css'

/**
 * Isola uma seção da tela: se o conteúdo falhar ao renderizar,
 * mostra um aviso no lugar dele em vez de derrubar a aplicação inteira.
 */
export class LimiteDeErro extends Component {
  constructor(props) {
    super(props)
    this.state = { falhou: false }
  }

  static getDerivedStateFromError() {
    return { falhou: true }
  }

  componentDidCatch(erro, info) {
    console.error(`Falha ao renderizar ${this.props.titulo || 'seção'}:`, erro, info)
  }

  render() {
    if (!this.state.falhou) return this.props.children

    return (
      <div className="limite-erro" role="alert">
        <span className="limite-erro__icone">
          <Icone nome="alerta" tamanho={20} />
        </span>
        <div>
          <strong>{this.props.titulo || 'Não foi possível carregar esta seção'}</strong>
          <p>
            {this.props.mensagem ||
              'Os demais dados da tela continuam disponíveis. Recarregue a página para tentar novamente.'}
          </p>
        </div>
      </div>
    )
  }
}
