# SGTM · Sistema de Gestão de Tributos Municipais

Front-end React do **SGTM**, o Sistema de Gestão de Tributos Municipais da **Prefeitura Municipal de Central-BA**. O foco do sistema é a administração do **IPTU** (Imposto Predial e Territorial Urbano), reunindo cadastros, lançamentos, boletos, pagamentos e indicadores em um único ambiente.

Este repositório é a camada de apresentação (React + Vite). A regra de negócio fica na API REST do SGTM, consumida via HTTP/JSON.

## Identidade visual

O tema usa a paleta inspirada na bandeira de Central-BA, definida em `src/infrastructure/styles/tokens.css`:

| Token | Valor | Uso |
| --- | --- | --- |
| `--color-primary` | `#0B4F9F` | Azul cobalto institucional |
| `--color-primary-dark` | `#07356E` | Sidebar, cabeçalhos e estados de foco |
| `--color-primary-soft` | `#E8F1FC` | Fundos de destaque suaves |
| `--color-accent-green` | `#15803D` | PAGO / arrecadado / sucesso |
| `--color-accent-gold` | `#D97706` | PENDENTE / atenção |
| `--color-danger` | `#DC2626` | VENCIDO / estorno / erro |
| `--bg-app` / `--bg-card` | `#F8FAFC` / `#FFFFFF` | Fundo da aplicação / cartões |
| `--border-subtle` | `#E2E8F0` | Bordas discretas |
| `--text-primary` / `--text-secondary` | `#0F172A` / `#475569` | Texto principal / apoio |

## Stack

- **React 19** + **Vite**
- **React Router DOM 6** (rotas protegidas)
- **JavaScript + JSX + CSS** puro (tokens, CSS global e CSS por feature)
- **API REST** do SGTM (Spring Boot + PostgreSQL) em repositório separado

## Como rodar localmente

Pré-requisitos: [Node.js](https://nodejs.org) em versão LTS e a API do SGTM (opcional para navegar em modo demonstração).

```bash
# clone o repositório
git clone <url-do-repositorio>
cd prg04sgtmweb

# instale as dependências
npm install

# (opcional) configure a URL da API
cp .env.example .env.local

# suba o servidor de desenvolvimento
npm run dev
```

Abra o endereço exibido no terminal (normalmente `http://localhost:5173`).

### Variáveis de ambiente

| Variável | Padrão no código | Descrição |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:8080` | URL base da API do SGTM. Em produção, configure na Vercel. |

O arquivo `.env.local` não é versionado. Use `.env.example` como referência.

### Modo demonstração

Sem a API ligada, clique em **“Entrar em modo demonstração local”** na tela de login. A sessão é gravada em `localStorage` (`sgtm_sessao`) e permite navegar por todas as telas com dados ilustrativos. O perfil usado na demonstração é `ADMIN`; nenhuma chamada real à API é feita nesse modo. Os serviços de usuários, contribuintes e imóveis têm fallback mockado persistido em `sgtm_demonstracao_dados`, o que permite testar listagem, cadastro e edição mesmo offline.

## Arquitetura

O projeto segue **Package by Feature + Infrastructure**:

- `src/features/<dominio>/` - tudo de um domínio de negócio (páginas, componentes, serviços e estilos próprios).
- `src/infrastructure/` - o que é compartilhado por todo o sistema: cliente HTTP, autenticação, layout, componentes reutilizáveis, tokens e utilitários.

```
prg04sgtmweb/
├── public/
│   └── brasao-central-ba.svg        # Favicon / identidade
├── src/
│   ├── app.jsx                      # Rotas da aplicação
│   ├── main.jsx                     # Entrada (Router + Auth + estilos)
│   ├── features/
│   │   ├── autenticacao/
│   │   │   ├── pages/login.jsx
│   │   │   ├── services/autenticacao-servico.js
│   │   │   └── styles/login.css
│   │   ├── dashboard/
│   │   │   ├── components/card-indicador.jsx
│   │   │   ├── pages/painel-geral.jsx
│   │   │   ├── services/dashboard-servico.js
│   │   │   └── styles/painel-geral.css
│   │   ├── usuarios/
│   │   │   ├── components/modal-usuario.jsx
│   │   │   ├── pages/gerenciar-usuarios.jsx
│   │   │   ├── services/usuario-service.js
│   │   │   └── styles/usuarios.css
│   │   ├── contribuintes/
│   │   │   ├── components/
│   │   │   │   ├── modal-contribuinte.jsx
│   │   │   │   └── modal-imoveis-contribuinte.jsx
│   │   │   ├── pages/gerenciar-contribuintes.jsx
│   │   │   ├── services/contribuinte-service.js
│   │   │   └── styles/contribuintes.css
│   │   ├── imoveis/
│   │   │   ├── components/modal-imovel.jsx
│   │   │   ├── pages/gerenciar-imoveis.jsx
│   │   │   ├── services/imovel-service.js
│   │   │   └── styles/imoveis.css
│   │   ├── impostos/
│   │   ├── lancamentos/
│   │   ├── boletos/
│   │   ├── pagamentos/
│   │   └── mapa-servicos/
│   │       ├── pages/mapa-servicos.jsx
│   │       ├── services/mapa-servicos-servico.js
│   │       └── styles/mapa-servicos.css
│   └── infrastructure/
│       ├── api/cliente-http.js
│       ├── auth/
│       │   ├── contexto-autenticacao.jsx
│       │   ├── contexto.js
│       │   ├── perfis.js
│       │   ├── rota-protegida.jsx
│       │   ├── sessao-local.js
│       │   └── use-autenticacao.js
│       ├── components/
│       │   ├── acesso-negado.jsx
│       │   ├── brasao.jsx
│       │   ├── icone.jsx
│       │   ├── modal.jsx
│       │   ├── modal.css
│       │   ├── pagina-modulo.jsx
│       │   ├── pagina-modulo.css
│       │   └── selo.jsx
│       ├── demonstracao/
│       │   ├── apoio-demonstracao.js
│       │   └── banco-demonstracao.js
│       ├── layout/
│       │   ├── layout-principal.jsx
│       │   └── layout-principal.css
│       ├── styles/
│       │   ├── tokens.css
│       │   └── global.css
│       └── utils/
│           ├── formatadores.js
│           └── texto.js
├── .env.example
├── index.html
├── package.json
├── vercel.json
└── vite.config.js
```

Cada feature de cadastro segue o mesmo desenho: `pages/` (tela), `services/` (chamadas à API) e, quando necessário, `components/` e `styles/`. Todas as páginas de domínio usam o componente compartilhado `PaginaModulo`, que já entrega cabeçalho, busca, filtros, tabela responsiva, estado vazio e ação de novo cadastro.

### Nomenclatura (kebab-case)

Todo diretório e arquivo criado em `src/` usa **minúsculas com hífen**, sem acentos e sem `camelCase`:

- ✅ `gerenciar-contribuintes.jsx`, `cliente-http.js`, `contexto-autenticacao.jsx`, `pagina-modulo.css`
- ❌ `GerenciarContribuintes.jsx`, `clienteHttp.js`, `contextoAutenticacao.jsx`

Dentro dos arquivos:

- Componentes e páginas React exportados usam **PascalCase** (`Login`, `PainelGeral`, `LayoutPrincipal`).
- Hooks seguem o padrão `useAlgumaCoisa` (`useAutenticacao`).
- Funções de serviço usam **camelCase** (`listarContribuintes`, `obterValorAtualizado`).

## Rotas e perfis

As rotas autenticadas ficam dentro de `LayoutPrincipal` e são protegidas por `RotaProtegida`. O menu lateral é filtrado pelo `nivelAcesso` da sessão.

| Rota | Tela | Perfis permitidos |
| --- | --- | --- |
| `/login` | Login (com modo demonstração) | Público |
| `/` | Painel geral (dashboard) | Todos autenticados |
| `/contribuintes` | Contribuintes | ADMIN, FISCAL, ATENDENTE |
| `/imoveis` | Imóveis | ADMIN, FISCAL, ATENDENTE |
| `/impostos` | Impostos | ADMIN, FISCAL |
| `/lancamentos` | Lançamentos | ADMIN, FISCAL |
| `/boletos` | Boletos | ADMIN, FISCAL |
| `/pagamentos` | Pagamentos | ADMIN, FISCAL, ATENDENTE |
| `/mapa-servicos` | Mapa de serviços | Todos autenticados |
| `/usuarios` | Usuários | ADMIN |

Perfis do sistema: `ADMIN` (administra tudo, incluindo usuários), `FISCAL` (cadastros tributários, lançamentos, boletos, estornos) e `ATENDENTE` (contribuintes, imóveis, pagamentos e leitura geral).

## Autenticação e cliente HTTP

- `contexto-autenticacao.jsx` gerencia a sessão `{ token, nome, nivelAcesso }` no `localStorage`, sob a chave `sgtm_sessao`, e expõe `entrar`, `entrarEmDemonstracao` e `sair`. O hook `useAutenticacao` fica em `use-autenticacao.js`.
- `rota-protegida.jsx` redireciona visitantes para `/login` e bloqueia perfis sem permissão com a tela de acesso restrito.
- `cliente-http.js` encapsula o `fetch`, usa `import.meta.env.VITE_API_URL || 'http://localhost:8080'`, envia `Authorization: Bearer <token>`, limpa a sessão e redireciona para `/login` em `401`, e lança `Error(dados?.mensagem || 'Erro na requisição')`.

## Integração com a API

Os serviços de cada feature já apontam para os recursos do back-end do SGTM:

| Módulo | Endpoints principais |
| --- | --- |
| Autenticação | `POST /usuarios/login` |
| Usuários | `GET /usuarios/findall`, `POST /usuarios/save`, `PUT /usuarios/update`, `DELETE /usuarios/delete/{id}` |
| Contribuintes | `/contribuintes` com `findall`, `save`, `update`, `{id}`, `delete/{id}` |
| Imóveis | `/imoveis` (+ `GET /imoveis/contribuinte/{id}`) |
| Impostos | `/impostos` |
| Lançamentos | `/lancamentos` (+ `GET /lancamentos/imovel/{id}`) |
| Boletos | `/boletos` (+ `GET /boletos/{id}/valor-atualizado`, `GET /boletos/pendentes`, `GET /boletos/lancamento/{id}`, `PATCH /boletos/{id}/status`) |
| Pagamentos | `/pagamentos` (+ `GET /pagamentos/usuario/{id}`, `DELETE /pagamentos/delete/{id}` para estorno) |
| Dashboard | `GET /dashboard/resumo` |

O dashboard consome `GET /dashboard/resumo` apenas para perfis `ADMIN` e `FISCAL` (`totalLancado`, `totalArrecadado`, `totalEmAberto`, `totalVencido` e `boletosPorStatus`). Para `ATENDENTE`, a tela não chama o endpoint e exibe atalhos operacionais, evitando erro 403. Se a API estiver indisponível, o painel exibe dados de demonstração com um aviso, sem quebrar a navegação.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento |
| `npm run build` | Gera a versão de produção em `dist/` |
| `npm run preview` | Prévia local da build de produção |
| `npm run lint` | Executa o oxlint |

## Deploy na Vercel

O projeto é compatível com o deploy automático da Vercel:

1. Importe este repositório na Vercel. O preset **Vite** é detectado automaticamente (`npm run build`, saída `dist`).
2. Configure `VITE_API_URL` em **Settings → Environment Variables** apontando para a API publicada do SGTM.
3. O `vercel.json` já contém o rewrite de SPA, necessário para recarregar rotas como `/contribuintes` sem 404:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

4. Na API, libere a origem da Vercel em `CORS_ALLOWED_ORIGINS`.

## Autor

Desenvolvido por **Eduardo Nascimento Santos** para a Prefeitura Municipal de Central-BA.
