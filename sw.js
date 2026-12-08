// אפליקציית השיתוף: מקבלת קבצים/טקסט מתפריט "שיתוף" של אנדרואיד ושומרת אותם בתור, עד שהדף שולח אותם למערכת ומקבל אישור.
const SHARED = 'shared-v1'; // v2

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'POST' || !url.pathname.endsWith('/share')) return;
  event.respondWith((async () => {
    const fd = await event.request.formData();
    const files = fd.getAll('files').filter((f) => f && typeof f === 'object' && f.size > 0);
    const text = ['title', 'text', 'url'].map((k) => fd.get(k)).filter(Boolean).join('\n');
    const cache = await caches.open(SHARED);
    const id = Date.now();
    const item = { id, text, files: files.map((f, i) => ({ key: `f-${id}-${i}`, name: f.name || `קובץ-${i + 1}`, type: f.type || 'application/octet-stream' })) };
    await Promise.all(files.map((f, i) => cache.put(item.files[i].key, new Response(f, { headers: { 'Content-Type': item.files[i].type } }))));
    const prev = await cache.match('queue');
    const queue = prev ? await prev.json() : [];
    queue.push(item);
    await cache.put('queue', new Response(JSON.stringify(queue)));
    return Response.redirect('./?shared=1', 303);
  })());
});
