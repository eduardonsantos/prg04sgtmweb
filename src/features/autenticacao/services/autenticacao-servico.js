import { clienteHttp } from '../../../infrastructure/api/cliente-http.js'

export function autenticar(credenciais) {
  return clienteHttp.post('/usuarios/login', credenciais)
}
