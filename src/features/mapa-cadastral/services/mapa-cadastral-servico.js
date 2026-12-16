import { hojeIso } from '../../../infrastructure/utils/datas.js'

export const SITUACOES_FISCAIS = [
  {
    codigo: 'ADIMPLENTE',
    rotulo: 'Adimplente',
    descricao: 'Possui lançamento e nenhum boleto vencido ou em atraso.',
    cor: '#16A34A',
    corTexto: '#0F172A',
    tom: 'pago',
  },
  {
    codigo: 'PENDENTE',
    rotulo: 'Pendente',
    descricao: 'Possui parcelas futuras a vencer.',
    cor: '#D97706',
    corTexto: '#0F172A',
    tom: 'pendente',
  },
  {
    codigo: 'INADIMPLENTE',
    rotulo: 'Inadimplente',
    descricao: 'Possui boleto vencido.',
    cor: '#DC2626',
    corTexto: '#FFFFFF',
    tom: 'vencido',
  },
  {
    codigo: 'SEM_LANCAMENTO',
    rotulo: 'Sem Lançamento',
    descricao: 'Imóvel cadastrado sem tributo lançado no exercício.',
    cor: '#0B4F9F',
    corTexto: '#FFFFFF',
    tom: 'info',
  },
]

const MAPA_SITUACOES = Object.fromEntries(
  SITUACOES_FISCAIS.map((situacao) => [situacao.codigo, situacao]),
)

export function possuiCoordenadasImovel(imovel) {
  const lat = imovel?.latitude
  const lng = imovel?.longitude
  if (lat === null || lat === undefined || String(lat).trim() === '') return false
  if (lng === null || lng === undefined || String(lng).trim() === '') return false
  const nLat = Number(lat)
  const nLng = Number(lng)
  return (
    Number.isFinite(nLat) &&
    Number.isFinite(nLng) &&
    nLat >= -90 &&
    nLat <= 90 &&
    nLng >= -180 &&
    nLng <= 180
  )
}

export function formatarEnderecoImovel(endereco) {
  if (!endereco) return 'Endereço não informado'
  const partePrincipal = [endereco.logradouro, endereco.numero].filter(Boolean).join(', ')
  const complemento = endereco.complemento ? ` (${endereco.complemento})` : ''
  const bairroCidade = [endereco.bairro, endereco.cidade && `${endereco.cidade}/${endereco.estado || 'BA'}`]
    .filter(Boolean)
    .join(' · ')
  return [partePrincipal + complemento, bairroCidade].filter(Boolean).join(' — ') || 'Endereço não informado'
}

export function classificarSituacaoFiscalImovel(
  imovel,
  lancamentos = [],
  boletos = [],
  anoExercicio = new Date().getFullYear(),
) {
  const hoje = hojeIso()

  const lancamentosImovel = lancamentos.filter(
    (lancamento) =>
      lancamento.ativo !== false && String(lancamento.imovelId) === String(imovel.id),
  )

  const idsLancamentosImovel = new Set(lancamentosImovel.map((lancamento) => String(lancamento.id)))
  const boletosImovel = boletos.filter(
    (boleto) =>
      boleto.ativo !== false && idsLancamentosImovel.has(String(boleto.lancamentoId)),
  )

  const possuiVencidoOuAtraso = boletosImovel.some(
    (boleto) =>
      boleto.status === 'VENCIDO' ||
      (boleto.status === 'PENDENTE' &&
        Boolean(boleto.dataVencimento) &&
        String(boleto.dataVencimento).slice(0, 10) < hoje),
  )

  if (possuiVencidoOuAtraso) {
    return MAPA_SITUACOES.INADIMPLENTE
  }

  const lancamentosExercicio = lancamentosImovel.filter(
    (lancamento) => Number(lancamento.ano) === Number(anoExercicio),
  )

  if (lancamentosExercicio.length === 0) {
    return MAPA_SITUACOES.SEM_LANCAMENTO
  }

  const possuiParcelasFuturas = boletosImovel.some((boleto) => boleto.status === 'PENDENTE')
  if (possuiParcelasFuturas) {
    return MAPA_SITUACOES.PENDENTE
  }

  return MAPA_SITUACOES.ADIMPLENTE
}
