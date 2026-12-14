// Cliente do app contra o servidor próprio (Cloudflare Worker / Node+Express), com login real
// e suporte a trabalhar SEM INTERNET: toda criação/edição/exclusão é gravada primeiro no
// próprio aparelho (IndexedDB) e só depois enviada ao servidor, numa fila, assim que a conexão
// permitir. Mantém a mesma interface que as páginas já usam (base44.entities.X.filter/create/...,
// base44.auth.me, base44.integrations.Core.UploadPrivateFile) — só a implementação por trás mudou.
//
// Resolução de conflito: se a mesma informação for alterada em dois aparelhos/momentos diferentes
// antes de sincronizar, vale a alteração mais recente (a mais antiga é sobrescrita).

import { casa, ordenar } from '@/lib/consulta';
import {
  chaveRegistro, registroSalvar, registroApagar, registrosListar, registroBuscar,
  filaAdicionar, filaAtualizar, filaListar, filaRemover, filaContar,
  arquivoSalvar, arquivoBuscar, arquivoApagar,
} from '@/lib/offlineDb';

export const ENTIDADES = [
  'ImovelCiclo', 'Amostra', 'Imovel', 'Auditoria', 'Procedimento',
  'Ciclo', 'Configuracao', 'DepositoInspecionado', 'Visita', 'Retorno',
];

const BASE = '/api';
const CHAVE_SESSAO_CACHE = 'ace_sessao_cache_v1';

function erroDeRede(e) {
  return !e || typeof e.status !== 'number';
}

// "Lembra" que está sem conexão assim que a primeira chamada falhar por rede, em vez de deixar
// cada chamada seguinte (dentro do mesmo salvamento) esperar de novo até dar erro — isso evitava
// que salvar algo com vários passos (ex.: uma visita inteira) demorasse muito até cair pro modo
// offline. O navegador também avisa diretamente quando a conexão cai ou volta.
let provavelOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
function marcarOffline() {
  provavelOffline = true;
  estadoSync.online = false;
  avisarSync();
}
function marcarOnline() {
  provavelOffline = false;
  estadoSync.online = true;
  avisarSync();
}
function estaOffline() { return provavelOffline; }
if (typeof window !== 'undefined') {
  window.addEventListener('online', marcarOnline);
  window.addEventListener('offline', marcarOffline);
}

const TEMPO_LIMITE_REDE_MS = 5000;

// Faz um fetch com tempo-limite: numa conexão ruim ou instável, uma requisição pode ficar
// "pendurada" por dezenas de segundos antes do navegador desistir sozinho. Sem isso, salvar algo
// com sinal fraco travaria a tela em vez de cair rápido para o modo offline (gravar no aparelho).
async function buscarComTempoLimite(url, opcoes) {
  const controlador = new AbortController();
  const limite = setTimeout(() => controlador.abort(), TEMPO_LIMITE_REDE_MS);
  try {
    return await fetch(url, { ...opcoes, signal: controlador.signal });
  } finally {
    clearTimeout(limite);
  }
}

async function chamar(caminho, opcoes = {}) {
  let resp;
  try {
    resp = await buscarComTempoLimite(`${BASE}${caminho}`, {
      credentials: 'include',
      headers: opcoes.body && !(opcoes.body instanceof FormData) ? { 'Content-Type': 'application/json' } : undefined,
      ...opcoes,
    });
  } catch {
    marcarOffline();
    throw new Error('Sem conexão com a internet.');
  }
  marcarOnline();
  let corpo = null;
  try { corpo = await resp.json(); } catch { /* sem corpo */ }
  if (!resp.ok) {
    const erro = new Error(corpo?.erro || `Falha na requisição (${resp.status})`);
    erro.status = resp.status;
    throw erro;
  }
  return corpo;
}

function novoIdLocal() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// ---------- sessão/login ----------
export const sessao = { usuario: null, carregando: true };
const ouvintesSessao = new Set();
export function aoMudarSessao(f) { ouvintesSessao.add(f); return () => ouvintesSessao.delete(f); }
function avisarSessao() { ouvintesSessao.forEach((f) => f({ ...sessao })); }

function cachearSessao(usuario) {
  try { localStorage.setItem(CHAVE_SESSAO_CACHE, JSON.stringify(usuario)); } catch { /* ignora */ }
}
function sessaoEmCache() {
  try { return JSON.parse(localStorage.getItem(CHAVE_SESSAO_CACHE) || 'null'); } catch { return null; }
}

export async function registrar({ nome, email, senha }) {
  const { usuario } = await chamar('/auth/registrar', { method: 'POST', body: JSON.stringify({ nome, email, senha }) });
  sessao.usuario = usuario;
  cachearSessao(usuario);
  avisarSessao();
  return usuario;
}

export async function login({ email, senha }) {
  const { usuario } = await chamar('/auth/login', { method: 'POST', body: JSON.stringify({ email, senha }) });
  sessao.usuario = usuario;
  cachearSessao(usuario);
  avisarSessao();
  return usuario;
}

export async function sair() {
  await chamar('/auth/logout', { method: 'POST' }).catch(() => {});
  sessao.usuario = null;
  try { localStorage.removeItem(CHAVE_SESSAO_CACHE); } catch { /* ignora */ }
  avisarSessao();
}

export async function iniciar() {
  sessao.carregando = true;
  avisarSessao();
  try {
    const { usuario } = await chamar('/auth/eu');
    sessao.usuario = usuario;
    cachearSessao(usuario);
  } catch (e) {
    if (erroDeRede(e)) {
      // Sem internet: mantém a última sessão conhecida neste aparelho, em vez de deslogar.
      sessao.usuario = sessaoEmCache();
    } else {
      sessao.usuario = null;
    }
  }
  sessao.carregando = false;
  avisarSessao();
  atualizarEstadoPendentes();
  tentarEsvaziarFila();
  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => tentarEsvaziarFila());
  }
}

// ---------- indicador de sincronização (usado pelo StatusSync.jsx) ----------
export const estadoSync = {
  modo: 'nuvem',
  pendentes: 0,
  erro: '',
  online: typeof navigator === 'undefined' || navigator.onLine !== false,
};
const ouvintesSync = new Set();
export function aoMudarSync(f) { ouvintesSync.add(f); f({ ...estadoSync }); return () => ouvintesSync.delete(f); }
function avisarSync() { ouvintesSync.forEach((f) => f({ ...estadoSync })); }

async function atualizarEstadoPendentes() {
  estadoSync.pendentes = await filaContar(sessao.usuario?.id);
  avisarSync();
}

// ---------- fila de sincronização ----------
function aplicarOpNaLista(lista, op) {
  if (op.tipo === 'create') {
    return lista.some((r) => r.id === op.dados.id) ? lista : [...lista, op.dados];
  }
  if (op.tipo === 'bulkCreate') {
    const idsExistentes = new Set(lista.map((r) => r.id));
    return [...lista, ...op.lista.filter((d) => !idsExistentes.has(d.id))];
  }
  if (op.tipo === 'update') {
    return lista.map((r) => (r.id === op.id ? { ...r, ...op.mudanca, id: op.id } : r));
  }
  if (op.tipo === 'delete') {
    return lista.filter((r) => r.id !== op.id);
  }
  if (op.tipo === 'deleteMany') {
    return lista.filter((r) => !casa(r, op.consulta));
  }
  if (op.tipo === 'updateMany') {
    return lista.map((r) => (casa(r, op.consulta) ? { ...r, ...op.mudanca } : r));
  }
  return lista;
}

async function aplicarFilaNaLista(usuarioId, nome, listaBase) {
  const fila = (await filaListar()).filter((o) => o.usuarioId === usuarioId && o.entidade === nome);
  return fila.reduce(aplicarOpNaLista, listaBase);
}

// Converte uma string "data:image/..." (foto tirada offline) numa URL de arquivo de verdade no
// servidor, enviando o arquivo que ficou guardado no aparelho. Percorre o objeto inteiro porque a
// foto pode estar em qualquer campo (foto_fachada, fotos_foco, encaminhamento_foto, etc.).
async function substituirFotosPendentes(valor) {
  if (typeof valor === 'string' && valor.startsWith('data:image/')) {
    const registro = await arquivoBuscar(valor);
    if (!registro) return valor; // já foi trocada antes, ou não é uma foto pendente nossa
    const file_uri = await enviarBlob(registro.blob);
    await arquivoApagar(valor);
    return file_uri;
  }
  if (Array.isArray(valor)) return Promise.all(valor.map(substituirFotosPendentes));
  if (valor && typeof valor === 'object') {
    const entradas = await Promise.all(Object.entries(valor).map(async ([k, v]) => [k, await substituirFotosPendentes(v)]));
    return Object.fromEntries(entradas);
  }
  return valor;
}

async function enviarBlob(blob) {
  const formulario = new FormData();
  formulario.append('arquivo', blob, 'foto.jpg');
  let resp;
  try {
    resp = await buscarComTempoLimite(`${BASE}/arquivos`, { method: 'POST', credentials: 'include', body: formulario });
  } catch {
    throw new Error('Sem conexão com a internet.');
  }
  let corpo = null;
  try { corpo = await resp.json(); } catch { /* sem corpo */ }
  if (!resp.ok) {
    const erro = new Error(corpo?.erro || 'Falha ao enviar foto.');
    erro.status = resp.status;
    throw erro;
  }
  return corpo.file_uri;
}

async function executarOperacaoRemota(op) {
  if (op.tipo === 'create') {
    const dados = await substituirFotosPendentes(op.dados);
    await filaAtualizar(op.seq, { ...op, dados });
    await chamar(`/entidades/${op.entidade}`, { method: 'POST', body: JSON.stringify(dados) });
  } else if (op.tipo === 'bulkCreate') {
    const lista = await substituirFotosPendentes(op.lista);
    await filaAtualizar(op.seq, { ...op, lista });
    await chamar(`/entidades/${op.entidade}/lote`, { method: 'POST', body: JSON.stringify({ lista }) });
  } else if (op.tipo === 'update') {
    const mudanca = await substituirFotosPendentes(op.mudanca);
    await filaAtualizar(op.seq, { ...op, mudanca });
    await chamar(`/entidades/${op.entidade}/${op.id}`, { method: 'PUT', body: JSON.stringify(mudanca) });
  } else if (op.tipo === 'delete') {
    await chamar(`/entidades/${op.entidade}/${op.id}`, { method: 'DELETE' });
  } else if (op.tipo === 'updateMany') {
    await chamar(`/entidades/${op.entidade}/atualizar-varios`, { method: 'POST', body: JSON.stringify({ consulta: op.consulta, mudanca: op.mudanca }) });
  } else if (op.tipo === 'deleteMany') {
    await chamar(`/entidades/${op.entidade}/excluir-varios`, { method: 'POST', body: JSON.stringify({ consulta: op.consulta }) });
  }
}

let sincronizando = false;
export async function tentarEsvaziarFila() {
  if (sincronizando) return;
  if (estaOffline()) { await atualizarEstadoPendentes(); return; }
  sincronizando = true;
  estadoSync.erro = '';
  try {
    for (;;) {
      const usuarioId = sessao.usuario?.id;
      if (!usuarioId) break;
      const fila = (await filaListar()).filter((o) => o.usuarioId === usuarioId);
      if (!fila.length) break;
      const op = fila[0];
      try {
        await executarOperacaoRemota(op);
        await filaRemover(op.seq);
      } catch (e) {
        if (erroDeRede(e)) {
          estadoSync.erro = 'Sem conexão — as alterações serão enviadas quando a internet voltar.';
        } else {
          estadoSync.erro = e.message || 'Não foi possível enviar uma alteração pendente.';
        }
        break;
      }
    }
  } finally {
    sincronizando = false;
    await atualizarEstadoPendentes();
  }
}

// ---------- entidades ----------
function qs(obj) {
  const p = new URLSearchParams();
  Object.entries(obj || {}).forEach(([k, v]) => { if (v !== undefined) p.set(k, typeof v === 'string' ? v : JSON.stringify(v)); });
  const s = p.toString();
  return s ? `?${s}` : '';
}

function entidade(nome) {
  async function listaOffline(consulta, sort, limit) {
    const usuarioId = sessao.usuario?.id;
    if (!usuarioId) return [];
    const base = await registrosListar(usuarioId, nome);
    let lista = await aplicarFilaNaLista(usuarioId, nome, base);
    if (consulta && Object.keys(consulta).length) lista = lista.filter((r) => casa(r, consulta));
    lista = ordenar(lista, sort);
    if (limit) lista = lista.slice(0, limit);
    return lista;
  }

  async function salvarSnapshot(usuarioId, lista) {
    for (const dados of lista) {
      await registroSalvar({ chave: chaveRegistro(usuarioId, nome, dados.id), usuarioId, entidade: nome, id: dados.id, dados });
    }
  }

  async function buscarLista(consulta, sort, limit) {
    const usuarioId = sessao.usuario?.id;
    await tentarEsvaziarFila();
    if (!estaOffline()) {
      try {
        const remota = await chamar(`/entidades/${nome}${qs({ consulta, sort, limit })}`);
        const comFila = await aplicarFilaNaLista(usuarioId, nome, remota);
        if (usuarioId) await salvarSnapshot(usuarioId, comFila);
        const final = consulta && Object.keys(consulta).length ? comFila.filter((r) => casa(r, consulta)) : comFila;
        return limit ? final.slice(0, limit) : final;
      } catch (e) {
        if (!erroDeRede(e)) throw e;
        // sem conexão: cai para a cópia local abaixo
      }
    }
    return listaOffline(consulta, sort, limit);
  }

  return {
    async list(sort, limit) { return buscarLista(undefined, sort, limit); },
    async filter(consulta = {}, opts, limite) {
      const sort = typeof opts === 'string' ? opts : opts?.sort;
      const limit = typeof opts === 'string' ? limite : opts?.limit;
      return buscarLista(consulta, sort, limit);
    },
    async get(id) {
      const usuarioId = sessao.usuario?.id;
      if (!estaOffline()) {
        try {
          const r = await chamar(`/entidades/${nome}/${id}`);
          if (usuarioId) await salvarSnapshot(usuarioId, [r]);
          return r;
        } catch (e) { if (!erroDeRede(e)) throw e; }
      }
      const base = await registroBuscar(usuarioId, nome, id);
      const comFila = await aplicarFilaNaLista(usuarioId, nome, base ? [base] : []);
      return comFila.find((r) => r.id === id) || null;
    },
    async create(dadosEntrada = {}) {
      const usuarioId = sessao.usuario?.id;
      const agora = new Date().toISOString();
      const dados = { created_date: agora, updated_date: agora, ...dadosEntrada, id: dadosEntrada.id || novoIdLocal() };
      await registroSalvar({ chave: chaveRegistro(usuarioId, nome, dados.id), usuarioId, entidade: nome, id: dados.id, dados });
      await filaAdicionar({ tipo: 'create', usuarioId, entidade: nome, id: dados.id, dados });
      await atualizarEstadoPendentes();
      tentarEsvaziarFila();
      return dados;
    },
    async bulkCreate(lista = []) {
      const usuarioId = sessao.usuario?.id;
      const agora = new Date().toISOString();
      const prontos = lista.map((d) => ({ created_date: agora, updated_date: agora, ...d, id: d.id || novoIdLocal() }));
      for (const dados of prontos) {
        await registroSalvar({ chave: chaveRegistro(usuarioId, nome, dados.id), usuarioId, entidade: nome, id: dados.id, dados });
      }
      await filaAdicionar({ tipo: 'bulkCreate', usuarioId, entidade: nome, lista: prontos });
      await atualizarEstadoPendentes();
      tentarEsvaziarFila();
      return prontos;
    },
    async update(id, mudancaEntrada = {}) {
      const usuarioId = sessao.usuario?.id;
      const mudanca = { ...mudancaEntrada, updated_date: new Date().toISOString() };
      const atual = (await registroBuscar(usuarioId, nome, id)) || { id };
      const comFila = await aplicarFilaNaLista(usuarioId, nome, [atual]);
      const base = comFila.find((r) => r.id === id) || atual;
      const novo = { ...base, ...mudanca, id };
      await registroSalvar({ chave: chaveRegistro(usuarioId, nome, id), usuarioId, entidade: nome, id, dados: novo });
      await filaAdicionar({ tipo: 'update', usuarioId, entidade: nome, id, mudanca });
      await atualizarEstadoPendentes();
      tentarEsvaziarFila();
      return novo;
    },
    async updateMany(consulta, mudanca) {
      const usuarioId = sessao.usuario?.id;
      const base = await registrosListar(usuarioId, nome);
      const comFila = await aplicarFilaNaLista(usuarioId, nome, base);
      const afetados = comFila.filter((r) => casa(r, consulta));
      const mudancaCompleta = { ...mudanca, updated_date: new Date().toISOString() };
      for (const r of afetados) {
        const novo = { ...r, ...mudancaCompleta };
        await registroSalvar({ chave: chaveRegistro(usuarioId, nome, r.id), usuarioId, entidade: nome, id: r.id, dados: novo });
      }
      await filaAdicionar({ tipo: 'updateMany', usuarioId, entidade: nome, consulta, mudanca });
      await atualizarEstadoPendentes();
      tentarEsvaziarFila();
      return { atualizados: afetados.length };
    },
    async delete(id) {
      const usuarioId = sessao.usuario?.id;
      await registroApagar(chaveRegistro(usuarioId, nome, id));
      await filaAdicionar({ tipo: 'delete', usuarioId, entidade: nome, id });
      await atualizarEstadoPendentes();
      tentarEsvaziarFila();
    },
    async deleteMany(consulta) {
      const usuarioId = sessao.usuario?.id;
      const base = await registrosListar(usuarioId, nome);
      const comFila = await aplicarFilaNaLista(usuarioId, nome, base);
      const afetados = comFila.filter((r) => casa(r, consulta));
      for (const r of afetados) await registroApagar(chaveRegistro(usuarioId, nome, r.id));
      await filaAdicionar({ tipo: 'deleteMany', usuarioId, entidade: nome, consulta });
      await atualizarEstadoPendentes();
      tentarEsvaziarFila();
      return { excluidos: afetados.length };
    },
  };
}

// ---------- arquivos (fotos) ----------
function reduzirImagem(arquivo, lado = 1280, qualidade = 0.82) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(arquivo);
    img.onload = () => {
      const esc = Math.min(1, lado / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * esc);
      c.height = Math.round(img.height * esc);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('falha ao converter'))), 'image/jpeg', qualidade);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('imagem inválida')); };
    img.src = url;
  });
}

function blobParaDataUri(blob) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(leitor.result);
    leitor.onerror = () => reject(leitor.error);
    leitor.readAsDataURL(blob);
  });
}

export const base44 = {
  entities: new Proxy({}, { get: (_, nome) => entidade(String(nome)) }),
  auth: {
    async me() { return sessao.usuario ? { ...sessao.usuario } : null; },
    async logout() { await sair(); },
  },
  integrations: {
    Core: {
      async UploadPrivateFile({ file }) {
        const blob = await reduzirImagem(file).catch(() => file);
        const semInternet = estaOffline();
        if (!semInternet) {
          try {
            return { file_uri: await enviarBlob(blob) };
          } catch (e) {
            if (!erroDeRede(e)) throw e;
            // caiu a conexão durante o envio: guarda localmente abaixo
          }
        }
        // Sem internet: guarda a foto no aparelho e devolve uma imagem que já funciona na tela
        // (uma "data URI", que é a própria foto, sem precisar de rede para aparecer). Assim que a
        // conexão voltar, a foto de verdade é enviada e o registro é atualizado automaticamente.
        const dataUri = await blobParaDataUri(blob);
        await arquivoSalvar(dataUri, blob);
        return { file_uri: dataUri };
      },
      async CreateFileSignedUrl({ file_uri }) { return { signed_url: file_uri }; },
    },
  },
};

// ---------- backup ----------
export async function exportarTudo() {
  const dump = { app: 'ACE — Controle e Registro de Visitas', versao: 1, gerado_em: new Date().toISOString() };
  for (const e of ENTIDADES) dump[e] = await entidade(e).list();
  return dump;
}

export async function importarTudo(dump, { substituir = false } = {}) {
  if (estaOffline()) {
    throw new Error('É preciso estar online para restaurar um backup.');
  }
  let total = 0;
  for (const e of ENTIDADES) {
    const lista = Array.isArray(dump?.[e]) ? dump[e] : [];
    if (substituir) await entidade(e).deleteMany({});
    if (lista.length) await entidade(e).bulkCreate(lista.map(({ id, created_date, updated_date, ...resto }) => resto));
    total += lista.length;
  }
  return total;
}
