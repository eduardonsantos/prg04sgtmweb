# SGTM · Sistema de Gerenciamento de Tributos Municipais

Front-end React do **SGTM**, o Sistema de Gerenciamento de Tributos Municipais da **Prefeitura Municipal de Central-BA**. O foco do sistema é a administração do **IPTU** (Imposto Predial e Territorial Urbano), reunindo cadastros, lançamentos, boletos, pagamentos e indicadores em um único ambiente.

Este repositório é a camada de apresentação (React + Vite). A regra de negócio fica na API REST do SGTM, consumida via HTTP/JSON.

## Acesso para avaliação

| Item | Endereço / Valor |
| --- | --- |
| Aplicação em produção | https://prg04sgtmweb.vercel.app |
| Usuário de avaliação | `gerente.tributos` |
| Senha de avaliação | `Gerente2025` |
| Repositório do back-end | https://github.com/eduardonsantos/prg04sgtm-backend |

> **Atenção ao primeiro acesso:** a API está hospedada no plano gratuito do Render, que suspende o serviço após um período sem uso. A primeira requisição (login ou carregamento do painel) pode levar **até cerca de 1 minuto**. Se a tela ficar em "Carregando...", aguarde e tente novamente; as requisições seguintes são rápidas.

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
- **Leaflet** (Mapa Cadastral interativo com camadas de Ruas e Satélite)
- **QR Code PIX** (padrão EMVCo) e geração de PDF para documentos
- **JavaScript + JSX + CSS** puro (tokens, CSS global e CSS por feature)
- **API REST** do SGTM (Spring Boot + PostgreSQL) em repositório separado

## Como rodar localmente

Pré-requisitos: [Node.js](https://nodejs.org) em versão LTS e a API do SGTM em execução (local ou publicada). **O front-end não funciona sem a API**: não há modo demonstração.

```bash
# clone o repositório
git clone https://github.com/eduardonsantos/prg04sgtmweb.git
cd prg04sgtmweb

# instale as dependências
npm install

# configure a URL da API
cp .env.example .env.local

# suba o servidor de desenvolvimento
npm run dev
```

Abra o endereço exibido no terminal (normalmente `http://localhost:5173`).

### Variáveis de ambiente

| Variável | Padrão no código | Descrição |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:8080` | URL base da API do SGTM. **Obrigatória em produção:** sem ela o build passa, mas todas as requisições apontam para `localhost` e falham. Configure na Vercel. |

O arquivo `.env.local` não é versionado. Use `.env.example` como referência. Após alterar uma variável na Vercel, é necessário um novo deploy.

## Arquitetura

O projeto segue **Package by Feature + Infrastructure**:

- `src/features/<dominio>/` - tudo de um domínio de negócio (páginas, componentes, serviços e estilos próprios).
- `src/infrastructure/` - o que é compartilhado por todo o sistema: cliente HTTP, autenticação, layout, componentes reutilizáveis, tokens e utilitários.

Estrutura resumida (os principais diretórios; cada pasta contém mais arquivos do que os listados):

```
prg04sgtmweb/
├── src/
│   ├── app.jsx                      # Rotas da aplicação
│   ├── main.jsx                     # Entrada (Router + Auth + estilos)
│   ├── assets/                      # Brasão oficial de Central-BA
│   ├── componentes/
│   │   └── mapa-interativo.jsx      # Mapa Leaflet reutilizável (ruas e satélite)
│   ├── features/
│   │   ├── autenticacao/            # Login
│   │   ├── dashboard/               # Painel geral, indicadores e gráficos
│   │   ├── usuarios/                # Gestão de usuários (somente ADMIN)
│   │   ├── contribuintes/           # Cadastro, imóveis vinculados e extrato financeiro
│   │   ├── imoveis/                 # Cadastro imobiliário e valor venal
│   │   ├── impostos/                # Parametrização de tributos por exercício
│   │   ├── lancamentos/             # Lançamento e parcelamento
│   │   ├── boletos/                 # Consulta, DAM, PIX e CND
│   │   ├── pagamentos/              # Baixa e estorno
│   │   └── mapa-cadastral/          # Mapa georreferenciado
│   └── infrastructure/
│       ├── api/                     # cliente-http.js e resposta-api.js
│       ├── auth/                    # contexto, sessão, perfis e rota protegida
│       ├── components/              # modal, tabela, selo, acesso negado, etc.
│       ├── layout/                  # layout principal e menu
│       ├── styles/                  # tokens.css e global.css
│       └── utils/                   # cálculo, datas, formatadores, CSV, código de barras
├── .env.example
├── index.html
├── package.json
├── vercel.json
└── vite.config.js
```

Cada feature de cadastro segue o mesmo desenho: `pages/` (tela), `services/` (chamadas à API) e, quando necessário, `components/` e `styles/`.

### Nomenclatura (kebab-case)

Todo diretório e arquivo criado em `src/` usa **minúsculas com hífen**, sem acentos e sem `camelCase`:

- ✅ `gerenciar-contribuintes.jsx`, `cliente-http.js`, `contexto-autenticacao.jsx`, `pagina-modulo.css`
- ❌ `GerenciarContribuintes.jsx`, `clienteHttp.js`, `contextoAutenticacao.jsx`

Dentro dos arquivos:

- Componentes e páginas React exportados usam **PascalCase** (`Login`, `PainelGeral`, `LayoutPrincipal`).
- Hooks seguem o padrão `useAlgumaCoisa` (`useAutenticacao`).
- Funções de serviço usam **camelCase** (`listarContribuintes`, `obterValorAtualizado`).

## Rotas e perfis

As rotas autenticadas ficam dentro de `LayoutPrincipal`. A proteção funciona em duas camadas:

1. **Guarda de rota (`RotaProtegida`):** visitantes sem sessão vão para `/login`. A rota `/usuarios` exige perfil `ADMIN`; quem acessa essa URL manualmente com outro perfil vê a tela de acesso negado.
2. **Ocultação de ações na interface:** nas demais telas, botões e ações restritas (por exemplo, estorno, edição de tributos e lançamentos) ficam ocultos conforme o perfil da sessão. O menu de navegação também é filtrado pelo perfil.

> **Importante:** a segurança efetiva é responsabilidade do **back-end**, que valida o token JWT e o perfil em cada requisição e responde `401`/`403`. A ocultação no front-end é apenas reforço de usabilidade.

| Rota | Tela | Acesso no front-end |
| --- | --- | --- |
| `/login` | Login | Público |
| `/` | Painel geral (dashboard) | Todos autenticados |
| `/contribuintes` | Contribuintes e extrato financeiro | Todos autenticados |
| `/imoveis` | Imóveis | Todos autenticados |
| `/impostos` | Impostos | Todos autenticados (ações restritas ocultas por perfil) |
| `/lancamentos` | Lançamentos | Todos autenticados (ações restritas ocultas por perfil) |
| `/boletos` | Boletos, DAM e CND | Todos autenticados |
| `/pagamentos` | Pagamentos | Todos autenticados (estorno oculto por perfil) |
| `/mapa-cadastral` | Mapa Cadastral | Todos autenticados |
| `/usuarios` | Usuários | Somente `ADMIN` |

Perfis do sistema (definidos no back-end):

- **ADMIN**: acesso irrestrito, incluindo a área de usuários.
- **GERENTE**: gestão de tributos, lançamentos, boletos, pagamentos e cadastros.
- **FISCAL**: cadastros, lançamentos, boletos e estornos; consulta de impostos.
- **ATENDENTE**: contribuintes, imóveis e baixa de pagamentos; demais telas somente leitura.

### Recuperação de senha

Não há recuperação pública de senha por e-mail, por decisão de segurança (evita enumeração de usuários). A redefinição é feita presencialmente por um `ADMIN` na tela de Usuários, e o servidor altera a senha provisória em seguida.

## Autenticação e cliente HTTP

- `contexto-autenticacao.jsx` gerencia a sessão `{ token, nome, perfil }` no `localStorage`, sob a chave `sgtm_sessao`, e expõe `entrar` e `sair`. A expiração do JWT é verificada no cliente. O hook `useAutenticacao` fica em `use-autenticacao.js`.
- `rota-protegida.jsx` redireciona visitantes para `/login` e bloqueia perfis sem permissão com a tela de acesso restrito.
- `cliente-http.js` encapsula o `fetch`, usa `import.meta.env.VITE_API_URL || 'http://localhost:8080'`, envia `Authorization: Bearer <token>`, limpa a sessão e redireciona para `/login` em `401`, e lança `Error` com `dados.message` + a lista formatada de `dados.camposInvalidos` quando houver erro de validação.
- Os services normalizam respostas paginadas do Spring (`content`) para arrays.
- O token fica em `localStorage`, padrão comum em SPAs. É uma escolha consciente de simplicidade; o risco associado (XSS) é mitigado pela ausência de HTML injetado e pela expiração do token.

## Integração com a API

Os serviços de cada feature apontam para os recursos do back-end do SGTM. A tabela abaixo resume os módulos; a lista oficial de rotas, com os perfis exigidos, está no README do repositório do back-end.

| Módulo | Endpoints principais |
| --- | --- |
| Autenticação | `POST /usuarios/login` |
| Usuários | `GET /usuarios/findall`, `POST /usuarios/save`, `PUT /usuarios/update`, `DELETE /usuarios/delete/{id}` |
| Contribuintes | `/contribuintes` com `findall`, `save`, `update`, `{id}`, `delete/{id}` |
| Imóveis | `/imoveis` (+ `GET /imoveis/contribuinte/{id}`) |
| Impostos | `/impostos` com `findall`, `save`, `update`, `delete/{id}` |
| Lançamentos | `/lancamentos` com `findall`, `imovel/{id}`, `save`, `update`, `delete/{id}` |
| Boletos | `/boletos` com `findall`, `pendentes`, `lancamento/{id}`, `{id}/valor-atualizado`, `PATCH {id}/status`, `delete/{id}` |
| Pagamentos | `/pagamentos` com `findall`, `usuario/{id}`, `save`, `delete/{id}` (estorno) |
| Dashboard | `GET /dashboard/resumo` |
| Mapa Cadastral | Leaflet com classificação fiscal dos imóveis georreferenciados e demarcação de terrenos |

O dashboard consome `GET /dashboard/resumo` apenas para perfis com permissão de visão gerencial (`totalLancado`, `totalArrecadado`, `totalEmAberto`, `totalVencido` e `boletosPorStatus`). Para perfis operacionais, a tela não chama o endpoint e exibe atalhos, evitando erro 403.

O pagamento de boleto envia apenas `boletoId`, `valorPago` e `dataPagamento` em `POST /pagamentos/save`. O operador é identificado pelo token JWT, nunca por `usuarioId` no payload.

O Mapa Cadastral exibe os imóveis georreferenciados com pinos coloridos conforme a situação fiscal (Adimplente, Pendente, Inadimplente ou Sem Lançamento), alternância entre Mapa de Ruas (OpenStreetMap) e Satélite (Esri World Imagery), além de demarcação por clique ou GPS no cadastro/edição do imóvel.

### Limites conhecidos

- **Listagens:** as telas carregam até **200 registros** por consulta (`size=200`), e busca e filtros são feitos no cliente. Quando há mais registros que o limite, a interface avisa com "Exibindo X de Y registros". Paginação e filtros no servidor estão previstos como evolução.
- **Cold start da API:** não há timeout nem nova tentativa automática nas requisições; veja o aviso na seção "Acesso para avaliação".
- **Cálculo de valor venal:** a prévia exibida no cadastro usa valores por m² definidos em `src/infrastructure/utils/calculo-tributario.js`. O valor oficial é o calculado e persistido pelo back-end.
- **Testes automatizados:** o projeto ainda não possui testes nem pipeline de CI; a verificação é feita por `npm run lint` e `npm run build`.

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
2. Configure `VITE_API_URL` em **Settings → Environment Variables** apontando para a API publicada do SGTM (por exemplo, `https://SEU-BACKEND.onrender.com`) e faça um novo deploy.
3. O `vercel.json` já contém o rewrite de SPA, necessário para recarregar rotas como `/contribuintes` sem 404:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

4. Na API, libere a origem da Vercel em `CORS_ALLOWED_ORIGINS`.

## Autor

Desenvolvido por **Eduardo Nascimento Santos** para a Prefeitura Municipal de Central-BA.
Disciplina: PRG04 [2026.2].
