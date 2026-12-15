import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'

export async function obterResumoDashboard() {
  return { resumo: await clienteHttp.get('/dashboard/resumo'), origem: 'api' }
}
