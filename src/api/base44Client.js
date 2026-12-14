// Cliente do app contra o servidor próprio (Node/Express + MySQL), com login real.
// Mantém a mesma interface que as páginas já usam (base44.entities.X.filter/create/...,
// base44.auth.me, base44.integrations.Core.UploadPrivateFile) para não precisar mexer
// em cada página — só a implementação por trás mudou do Base44/Claude para a API própria.

export const ENTIDADES = [
  'ImovelCiclo', 'Amostra', 'Imovel', 'Auditoria', 'Procedimento',
  'Ciclo', 'Configuracao', 'DepositoInspecionado', 'Visita', 'Retorno',
];

const BASE = '/api';

async function chamar(caminho, opcoes = {}) {
  const resp = await fetch(`${BASE}${caminho}`, {
    credentials: 'include',
    headers: opcoes.body && !(opcoes.body instanceof FormData) ? { 'Content-Type': 'application/json' } : undefined,
    ...opcoes,
  });
  let corpo = null;
  try { corpo = await resp.json(); } catch { /* sem corpo */ }
  if (!resp.ok) {
    const erro = new Error(corpo?.erro || `Falha na requisição (${resp.status})`);
    erro.status = resp.status;
    throw erro;
  }
  return corpo;
}

// ---------- sessão/login ----------
export const sessao = { usuario: null, carregando: true };
const ouvintesSessao = new Set();
export function aoMudarSessao(f) { ouvintesSessao.add(f); return () => ouvintesSessao.delete(f); }
function avisarSessao() { ouvintesSessao.forEach((f) => f({ ...sessao })); }

export async function registrar({ nome, email, senha }) {
  const { usuario } = await chamar('/auth/registrar', { method: 'POST', body: JSON.stringify({ nome, email, senha }) });
  sessao.usuario = usuario;
  avisarSessao();
  return usuario;
}

export async function login({ email, senha }) {
  const { usuario } = await chamar('/auth/login', { method: 'POST', body: JSON.stringify({ email, senha }) });
  sessao.usuario = usuario;
  avisarSessao();
  return usuario;
}

export async function sair() {
  await chamar('/auth/logout', { method: 'POST' }).catch(() => {});
  sessao.usuario = null;
  avisarSessao();
}

export async function iniciar() {
  sessao.carregando = true;
  avisarSessao();
  try {
    const { usuario } = await chamar('/auth/eu');
    sessao.usuario = usuario;
  } catch {
    sessao.usuario = null;
  }
  sessao.carregando = false;
  avisarSessao();
}

// Mantido por compatibilidade com o indicador de sincronização da interface:
// agora os dados sempre vêm do servidor, então o "modo" reflete se a sessão está ativa.
export const estadoSync = { modo: 'nuvem', pendentes: 0, erro: '' };
export function aoMudarSync(f) { f({ ...estadoSync }); return () => {}; }

// ---------- entidades ----------
function entidade(nome) {
  const qs = (obj) => {
    const p = new URLSearchParams();
    Object.entries(obj || {}).forEach(([k, v]) => { if (v !== undefined) p.set(k, typeof v === 'string' ? v : JSON.stringify(v)); });
    const s = p.toString();
    return s ? `?${s}` : '';
  };
  return {
    async list(sort, limit) {
      return chamar(`/entidades/${nome}${qs({ sort, limit })}`);
    },
    async filter(consulta = {}, opts, limite) {
      const sort = typeof opts === 'string' ? opts : opts?.sort;
      const limit = typeof opts === 'string' ? limite : opts?.limit;
      return chamar(`/entidades/${nome}${qs({ consulta, sort, limit })}`);
    },
    async get(id) {
      return chamar(`/entidades/${nome}/${id}`);
    },
    async create(dados) {
      return chamar(`/entidades/${nome}`, { method: 'POST', body: JSON.stringify(dados || {}) });
    },
    async bulkCreate(lista = []) {
      return chamar(`/entidades/${nome}/lote`, { method: 'POST', body: JSON.stringify({ lista }) });
    },
    async update(id, dados) {
      return chamar(`/entidades/${nome}/${id}`, { method: 'PUT', body: JSON.stringify(dados || {}) });
    },
    async updateMany(consulta, mudanca) {
      return chamar(`/entidades/${nome}/atualizar-varios`, { method: 'POST', body: JSON.stringify({ consulta, mudanca }) });
    },
    async delete(id) {
      return chamar(`/entidades/${nome}/${id}`, { method: 'DELETE' });
    },
    async deleteMany(consulta) {
      return chamar(`/entidades/${nome}/excluir-varios`, { method: 'POST', body: JSON.stringify({ consulta }) });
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
        const formulario = new FormData();
        formulario.append('arquivo', blob, 'foto.jpg');
        const resp = await fetch(`${BASE}/arquivos`, { method: 'POST', credentials: 'include', body: formulario });
        const corpo = await resp.json();
        if (!resp.ok) throw new Error(corpo?.erro || 'Falha ao enviar a foto.');
        return { file_uri: corpo.file_uri };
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
  let total = 0;
  for (const e of ENTIDADES) {
    const lista = Array.isArray(dump?.[e]) ? dump[e] : [];
    if (substituir) await entidade(e).deleteMany({});
    if (lista.length) await entidade(e).bulkCreate(lista.map(({ id, created_date, updated_date, ...resto }) => resto));
    total += lista.length;
  }
  return total;
}
