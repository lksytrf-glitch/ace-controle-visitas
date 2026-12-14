// Armazenamento local (IndexedDB) usado para o app funcionar sem internet:
// - "registros": última cópia conhecida de cada registro (para leitura quando estiver offline).
// - "fila": alterações feitas offline, na ordem em que aconteceram, aguardando envio ao servidor.
// - "arquivos": fotos tiradas offline (ainda como arquivo), aguardando upload.
// - "kv": pequenos valores avulsos (ex.: sessão do usuário em cache).

const NOME_BANCO = 'ace_offline';
const VERSAO = 1;

let dbPromise;

function abrir() {
  return new Promise((resolve, reject) => {
    const pedido = indexedDB.open(NOME_BANCO, VERSAO);
    pedido.onupgradeneeded = () => {
      const db = pedido.result;
      if (!db.objectStoreNames.contains('registros')) db.createObjectStore('registros', { keyPath: 'chave' });
      if (!db.objectStoreNames.contains('fila')) db.createObjectStore('fila', { keyPath: 'seq', autoIncrement: true });
      if (!db.objectStoreNames.contains('arquivos')) db.createObjectStore('arquivos', { keyPath: 'chave' });
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv', { keyPath: 'chave' });
    };
    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => reject(pedido.error);
  });
}

function obterDb() {
  if (!dbPromise) dbPromise = abrir();
  return dbPromise;
}

function aguardar(pedido) {
  return new Promise((resolve, reject) => {
    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => reject(pedido.error);
  });
}

async function loja(nome, modo) {
  const db = await obterDb();
  return db.transaction(nome, modo).objectStore(nome);
}

export const chaveRegistro = (usuarioId, entidade, id) => `${usuarioId}:${entidade}:${id}`;

export async function registroSalvar(reg) {
  const s = await loja('registros', 'readwrite');
  await aguardar(s.put(reg));
}

export async function registroApagar(chave) {
  const s = await loja('registros', 'readwrite');
  await aguardar(s.delete(chave));
}

export async function registrosListar(usuarioId, entidade) {
  const s = await loja('registros', 'readonly');
  const todos = await aguardar(s.getAll());
  return todos.filter((r) => r.usuarioId === usuarioId && r.entidade === entidade).map((r) => r.dados);
}

export async function registroBuscar(usuarioId, entidade, id) {
  const s = await loja('registros', 'readonly');
  const r = await aguardar(s.get(chaveRegistro(usuarioId, entidade, id)));
  return r?.dados || null;
}

export async function filaAdicionar(op) {
  const s = await loja('fila', 'readwrite');
  return aguardar(s.add({ ...op, criado_em: Date.now() }));
}

export async function filaAtualizar(seq, op) {
  const s = await loja('fila', 'readwrite');
  await aguardar(s.put({ ...op, seq }));
}

export async function filaListar() {
  const s = await loja('fila', 'readonly');
  const todas = await aguardar(s.getAll());
  return todas.sort((a, b) => a.seq - b.seq);
}

export async function filaRemover(seq) {
  const s = await loja('fila', 'readwrite');
  await aguardar(s.delete(seq));
}

export async function filaContar(usuarioId) {
  const todas = await filaListar();
  return usuarioId ? todas.filter((o) => o.usuarioId === usuarioId).length : todas.length;
}

export async function arquivoSalvar(chave, blob) {
  const s = await loja('arquivos', 'readwrite');
  await aguardar(s.put({ chave, blob }));
}

export async function arquivoBuscar(chave) {
  const s = await loja('arquivos', 'readonly');
  return aguardar(s.get(chave));
}

export async function arquivoApagar(chave) {
  const s = await loja('arquivos', 'readwrite');
  await aguardar(s.delete(chave));
}

export async function kvGet(chave) {
  const s = await loja('kv', 'readonly');
  const r = await aguardar(s.get(chave));
  return r?.valor;
}

export async function kvSet(chave, valor) {
  const s = await loja('kv', 'readwrite');
  await aguardar(s.put({ chave, valor }));
}

export async function kvApagar(chave) {
  const s = await loja('kv', 'readwrite');
  await aguardar(s.delete(chave));
}
