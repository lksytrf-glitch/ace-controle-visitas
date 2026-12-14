import { Router } from 'express';
import crypto from 'crypto';
import pool from '../db.js';
import { exigirLogin } from '../auth.js';

const ENTIDADES = [
  'ImovelCiclo', 'Amostra', 'Imovel', 'Auditoria', 'Procedimento',
  'Ciclo', 'Configuracao', 'DepositoInspecionado', 'Visita', 'Retorno',
];

const r = Router();
r.use(exigirLogin);
r.param('nome', (req, res, next, nome) => {
  if (!ENTIDADES.includes(nome)) return res.status(404).json({ erro: `Entidade desconhecida: ${nome}` });
  next();
});

const novoId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 24);

function casa(dados, consulta = {}) {
  return Object.entries(consulta || {}).every(([campo, cond]) => {
    const v = dados[campo];
    if (cond && typeof cond === 'object' && !Array.isArray(cond)) {
      if ('$in' in cond) return cond.$in.includes(v);
      if ('$ne' in cond) return v !== cond.$ne;
      return true;
    }
    return v === cond;
  });
}

function ordenar(lista, sort) {
  if (!sort) return lista;
  const desc = sort.startsWith('-');
  const campo = desc ? sort.slice(1) : sort;
  return [...lista].sort((a, b) => {
    const x = a[campo] ?? '';
    const y = b[campo] ?? '';
    const comp = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'pt-BR', { numeric: true });
    return desc ? -comp : comp;
  });
}

async function carregarTodos(usuarioId, nome) {
  const [linhas] = await pool.query(
    'SELECT dados FROM registros WHERE usuario_id = ? AND entidade = ?',
    [usuarioId, nome]
  );
  return linhas.map((l) => (typeof l.dados === 'string' ? JSON.parse(l.dados) : l.dados));
}

// Listar / filtrar
r.get('/:nome', async (req, res) => {
  try {
    const consulta = req.query.consulta ? JSON.parse(req.query.consulta) : {};
    const sort = req.query.sort || '-created_date';
    const limite = req.query.limit ? Number(req.query.limit) : undefined;
    let lista = (await carregarTodos(req.usuario.id, req.params.nome)).filter((d) => casa(d, consulta));
    lista = ordenar(lista, sort);
    if (limite) lista = lista.slice(0, limite);
    res.json(lista);
  } catch (e) {
    res.status(500).json({ erro: 'Falha ao consultar.' });
  }
});

// Buscar um registro
r.get('/:nome/:id', async (req, res) => {
  const [linhas] = await pool.query(
    'SELECT dados FROM registros WHERE usuario_id = ? AND entidade = ? AND id = ?',
    [req.usuario.id, req.params.nome, req.params.id]
  );
  if (!linhas.length) return res.status(404).json({ erro: 'Não encontrado.' });
  res.json(typeof linhas[0].dados === 'string' ? JSON.parse(linhas[0].dados) : linhas[0].dados);
});

async function inserir(usuarioId, nome, dadosBase) {
  const agora = new Date().toISOString();
  const reg = { ...dadosBase, id: dadosBase.id || novoId(), created_date: agora, updated_date: agora };
  await pool.query(
    'INSERT INTO registros (id, usuario_id, entidade, dados) VALUES (?, ?, ?, ?)',
    [reg.id, usuarioId, nome, JSON.stringify(reg)]
  );
  return reg;
}

// Criar
r.post('/:nome', async (req, res) => {
  try {
    const reg = await inserir(req.usuario.id, req.params.nome, req.body || {});
    res.status(201).json(reg);
  } catch (e) {
    res.status(500).json({ erro: 'Falha ao criar registro.' });
  }
});

// Criar em lote
r.post('/:nome/lote', async (req, res) => {
  try {
    const lista = Array.isArray(req.body?.lista) ? req.body.lista : [];
    const criados = [];
    for (const item of lista) criados.push(await inserir(req.usuario.id, req.params.nome, item));
    res.status(201).json(criados);
  } catch (e) {
    res.status(500).json({ erro: 'Falha ao criar registros.' });
  }
});

// Atualizar
r.put('/:nome/:id', async (req, res) => {
  const [linhas] = await pool.query(
    'SELECT dados FROM registros WHERE usuario_id = ? AND entidade = ? AND id = ?',
    [req.usuario.id, req.params.nome, req.params.id]
  );
  if (!linhas.length) return res.status(404).json({ erro: 'Não encontrado.' });
  const atual = typeof linhas[0].dados === 'string' ? JSON.parse(linhas[0].dados) : linhas[0].dados;
  const reg = { ...atual, ...req.body, id: req.params.id, updated_date: new Date().toISOString() };
  await pool.query(
    'UPDATE registros SET dados = ? WHERE usuario_id = ? AND entidade = ? AND id = ?',
    [JSON.stringify(reg), req.usuario.id, req.params.nome, req.params.id]
  );
  res.json(reg);
});

// Atualizar vários (consulta + mudança)
r.post('/:nome/atualizar-varios', async (req, res) => {
  const { consulta = {}, mudanca = {} } = req.body || {};
  const set = mudanca.$set || mudanca;
  const todos = await carregarTodos(req.usuario.id, req.params.nome);
  const alvos = todos.filter((d) => casa(d, consulta));
  for (const alvo of alvos) {
    const reg = { ...alvo, ...set, updated_date: new Date().toISOString() };
    await pool.query(
      'UPDATE registros SET dados = ? WHERE usuario_id = ? AND entidade = ? AND id = ?',
      [JSON.stringify(reg), req.usuario.id, req.params.nome, alvo.id]
    );
  }
  res.json({ count: alvos.length });
});

// Excluir um
r.delete('/:nome/:id', async (req, res) => {
  await pool.query(
    'DELETE FROM registros WHERE usuario_id = ? AND entidade = ? AND id = ?',
    [req.usuario.id, req.params.nome, req.params.id]
  );
  res.json({ id: req.params.id });
});

// Excluir vários
r.post('/:nome/excluir-varios', async (req, res) => {
  const { consulta = {} } = req.body || {};
  const todos = await carregarTodos(req.usuario.id, req.params.nome);
  const alvos = todos.filter((d) => casa(d, consulta));
  for (const alvo of alvos) {
    await pool.query(
      'DELETE FROM registros WHERE usuario_id = ? AND entidade = ? AND id = ?',
      [req.usuario.id, req.params.nome, alvo.id]
    );
  }
  res.json({ count: alvos.length });
});

export default r;
export { ENTIDADES };
