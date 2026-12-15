import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'
import { extrairLista, parametrosListagem } from '../../../infrastructure/api/resposta-api.js'
import { hojeIso } from '../../../infrastructure/utils/datas.js'

const RECURSO = '/pagamentos'

export async function listarPagamentos() {
  return extrairLista(
    await clienteHttp.get(
      `${RECURSO}/findall${parametrosListagem('dataPagamento,desc')}&incluirEstornados=true`,
    ),
  )
}

export async function listarPagamentosPorUsuario(idUsuario) {
  return extrairLista(await clienteHttp.get(`${RECURSO}/usuario/${idUsuario}`))
}

export function registrarPagamento(dados) {
  // O backend aceita somente a data local de hoje (yyyy-MM-dd), sem UTC.
  return clienteHttp.post(`${RECURSO}/save`, { ...dados, dataPagamento: hojeIso() })
}

export function estornarPagamento(id, motivo) {
  return clienteHttp.delete(
    `${RECURSO}/delete/${id}?motivo=${encodeURIComponent(motivo || '')}`,
  )
}
