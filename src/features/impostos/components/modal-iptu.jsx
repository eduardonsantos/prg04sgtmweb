import { useState } from 'react'
import { Modal } from '../../../infrastructure/components/modal.jsx'

const ANO_ATUAL = new Date().getFullYear()

export function ModalIptu({ imposto, aoFechar, aoSalvar }) {
  const editando = Boolean(imposto?.id)
  const [formulario, setFormulario] = useState({
    descricao: imposto?.descricao || '',
    anoExercicio: imposto?.anoExercicio ?? ANO_ATUAL,
    aliquotaTerreno: imposto?.aliquotaTerreno ?? '',
    aliquotaConstrucao: imposto?.aliquotaConstrucao ?? '',
  })
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  function alterar(campo, valor) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }))
  }

  async function aoEnviar(evento) {
    evento.preventDefault()
    setErro('')

    const ano = Number(formulario.anoExercicio)
    const aliquotaTerreno = Number(formulario.aliquotaTerreno)
    const aliquotaConstrucao = Number(formulario.aliquotaConstrucao)

    if (!formulario.descricao.trim()) {
      setErro('Informe a descrição do imposto.')
      return
    }
    if (!ano || ano < 2000) {
      setErro('Informe um ano de exercício válido (a partir de 2000).')
      return
    }
    if (Number.isNaN(aliquotaTerreno) || aliquotaTerreno < 0) {
      setErro('A alíquota do terreno deve ser maior ou igual a zero.')
      return
    }
    if (Number.isNaN(aliquotaConstrucao) || aliquotaConstrucao < 0) {
      setErro('A alíquota da construção deve ser maior ou igual a zero.')
      return
    }

    setSalvando(true)
    try {
      const dados = {
        descricao: formulario.descricao.trim(),
        anoExercicio: ano,
        aliquotaTerreno,
        aliquotaConstrucao,
      }
      if (editando) dados.id = imposto.id
      await aoSalvar(dados)
      aoFechar()
    } catch (error) {
      if (Number(error?.status) === 400 && error.message) {
        // Mantém no topo a mensagem de validação devolvida pelo backend.
        setErro(error.message)
      } else {
        setErro(error.message || 'Não foi possível salvar o imposto.')
      }
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Modal
      titulo={editando ? 'Editar imposto' : 'Novo imposto'}
      sobretitulo="Configuração tributária"
      aoFechar={aoFechar}
    >
      {erro && (
        <div className="alerta alerta--erro" role="alert">
          {erro}
        </div>
      )}

      <form className="formulario" onSubmit={aoEnviar}>
        <div className="formulario__grade">
          <label className="grupo-campo formulario__campo--largo">
            <span className="rotulo">Descrição *</span>
            <input
              className="campo"
              type="text"
              value={formulario.descricao}
              onChange={(evento) => alterar('descricao', evento.target.value)}
              placeholder="Ex.: IPTU 2026, IPTU Progressivo no Tempo 2026, Contribuição de Melhoria 2026"
              maxLength={120}
              autoFocus
            />
          </label>

          <label className="grupo-campo">
            <span className="rotulo">Ano de exercício *</span>
            <input
              className="campo"
              type="number"
              min="2000"
              step="1"
              value={formulario.anoExercicio}
              onChange={(evento) => alterar('anoExercicio', evento.target.value)}
            />
          </label>

          <label className="grupo-campo">
            <span className="rotulo">Alíquota do terreno (%) *</span>
            <input
              className="campo"
              type="number"
              min="0"
              step="0.0001"
              value={formulario.aliquotaTerreno}
              onChange={(evento) => alterar('aliquotaTerreno', evento.target.value)}
              placeholder="ex.: 0,8"
            />
          </label>

          <label className="grupo-campo">
            <span className="rotulo">Alíquota da construção (%) *</span>
            <input
              className="campo"
              type="number"
              min="0"
              step="0.0001"
              value={formulario.aliquotaConstrucao}
              onChange={(evento) => alterar('aliquotaConstrucao', evento.target.value)}
              placeholder="ex.: 1,2"
            />
          </label>
        </div>

        <p className="formulario__dica">
          As alíquotas são percentuais. Ex.: <code>1,2</code> representa 1,2% sobre a base de
          cálculo do imóvel.
        </p>

        <div className="formulario__acoes">
          <button type="button" className="botao botao--secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="botao botao--primario" disabled={salvando}>
            {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Criar imposto'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
