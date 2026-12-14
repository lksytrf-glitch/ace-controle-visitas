export const ENTIDADES = [
  'ImovelCiclo', 'Amostra', 'Imovel', 'Auditoria', 'Procedimento',
  'Ciclo', 'Configuracao', 'DepositoInspecionado', 'Visita', 'Retorno',
];

export function novoId() {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 24);
}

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

export async function carregarTodos(db, usuarioId, nome) {
  const { results } = await db
    .prepare('SELECT dados FROM registros WHERE usuario_id = ? AND entidade = ?')
    .bind(usuarioId, nome)
    .all();
  return results.map((l) => JSON.parse(l.dados));
}

export async function buscarUm(db, usuarioId, nome, id) {
  const linha = await db
    .prepare('SELECT dados FROM registros WHERE usuario_id = ? AND entidade = ? AND id = ?')
    .bind(usuarioId, nome, id)
    .first();
  return linha ? JSON.parse(linha.dados) : null;
}

export async function inserir(db, usuarioId, nome, dadosBase) {
  const agora = new Date().toISOString();
  const reg = { ...dadosBase, id: dadosBase.id || novoId(), created_date: agora, updated_date: agora };
  await db
    .prepare('INSERT INTO registros (id, usuario_id, entidade, dados) VALUES (?, ?, ?, ?)')
    .bind(reg.id, usuarioId, nome, JSON.stringify(reg))
    .run();
  return reg;
}

export async function atualizar(db, usuarioId, nome, id, mudanca) {
  const atual = await buscarUm(db, usuarioId, nome, id);
  if (!atual) return null;
  const reg = { ...atual, ...mudanca, id, updated_date: new Date().toISOString() };
  await db
    .prepare('UPDATE registros SET dados = ?, atualizado_em = CURRENT_TIMESTAMP WHERE usuario_id = ? AND entidade = ? AND id = ?')
    .bind(JSON.stringify(reg), usuarioId, nome, id)
    .run();
  return reg;
}

export async function excluir(db, usuarioId, nome, id) {
  await db
    .prepare('DELETE FROM registros WHERE usuario_id = ? AND entidade = ? AND id = ?')
    .bind(usuarioId, nome, id)
    .run();
}

export { casa, ordenar };
