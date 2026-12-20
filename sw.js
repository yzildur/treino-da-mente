/* Faz o Treino da Mente funcionar sem internet depois da primeira abertura.
   Com internet, busca a versão mais nova e atualiza a cópia guardada.
   Sem internet (ou se a rede demorar mais de 4 segundos), usa a cópia. */
const CAIXA = 'treino-da-mente';
const PAGINA = new URL('./', self.location).href;
const ARQUIVOS = [PAGINA, 'icone.png', 'manifest.webmanifest'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CAIXA).then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'reload' })))));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

async function busca(chave) {
  const r = await fetch(chave, { cache: 'no-cache' });
  if (r.ok && !r.redirected) await (await caches.open(CAIXA)).put(chave, r.clone());
  return r;
}
async function responde(chave, rede) {
  const guardada = await caches.match(chave);
  if (!guardada) return rede;
  const espera = new Promise(f => setTimeout(() => f(guardada), 4000));
  return Promise.race([rede.then(r => r.ok ? r : guardada, () => guardada), espera]);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  const chave = e.request.mode === 'navigate' ? PAGINA : u.href;
  const rede = busca(chave);
  e.waitUntil(rede.catch(() => {}));
  e.respondWith(responde(chave, rede));
});
