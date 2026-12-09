import { Navigate, Route, Routes } from 'react-router-dom'
import { RotaProtegida } from './infrastructure/auth/rota-protegida.jsx'
import { LayoutPrincipal } from './infrastructure/layout/layout-principal.jsx'
import { Login } from './features/autenticacao/pages/login.jsx'
import { PainelGeral } from './features/dashboard/pages/painel-geral.jsx'
import { GerenciarUsuarios } from './features/usuarios/pages/gerenciar-usuarios.jsx'
import { GerenciarContribuintes } from './features/contribuintes/pages/gerenciar-contribuintes.jsx'
import { GerenciarImoveis } from './features/imoveis/pages/gerenciar-imoveis.jsx'
import { GerenciarImpostos } from './features/impostos/pages/gerenciar-impostos.jsx'
import { GerenciarLancamentos } from './features/lancamentos/pages/gerenciar-lancamentos.jsx'
import { GerenciarBoletos } from './features/boletos/pages/gerenciar-boletos.jsx'
import { GerenciarPagamentos } from './features/pagamentos/pages/gerenciar-pagamentos.jsx'
import { MapaServicos } from './features/mapa-servicos/pages/mapa-servicos.jsx'

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<RotaProtegida />}>
        <Route element={<LayoutPrincipal />}>
          <Route index element={<PainelGeral />} />
          <Route path="contribuintes" element={<GerenciarContribuintes />} />
          <Route path="imoveis" element={<GerenciarImoveis />} />
          <Route path="pagamentos" element={<GerenciarPagamentos />} />
          <Route path="mapa-servicos" element={<MapaServicos />} />

          <Route element={<RotaProtegida perfis={['ADMIN', 'FISCAL']} />}>
            <Route path="impostos" element={<GerenciarImpostos />} />
            <Route path="lancamentos" element={<GerenciarLancamentos />} />
            <Route path="boletos" element={<GerenciarBoletos />} />
          </Route>

          <Route element={<RotaProtegida perfis={['ADMIN']} />}>
            <Route path="usuarios" element={<GerenciarUsuarios />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}
