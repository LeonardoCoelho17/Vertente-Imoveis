// Abre a pasta dist/ em http://localhost:8080, imitando a hospedagem.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
const dist = path.resolve(import.meta.dirname, '../dist');
const tipos = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', xml: 'application/xml', txt: 'text/plain' };
http.createServer(async (req, res) => {
  let p; try { p = path.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)); } catch { p = '/404'; }
  for (const c of p.endsWith('/') ? [p + 'index.html'] : [p, p + '.html', p + '/index.html']) {
    try { const b = await readFile(path.join(dist, c)); res.writeHead(200, { 'Content-Type': tipos[c.split('.').pop()] || 'application/octet-stream' }); return res.end(b); } catch { /* tenta o próximo */ }
  }
  res.writeHead(404, { 'Content-Type': tipos.html }); res.end(await readFile(path.join(dist, '404.html')));
}).listen(process.env.PORT || 8080, '127.0.0.1', () => console.log(`http://localhost:${process.env.PORT || 8080}`));
