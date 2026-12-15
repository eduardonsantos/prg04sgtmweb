import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'
import { extrairLista, parametrosListagem } from '../../../infrastructure/api/resposta-api.js'
import { comFallbackDemonstracao } from '../../../infrastructure/demonstracao/apoio-demonstracao.js'
import { bancoDemonstracao } from '../../../infrastructure/demonstracao/banco-demonstracao.js'
import { gerarCodigoBarras } from '../../../infrastructure/utils/codigo-barras.js'
import {
  arredondar,
  calcularValorImposto,
  calcularValorVenalPorAreas,
  dividirParcelas,
} from '../../../infrastructure/utils/calculo-tributario.js'
import { hojeIso, somarMeses } from '../../../infrastructure/utils/datas.js'
import { formatarMoeda } from '../../../infrastructure/utils/formatadores.js'

const RECURSO = '/lancamentos'
const DESCONTO_COTA_UNICA = 0.1
const PARCELA_MINIMA = 30

export function listarLancamentos() {
  return comFallbackDemonstracao(
    async () =>
      extrairLista(
        await clienteHttp.get(`${RECURSO}/findall${parametrosListagem('dataLancamento,desc')}`),
      ),
    () => bancoDemonstracao.lancamentos.listar(),
  )
}

export function listarLancamentosPorImovel(idImovel) {
  return comFallbackDemonstracao(
    async () => extrairLista(await clienteHttp.get(`${RECURSO}/imovel/${idImovel}`)),
    () =>
      bancoDemonstracao.lancamentos
        .listar()
        .filter(
          (lancamento) =>
            lancamento.ativo !== false && String(lancamento.imovelId) === String(idImovel),
        ),
  )
}

export function criarLancamento(dados) {
  return comFallbackDemonstracao(
    () => clienteHttp.post(`${RECURSO}/save`, dados),
    () => criarLancamentoDemonstracao(dados),
  )
}

export function atualizarLancamento(dados) {
  return comFallbackDemonstracao(
    () => clienteHttp.put(`${RECURSO}/update`, dados),
    () => atualizarLancamentoDemonstracao(dados),
  )
}

export function excluirLancamento(id) {
  return comFallbackDemonstracao(
    () => clienteHttp.delete(`${RECURSO}/delete/${id}`),
    () => excluirLancamentoDemonstracao(id),
  )
}

function calcularDadosFiscais(imovel, imposto) {
  const valorVenalCalculado =
    Number(imovel.valorVenal) > 0
      ? Number(imovel.valorVenal)
      : calcularValorVenalPorAreas(imovel.areaTerreno, imovel.areaConstruida)
  const aliquotaAplicada =
    Number(imovel.areaConstruida) > 0
      ? Number(imposto.aliquotaConstrucao)
      : Number(imposto.aliquotaTerreno)

  return {
    valorVenalCalculado,
    aliquotaAplicada,
    valorTotal: calcularValorImposto(imovel, imposto),
  }
}

function validarSelecaoDemonstracao(imovelId, impostoId, ano, idAtual = null) {
  const imovel = bancoDemonstracao.imoveis.buscar(imovelId)
  const imposto = bancoDemonstracao.impostos.buscar(impostoId)

  if (!imovel || imovel.ativo === false) throw new Error('Imóvel ativo não encontrado.')
  if (!imposto || imposto.ativo === false) throw new Error('Imposto ativo não encontrado.')
  if (Number(imposto.anoExercicio) !== Number(ano)) {
    throw new Error('O ano do lançamento deve coincidir com o ano de exercício do imposto.')
  }

  const lancamentosAtivos = bancoDemonstracao.lancamentos
    .listar()
    .filter(
      (lancamento) =>
        lancamento.ativo !== false && String(lancamento.id) !== String(idAtual),
    )

  if (
    lancamentosAtivos.some(
      (lancamento) =>
        String(lancamento.imovelId) === String(imovel.id) &&
        String(lancamento.impostoId) === String(imposto.id) &&
        Number(lancamento.ano) === Number(ano),
    )
  ) {
    throw new Error(
      `Já existe um lançamento ativo para este imóvel com este imposto no ano ${ano}.`,
    )
  }

  if (
    lancamentosAtivos.some(
      (lancamento) =>
        String(lancamento.imovelId) === String(imovel.id) &&
        Number(lancamento.ano) === Number(ano),
    )
  ) {
    throw new Error(`Já existe um lançamento ativo de IPTU para este imóvel no ano ${ano}.`)
  }

  return { imovel, imposto }
}

function validarParcelaMinima(valorTotal, quantidadeParcelas) {
  if (quantidadeParcelas <= 1) return
  const valorBase = Math.floor((Number(valorTotal) * 100) / quantidadeParcelas) / 100
  if (valorBase < PARCELA_MINIMA) {
    throw new Error(
      `O valor de cada parcela (${formatarMoeda(valorBase)}) não pode ser inferior ao mínimo de ${formatarMoeda(PARCELA_MINIMA)}.`,
    )
  }
}

function gerarBoletosDemonstracao(lancamento, imovel, imposto, quantidadeParcelas) {
  const valores = dividirParcelas(lancamento.valorTotalCalculado, quantidadeParcelas)
  const hoje = hojeIso()

  valores.forEach((valor, indice) => {
    const parcela = indice + 1
    bancoDemonstracao.boletos.criar({
      numeroCodigoBarras: gerarCodigoBarras({
        lancamentoId: lancamento.id,
        parcela,
        ano: lancamento.ano,
        imovelId: imovel.id,
        impostoId: imposto.id,
        sequencia: bancoDemonstracao.boletos.listar().length + parcela,
      }),
      valorBoleto: valor,
      dataVencimento: somarMeses(hoje, parcela),
      numeroParcela: parcela,
      status: 'PENDENTE',
      ativo: true,
      lancamentoId: lancamento.id,
    })
  })

  bancoDemonstracao.lancamentos.atualizar({
    id: lancamento.id,
    quantidadeBoletos: valores.length,
  })
}

function criarLancamentoDemonstracao(dados) {
  const cotaUnica = Boolean(dados.cotaUnica)
  const quantidadeParcelas = cotaUnica
    ? 1
    : Math.min(12, Math.max(1, Number(dados.quantidadeParcelas) || 1))
  const ano = Number(dados.ano) || new Date().getFullYear()
  const { imovel, imposto } = validarSelecaoDemonstracao(
    dados.imovelId,
    dados.impostoId,
    ano,
  )
  const calculo = calcularDadosFiscais(imovel, imposto)
  const valorTotal = cotaUnica
    ? arredondar(calculo.valorTotal * (1 - DESCONTO_COTA_UNICA))
    : calculo.valorTotal

  validarParcelaMinima(valorTotal, quantidadeParcelas)

  const lancamento = bancoDemonstracao.lancamentos.criar({
    ano,
    valorTotalCalculado: valorTotal,
    dataLancamento: hojeIso(),
    ativo: true,
    imovelId: imovel.id,
    imovelInscricao: imovel.inscricaoImobiliaria,
    contribuinteId: imovel.contribuinteId,
    impostoId: imposto.id,
    impostoDescricao: imposto.descricao,
    valorVenalCalculado: calculo.valorVenalCalculado,
    aliquotaAplicada: calculo.aliquotaAplicada,
    quantidadeBoletos: quantidadeParcelas,
  })

  gerarBoletosDemonstracao(lancamento, imovel, imposto, quantidadeParcelas)
  return bancoDemonstracao.lancamentos.buscar(lancamento.id)
}

function atualizarLancamentoDemonstracao(dados) {
  const lancamento = bancoDemonstracao.lancamentos.buscar(dados.id)
  if (!lancamento || lancamento.ativo === false) throw new Error('Lançamento não encontrado.')

  const boletos = bancoDemonstracao.boletos
    .listar()
    .filter(
      (boleto) =>
        boleto.ativo !== false && String(boleto.lancamentoId) === String(lancamento.id),
    )

  if (boletos.some((boleto) => boleto.status === 'PAGO')) {
    throw new Error('Não é possível editar um lançamento que possui boleto pago.')
  }

  const quantidadeParcelas = Math.min(12, Math.max(1, Number(dados.quantidadeParcelas) || 1))
  const { imovel, imposto } = validarSelecaoDemonstracao(
    dados.imovelId,
    dados.impostoId,
    lancamento.ano,
    lancamento.id,
  )
  const calculo = calcularDadosFiscais(imovel, imposto)
  validarParcelaMinima(calculo.valorTotal, quantidadeParcelas)

  boletos.forEach((boleto) => bancoDemonstracao.boletos.atualizar({ id: boleto.id, ativo: false }))

  const atualizado = bancoDemonstracao.lancamentos.atualizar({
    id: lancamento.id,
    valorTotalCalculado: calculo.valorTotal,
    imovelId: imovel.id,
    imovelInscricao: imovel.inscricaoImobiliaria,
    contribuinteId: imovel.contribuinteId,
    impostoId: imposto.id,
    impostoDescricao: imposto.descricao,
    valorVenalCalculado: calculo.valorVenalCalculado,
    aliquotaAplicada: calculo.aliquotaAplicada,
    quantidadeBoletos: quantidadeParcelas,
  })

  gerarBoletosDemonstracao(atualizado, imovel, imposto, quantidadeParcelas)
  return bancoDemonstracao.lancamentos.buscar(lancamento.id)
}

function excluirLancamentoDemonstracao(id) {
  const lancamento = bancoDemonstracao.lancamentos.buscar(id)
  if (!lancamento) throw new Error('Lançamento não encontrado.')

  const boletos = bancoDemonstracao.boletos
    .listar()
    .filter((boleto) => String(boleto.lancamentoId) === String(id))

  if (boletos.some((boleto) => boleto.status === 'PAGO')) {
    throw new Error('Não é possível inativar um lançamento com boleto pago. Estorne o pagamento antes.')
  }

  boletos.forEach((boleto) => bancoDemonstracao.boletos.atualizar({ id: boleto.id, ativo: false }))
  bancoDemonstracao.lancamentos.atualizar({ id, ativo: false })
  return { mensagem: 'Lançamento inativado com sucesso.' }
}
