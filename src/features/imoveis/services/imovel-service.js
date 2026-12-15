import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'
import { extrairLista, parametrosListagem } from '../../../infrastructure/api/resposta-api.js'
import { comFallbackDemonstracao } from '../../../infrastructure/demonstracao/apoio-demonstracao.js'
import { bancoDemonstracao } from '../../../infrastructure/demonstracao/banco-demonstracao.js'
import { calcularValorVenalPorAreas } from '../../../infrastructure/utils/calculo-tributario.js'

const RECURSO = '/imoveis'

function normalizarImovelDemonstracao(dados) {
  const valorVenal =
    Number(dados.valorVenal) > 0
      ? Number(dados.valorVenal)
      : calcularValorVenalPorAreas(dados.areaTerreno, dados.areaConstruida)
  const contribuinte = bancoDemonstracao.contribuintes.buscar(dados.contribuinteId)

  return {
    ...dados,
    valorVenal,
    contribuinteNome: contribuinte?.nome || 'Contribuinte não identificado',
  }
}

function validarTransferenciaComDebitos(dados) {
  const imovelAtual = bancoDemonstracao.imoveis.buscar(dados.id)
  const trocouContribuinte =
    imovelAtual &&
    String(imovelAtual.contribuinteId) !== String(dados.contribuinteId)

  if (!trocouContribuinte || dados.transferirComDebitos) return

  const idsLancamentos = new Set(
    bancoDemonstracao.lancamentos
      .listar()
      .filter(
        (lancamento) =>
          lancamento.ativo !== false &&
          String(lancamento.imovelId) === String(dados.id),
      )
      .map((lancamento) => String(lancamento.id)),
  )

  const possuiDebitos = bancoDemonstracao.boletos
    .listar()
    .some(
      (boleto) =>
        boleto.ativo !== false &&
        ['PENDENTE', 'VENCIDO'].includes(boleto.status) &&
        idsLancamentos.has(String(boleto.lancamentoId)),
    )

  if (possuiDebitos) {
    throw new Error(
      'O imóvel possui boletos em aberto. Informe transferirComDebitos=true para transferir a propriedade.',
    )
  }
}

export function listarImoveis() {
  return comFallbackDemonstracao(
    async () =>
      extrairLista(
        await clienteHttp.get(`${RECURSO}/findall${parametrosListagem('inscricaoImobiliaria,asc')}`),
      ),
    () => bancoDemonstracao.imoveis.listar(),
  )
}

export function listarImoveisPorContribuinte(idContribuinte) {
  return comFallbackDemonstracao(
    async () => extrairLista(await clienteHttp.get(`${RECURSO}/contribuinte/${idContribuinte}`)),
    () =>
      bancoDemonstracao.imoveis
        .listar()
        .filter((imovel) => String(imovel.contribuinteId) === String(idContribuinte)),
  )
}

export function criarImovel(dados) {
  return comFallbackDemonstracao(
    () => clienteHttp.post(`${RECURSO}/save`, dados),
    () => bancoDemonstracao.imoveis.criar(normalizarImovelDemonstracao(dados)),
  )
}

export function atualizarImovel(dados) {
  return comFallbackDemonstracao(
    () => clienteHttp.put(`${RECURSO}/update`, dados),
    () => {
      validarTransferenciaComDebitos(dados)
      return bancoDemonstracao.imoveis.atualizar(normalizarImovelDemonstracao(dados))
    },
  )
}

export function excluirImovel(id) {
  return comFallbackDemonstracao(
    () => clienteHttp.delete(`${RECURSO}/delete/${id}`),
    () => bancoDemonstracao.imoveis.excluir(id),
  )
}
