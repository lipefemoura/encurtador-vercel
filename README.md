# Curtinho

Encurtador de links feito para o trabalho de Computação em Nuvem (IFMA): tutorial da plataforma PaaS **Vercel**.

Cole um link longo, receba um link curto (`/abc123` ou um final escolhido) e acompanhe quantos cliques ele recebeu. Os links expiram em 30 dias.

## Como funciona

| Parte | O que é | Onde roda |
|---|---|---|
| `index.html`, `info.html`, `404.html`, `src/` | Páginas estáticas (Vite) | CDN do Vercel |
| `api/links.js` | Cria links e devolve as estatísticas | Vercel Function (Node.js) |
| `api/abrir.js` | Abre um link curto: conta o clique e redireciona | Vercel Function (Node.js) |
| `api/status.js` | Versão, ambiente e região do deploy (rodapé) | Vercel Function (Node.js) |
| `lib/banco.js` | Conexão com o Redis | — |
| Upstash Redis | Guarda os links e os cliques | Serviço externo (Marketplace) |
| `vercel.json` | Região, redirects, rewrites e headers | Configuração da plataforma |

As funções não guardam nada entre uma requisição e outra. Tudo que precisa durar fica no Redis.

### Rotas

| Endereço | O que acontece |
|---|---|
| `/` | Página inicial |
| `/:codigo` | Rewrite para `/api/abrir?codigo=:codigo` (redireciona para o destino) |
| `/info/:codigo` | Rewrite para `info.html` (estatísticas do link) |
| `/novo` | Redirect permanente (308) para `/` |
| qualquer outro | `404.html` |

## Variáveis de ambiente

| Variável | Para quê | Padrão |
|---|---|---|
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Acesso ao Redis (criadas pela integração Upstash) | — |
| `REDIS_PREFIXO` | Separa os dados de cada ambiente no mesmo banco | valor de `VERCEL_ENV` |
| `LIMITE_POR_HORA` | Links que cada IP pode criar por hora | `20` |
| `DIAS_VALIDADE` | Dias até o link expirar | `30` |

Veja `.env.example`. Nenhuma delas tem prefixo `VITE_`, então nenhuma vai para o navegador.

## Rodando na sua máquina

```bash
npm install
npm i -g vercel        # uma vez
vercel link            # liga a pasta ao projeto no Vercel
vercel env pull .env.local
vercel dev             # páginas + funções + rewrites em http://localhost:3000
```

`npm run dev` sobe só as páginas, sem as funções. Sem credenciais do Redis, `vercel dev` usa um banco em memória (só para testar).

## Publicando

1. Importe o repositório no Vercel (o preset **Vite** é detectado sozinho: build `vite build`, saída `dist`).
2. Em **Storage**, crie um banco **Upstash for Redis** na região **São Paulo** e conecte ao projeto (todos os ambientes).
3. Faça um novo deploy. Cada push na `main` vai para Produção; cada push em outra branch gera um Preview.
