import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'

export function obterResumoDashboard() {
  return clienteHttp.get('/dashboard/resumo')
}
