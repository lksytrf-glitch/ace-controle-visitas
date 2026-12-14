# ACE — Controle de Visitas (site próprio)

App para registrar visitas de combate a endemias (imóveis, visitas, depósitos, retornos, ciclos),
com **login real** (conta própria por usuário, senha com hash, dados isolados por conta).

Existem **dois backends prontos** no mesmo repositório — escolha um, conforme onde for hospedar:

| | `server/` (Node/Express + MySQL) | `worker/` (Cloudflare Worker + D1 + R2) |
|---|---|---|
| Onde roda | Hostinger ou qualquer host com Node.js | Cloudflare (Workers + Pages/Assets) |
| Banco | MySQL | D1 (SQLite gerenciado pela Cloudflare) |
| Fotos | Disco (`uploads/`) | R2 (object storage da Cloudflare) |
| Comando de deploy | `npm run build && npm start` | `npm run deploy:cf` |

O frontend (`src/`) é o mesmo para os dois — fala sempre com `/api/...` e `/uploads/...`,
então não importa qual dos dois você publica.

## Estrutura

- `src/` — frontend React (Vite).
- `server/` — backend Node/Express + MySQL (para Hostinger ou outro host Node tradicional).
- `worker/` — backend Cloudflare Worker, usando [Hono](https://hono.dev), banco **D1** e
  armazenamento de fotos em **R2**.
- `migrations/` — schema do banco D1 (Cloudflare).
- `wrangler.toml` — configuração do deploy na Cloudflare.

## Opção A — Cloudflare (Workers + D1 + R2)

1. Crie uma conta na Cloudflare e instale/autentique o Wrangler: `npx wrangler login`.
2. Crie o banco: `npx wrangler d1 create ace` — copie o `database_id` que aparecer e cole em
   `wrangler.toml`, no lugar de `COLOQUE_AQUI_O_ID_DO_BANCO_D1`.
3. Crie o bucket de fotos: `npx wrangler r2 bucket create ace-uploads`.
4. Rode a migração do banco na nuvem: `npm run db:migrate:remote`.
5. Defina o segredo de login (não fica no código): `npx wrangler secret put JWT_SECRET`
   (gere um valor longo e aleatório).
6. Publique: `npm run deploy:cf`. O comando já builda o frontend (`vite build`) e sobe tudo
   (Worker + arquivos estáticos) para a Cloudflare.
7. No painel da Cloudflare, em **Workers & Pages → ace-controle-visitas → Settings → Domains**,
   aponte seu domínio (o mesmo que você comprou/gerencia na Cloudflare).

Para testar localmente antes de publicar: `cp .dev.vars.example .dev.vars`, `npm run
db:migrate:local`, depois `npm run dev:cf` (sobe tudo em `http://localhost:8788`, já com D1 e
R2 simulados localmente).

## Opção B — Hostinger (Node.js + MySQL)

1. Tenha um MySQL/MariaDB rodando. Crie um banco vazio (ex.: `ace`).
2. `cp server/.env.example server/.env` e preencha com os dados do banco.
3. `npm install`
4. Em um terminal: `npm run dev:server` (API em `http://localhost:4000`)
5. Em outro terminal: `npm run dev` (frontend em `http://localhost:5173`, já configurado para
   encaminhar `/api` e `/uploads` para o servidor acima)

### Publicando na Hostinger

1. Crie o site (hospedagem com suporte a Node.js) e um banco de dados MySQL pelo painel da
   Hostinger. Anote usuário/senha/nome do banco.
2. Aponte o domínio para esse site.
3. Configure as variáveis de ambiente do app Node na Hostinger com os valores de
   `server/.env.example` (principalmente `DB_*`, `JWT_SECRET` com um valor novo e aleatório,
   e `NODE_ENV=production`).
4. Rode `npm install && npm run build` (gera `dist/`) e depois `npm start` (o próprio
   `server/index.js` serve a API **e** o frontend compilado na mesma porta).

Em ambas as opções, o primeiro acesso ao site mostra a tela de login — crie sua conta por lá.

## Logo e miniatura ao compartilhar o link

O `index.html` já tem favicon, ícone e as meta tags (`og:image`/`twitter:card`) apontando para
`/og-image.png`. Depois que o domínio estiver no ar, se quiser trocar a imagem é só substituir
`public/og-image.png` (1200×630) e `public/favicon.png`/`apple-touch-icon.png`.

## Backup e migração

Dentro do app, em **Configurações → Backup e migração**, dá para baixar um `.json` com todos
os registros da conta logada e importar esse mesmo arquivo depois (substituindo ou mesclando).
Serve tanto para migrar de um servidor para outro (inclusive entre as duas opções acima) quanto
para guardar uma cópia de segurança.
