import { Hono } from 'hono';
import { hashSenha, verificarSenha } from './lib/senha.js';
import { assinarToken, definirCookieSessao, limparCookieSessao, exigirLogin } from './lib/auth.js';
import { ENTIDADES, carregarTodos, buscarUm, inserir, atualizar, excluir, casa, ordenar } from './lib/entidades.js';

const app = new Hono();

// ---------- autenticação ----------
const auth = new Hono();

auth.post('/registrar', async (c) => {
  const { nome, email, senha } = await c.req.json().catch(() => ({}));
  if (!nome || !email || !senha) return c.json({ erro: 'Preencha nome, e-mail e senha.' }, 400);
  if (String(senha).length < 6) return c.json({ erro: 'A senha precisa ter ao menos 6 caracteres.' }, 400);
  const db = c.env.DB;
  const emailNormalizado = String(email).trim().toLowerCase();
  const existente = await db.prepare('SELECT id FROM usuarios WHERE email = ?').bind(emailNormalizado).first();
  if (existente) return c.json({ erro: 'Já existe uma conta com este e-mail.' }, 409);
  const hash = await hashSenha(senha);
  const resultado = await db
    .prepare('INSERT INTO usuarios (nome, email, senha_hash) VALUES (?, ?, ?)')
    .bind(String(nome).trim(), emailNormalizado, hash)
    .run();
  const usuario = { id: resultado.meta.last_row_id, nome: String(nome).trim(), email: emailNormalizado };
  definirCookieSessao(c, await assinarToken(usuario, c.env));
  return c.json({ usuario });
});

auth.post('/login', async (c) => {
  const { email, senha } = await c.req.json().catch(() => ({}));
  if (!email || !senha) return c.json({ erro: 'Informe e-mail e senha.' }, 400);
  const db = c.env.DB;
  const emailNormalizado = String(email).trim().toLowerCase();
  const registro = await db.prepare('SELECT * FROM usuarios WHERE email = ?').bind(emailNormalizado).first();
  if (!registro || !(await verificarSenha(senha, registro.senha_hash))) {
    return c.json({ erro: 'E-mail ou senha incorretos.' }, 401);
  }
  const usuario = { id: registro.id, nome: registro.nome, email: registro.email };
  definirCookieSessao(c, await assinarToken(usuario, c.env));
  return c.json({ usuario });
});

auth.post('/logout', (c) => {
  limparCookieSessao(c);
  return c.json({ ok: true });
});

auth.get('/eu', exigirLogin, (c) => c.json({ usuario: c.get('usuario') }));
app.route('/api/auth', auth);

// ---------- entidades ----------
const entidades = new Hono();
entidades.use('*', exigirLogin);
entidades.use('/:nome', async (c, next) => {
  if (!ENTIDADES.includes(c.req.param('nome'))) return c.json({ erro: 'Entidade desconhecida.' }, 404);
  await next();
});
entidades.use('/:nome/*', async (c, next) => {
  if (!ENTIDADES.includes(c.req.param('nome'))) return c.json({ erro: 'Entidade desconhecida.' }, 404);
  await next();
});

entidades.get('/:nome', async (c) => {
  const { nome } = c.req.param();
  const usuarioId = c.get('usuario').id;
  const consultaStr = c.req.query('consulta');
  const consulta = consultaStr ? JSON.parse(consultaStr) : {};
  const sort = c.req.query('sort') || '-created_date';
  const limite = c.req.query('limit') ? Number(c.req.query('limit')) : undefined;
  let lista = (await carregarTodos(c.env.DB, usuarioId, nome)).filter((d) => casa(d, consulta));
  lista = ordenar(lista, sort);
  if (limite) lista = lista.slice(0, limite);
  return c.json(lista);
});

entidades.get('/:nome/:id', async (c) => {
  const { nome, id } = c.req.param();
  const reg = await buscarUm(c.env.DB, c.get('usuario').id, nome, id);
  if (!reg) return c.json({ erro: 'Não encontrado.' }, 404);
  return c.json(reg);
});

entidades.post('/:nome', async (c) => {
  const corpo = await c.req.json().catch(() => ({}));
  const reg = await inserir(c.env.DB, c.get('usuario').id, c.req.param('nome'), corpo || {});
  return c.json(reg, 201);
});

entidades.post('/:nome/lote', async (c) => {
  const { lista = [] } = await c.req.json().catch(() => ({}));
  const usuarioId = c.get('usuario').id;
  const nome = c.req.param('nome');
  const criados = [];
  for (const item of lista) criados.push(await inserir(c.env.DB, usuarioId, nome, item));
  return c.json(criados, 201);
});

entidades.put('/:nome/:id', async (c) => {
  const corpo = await c.req.json().catch(() => ({}));
  const reg = await atualizar(c.env.DB, c.get('usuario').id, c.req.param('nome'), c.req.param('id'), corpo || {});
  if (!reg) return c.json({ erro: 'Não encontrado.' }, 404);
  return c.json(reg);
});

entidades.post('/:nome/atualizar-varios', async (c) => {
  const { consulta = {}, mudanca = {} } = await c.req.json().catch(() => ({}));
  const set = mudanca.$set || mudanca;
  const usuarioId = c.get('usuario').id;
  const nome = c.req.param('nome');
  const todos = (await carregarTodos(c.env.DB, usuarioId, nome)).filter((d) => casa(d, consulta));
  for (const alvo of todos) await atualizar(c.env.DB, usuarioId, nome, alvo.id, set);
  return c.json({ count: todos.length });
});

entidades.delete('/:nome/:id', async (c) => {
  await excluir(c.env.DB, c.get('usuario').id, c.req.param('nome'), c.req.param('id'));
  return c.json({ id: c.req.param('id') });
});

entidades.post('/:nome/excluir-varios', async (c) => {
  const { consulta = {} } = await c.req.json().catch(() => ({}));
  const usuarioId = c.get('usuario').id;
  const nome = c.req.param('nome');
  const alvos = (await carregarTodos(c.env.DB, usuarioId, nome)).filter((d) => casa(d, consulta));
  for (const alvo of alvos) await excluir(c.env.DB, usuarioId, nome, alvo.id);
  return c.json({ count: alvos.length });
});

app.route('/api/entidades', entidades);

// ---------- arquivos (fotos) via R2 ----------
app.post('/api/arquivos', exigirLogin, async (c) => {
  const corpo = await c.req.formData();
  const arquivo = corpo.get('arquivo');
  if (!arquivo || typeof arquivo === 'string') return c.json({ erro: 'Nenhum arquivo enviado.' }, 400);
  if (!arquivo.type?.startsWith('image/')) return c.json({ erro: 'Apenas imagens são aceitas.' }, 400);
  const usuarioId = c.get('usuario').id;
  const chave = `${usuarioId}/${crypto.randomUUID()}.jpg`;
  await c.env.UPLOADS.put(chave, await arquivo.arrayBuffer(), { httpMetadata: { contentType: arquivo.type } });
  return c.json({ file_uri: `/uploads/${chave}` }, 201);
});

// Serve as fotos gravadas no R2. Cada chave é um UUID imprevisível, gerado só no upload
// (mesma política de um CDN de imagens privadas por URL).
app.get('/uploads/*', async (c) => {
  const chave = c.req.path.replace(/^\/uploads\//, '');
  const objeto = await c.env.UPLOADS.get(chave);
  if (!objeto) return c.notFound();
  const cabecalhos = new Headers();
  objeto.writeHttpMetadata(cabecalhos);
  cabecalhos.set('cache-control', 'private, max-age=31536000, immutable');
  return new Response(objeto.body, { headers: cabecalhos });
});

app.notFound((c) => c.json({ erro: 'Rota não encontrada.' }, 404));

export default app;
