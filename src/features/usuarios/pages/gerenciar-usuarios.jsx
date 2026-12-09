import { PaginaModulo } from '../../../infrastructure/components/pagina-modulo.jsx'

const COLUNAS = [
  { chave: 'nome', rotulo: 'Nome', tipo: 'destaque' },
  { chave: 'login', rotulo: 'Login' },
  { chave: 'perfil', rotulo: 'Perfil' },
  { chave: 'situacao', rotulo: 'Situação', tipo: 'status' },
  { chave: 'ultimoAcesso', rotulo: 'Último acesso', tipo: 'data' },
]

const LINHAS = [
  { id: 'u-01', nome: 'Ana Beatriz Souza', login: 'ana.souza', perfil: 'ADMIN', situacao: 'Ativo', ultimoAcesso: '2026-12-08' },
  { id: 'u-02', nome: 'Carlos Mendes', login: 'carlos.mendes', perfil: 'FISCAL', situacao: 'Ativo', ultimoAcesso: '2026-12-07' },
  { id: 'u-03', nome: 'Joana Ribeiro', login: 'joana.ribeiro', perfil: 'ATENDENTE', situacao: 'Ativo', ultimoAcesso: '2026-12-05' },
  { id: 'u-04', nome: 'Marcos Vinícius Lima', login: 'marcos.lima', perfil: 'FISCAL', situacao: 'Inativo', ultimoAcesso: '2025-08-19' },
  { id: 'u-05', nome: 'Patrícia Nunes', login: 'patricia.nunes', perfil: 'ATENDENTE', situacao: 'Ativo', ultimoAcesso: '2026-11-30' },
]

const FILTROS = [
  { id: 'perfil', rotulo: 'Perfil', opcoes: ['ADMIN', 'FISCAL', 'ATENDENTE'] },
  { id: 'situacao', rotulo: 'Situação', opcoes: ['Ativo', 'Inativo'] },
]

export function GerenciarUsuarios() {
  return (
    <PaginaModulo
      titulo="Usuários"
      descricao="Gerencie os acessos e perfis da equipe municipal. Esta área é exclusiva do perfil ADMIN."
      icone="usuarios"
      rotuloNovo="Novo usuário"
      colunas={COLUNAS}
      linhas={LINHAS}
      filtros={FILTROS}
      aviso="Somente administradores podem criar, editar ou remover usuários. A listagem será carregada de /usuarios."
    />
  )
}
