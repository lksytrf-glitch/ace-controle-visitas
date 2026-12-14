# ACE — Controle de Visitas (site próprio)

App para registrar visitas de combate a endemias (imóveis, visitas, depósitos, retornos, ciclos),
agora com **login real** (conta própria por usuário, senha com hash) e pronto para rodar num
servidor próprio (ex.: Hostinger, com domínio próprio).

## Estrutura

- `src/` — frontend React (Vite). Fala com a API em `/api/...`.
- `server/` — backend Node/Express + MySQL. Serve a API e, em produção, também os arquivos
  do frontend já compilados (`dist/`).
- `uploads/` — fotos enviadas (fachada do imóvel e focos de depósito), separadas por usuário.

## Rodando localmente

1. Tenha um MySQL/MariaDB rodando. Crie um banco vazio (ex.: `ace`).
2. `cp server/.env.example server/.env` e preencha com os dados do banco.
3. `npm install`
4. Em um terminal: `npm run dev:server` (API em `http://localhost:4000`)
5. Em outro terminal: `npm run dev` (frontend em `http://localhost:5173`, já configurado para
   encaminhar `/api` e `/uploads` para o servidor acima)

## Publicando na Hostinger

1. Crie o site (hospedagem com suporte a Node.js) e um banco de dados MySQL pelo painel da
   Hostinger. Anote usuário/senha/nome do banco.
2. Aponte o domínio (comprado na Hostinger ou gerenciado pela Cloudflare) para esse site.
3. Configure as variáveis de ambiente do app Node na Hostinger com os valores de
   `server/.env.example` (principalmente `DB_*`, `JWT_SECRET` com um valor novo e aleatório,
   e `NODE_ENV=production`).
4. Rode `npm install && npm run build` (gera `dist/`) e depois `npm start` (o próprio
   `server/index.js` serve a API **e** o frontend compilado na mesma porta).
5. O primeiro acesso ao site mostra a tela de login — crie sua conta normalmente por lá.

## Backup e migração

Dentro do app, em **Configurações → Backup e migração**, dá para baixar um `.json` com todos
os registros da conta logada e importar esse mesmo arquivo depois (substituindo ou mesclando).
Serve tanto para migrar de um servidor para outro quanto para guardar uma cópia de segurança.
