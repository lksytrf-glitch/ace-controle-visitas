// Service Worker do app ACE — Controle de Visitas.
// Objetivo: depois que o app abrir pelo menos uma vez com internet, ele continua abrindo
// (a "casca" do app: HTML/CSS/JS/ícones) mesmo sem conexão. Os dados em si (API) continuam
// sendo tratados pelo próprio app (veja src/api/base44Client.js), que grava tudo localmente
// e sincroniza depois — este arquivo só cuida de o app conseguir ABRIR offline.

const CACHE = 'ace-shell-v1';

self.addEventListener('install', (evento) => {
  self.skipWaiting();
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    (async () => {
      const nomes = await caches.keys();
      await Promise.all(nomes.filter((n) => n !== CACHE).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (evento) => {
  const { request } = evento;
  if (request.method !== 'GET') return; // nunca intercepta POST/PUT/DELETE (fica por conta da rede/fila do app)

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // só cuida de arquivos do próprio app
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/uploads/')) return; // API/fotos: sempre rede

  // Navegação (abrir/recarregar uma tela do app): tenta a rede; sem rede, serve a casca salva.
  if (request.mode === 'navigate') {
    evento.respondWith(
      (async () => {
        try {
          const resposta = await fetch(request);
          const cache = await caches.open(CACHE);
          cache.put('/index.html', resposta.clone());
          return resposta;
        } catch {
          const cache = await caches.open(CACHE);
          return (await cache.match('/index.html')) || Response.error();
        }
      })(),
    );
    return;
  }

  // Demais arquivos estáticos (JS, CSS, ícones, fontes): usa a cópia salva na hora, e atualiza
  // em segundo plano para a próxima vez.
  evento.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const emCache = await cache.match(request);
      const buscaRede = fetch(request)
        .then((resposta) => {
          if (resposta.ok) cache.put(request, resposta.clone());
          return resposta;
        })
        .catch(() => null);
      return emCache || (await buscaRede) || Response.error();
    })(),
  );
});
