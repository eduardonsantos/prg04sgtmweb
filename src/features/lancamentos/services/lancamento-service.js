import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'
import { extrairLista } from '../../../infrastructure/api/resposta-api.js'
import { comFallbackDemonstracao } from '../../../infrastructure/demonstracao/apoio-demonstracao.js'
import { bancoDemonstracao } from '../../../infrastructure/demonstracao/banco-demonstracao.js'
import { gerarCodigoBarras } from '../../../infrastructure/utils/codigo-barras.js'
import { calcularValorImposto, dividirParcelas } from '../../../infrastructure/utils/calculo-tributario.js'
import { hojeIso, somarMeses } from '../../../infrastructure/utils/datas.js'

const RECURSO = '/lancamentos'

export function listarLancamentos() {
  return comFallbackDemonstracao(
    async () => extrairLista(await clienteHttp.get(`${RECURSO}/findall`)),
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

function validarSelecaoDemonstracao(imovelId, impostoId, idAtual = null) {
  const imovel = bancoDemonstracao.imoveis.buscar(imovelId)
  const imposto = bancoDemonstracao.impostos.buscar(impostoId)

  if (!imovel || imovel.ativo === false) throw new Error('Imóvel ativo não encontrado.')
  if (!imposto || imposto.ativo === false) throw new Error('Imposto ativo não encontrado.')

  const anoAtual = new Date().getFullYear()
  if (Number(imposto.anoExercicio) !== anoAtual) {
    throw new Error(`O ano de exercício do imposto deve ser ${anoAtual}.`)
  }

  const duplicado = bancoDemonstracao.lancamentos
    .listar()
    .some(
      (lancamento) =>
        lancamento.ativo !== false &&
        String(lancamento.id) !== String(idAtual) &&
        String(lancamento.imovelId) === String(imovel.id) &&
        String(lancamento.impostoId) === String(imposto.id) &&
        Number(lancamento.ano) === anoAtual,
    )

  if (duplicado) {
    throw new Error(
      `Já existe um lançamento ativo para este imóvel com este imposto no ano ${anoAtual}.`,
    )
  }

  return { imovel, imposto }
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
  const quantidadeParcelas = Math.min(12, Math.max(1, Number(dados.quantidadeParcelas) || 1))
  const { imovel, imposto } = validarSelecaoDemonstracao(
    dados.imovelId,
    dados.impostoId,
  )

  const lancamento = bancoDemonstracao.lancamentos.criar({
    ano: Number(imposto.anoExercicio),
    valorTotalCalculado: calcularValorImposto(imovel, imposto),
    dataLancamento: hojeIso(),
    ativo: true,
    imovelId: imovel.id,
    imovelInscricao: imovel.inscricaoImobiliaria,
    impostoId: imposto.id,
    impostoDescricao: imposto.descricao,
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
    lancamento.id,
  )

  boletos.forEach((boleto) => bancoDemonstracao.boletos.atualizar({ id: boleto.id, ativo: false }))

  const atualizado = bancoDemonstracao.lancamentos.atualizar({
    id: lancamento.id,
    valorTotalCalculado: calcularValorImposto(imovel, imposto),
    imovelId: imovel.id,
    imovelInscricao: imovel.inscricaoImobiliaria,
    impostoId: imposto.id,
    impostoDescricao: imposto.descricao,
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
