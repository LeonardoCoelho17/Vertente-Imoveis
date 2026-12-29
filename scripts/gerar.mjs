// Gera a pasta dist/ (site + painel + arquivo dos portais).
// Na Cloudflare, ou com SUPABASE_URL e SUPABASE_ANON_KEY: site de verdade, lendo o banco.
// Fora disso: modo de teste, com imóveis de exemplo e escondido do Google.
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { paraSite, gerarVrsync } from '../comum/publicacao.js';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(raiz, 'dist');
// Na Cloudflare, usa o banco de banco-publico.json (endereço e chave pública, que qualquer visitante já vê).
const nuvem = process.env.WORKERS_CI || process.env.CF_PAGES;
const padrao = nuvem ? JSON.parse(await readFile(path.join(raiz, 'banco-publico.json'), 'utf8')) : {};
const url = (process.env.SUPABASE_URL || padrao.url || '').replace(/\/+$/, '');
const chave = process.env.SUPABASE_ANON_KEY || padrao.chave || '';
if (!url !== !chave) throw new Error('Preencha SUPABASE_URL e SUPABASE_ANON_KEY juntas.');
const real = !!url;
const avisos = [];

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const js = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, '');
const moeda = (v) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const urlFoto = (id) => `${url}/storage/v1/object/public/${id}`;
const gravar = async (p, t) => { const f = path.join(dist, p); await mkdir(path.dirname(f), { recursive: true }); await writeFile(f, t); };
function trocar(html, de, para) {
  if (typeof de === 'string' ? !html.includes(de) : !de.test(html)) throw new Error(`O modelo da página mudou: não achei ${de}`);
  return html.replace(de, () => para);
}

// Qualquer falha aqui interrompe a geração, e a hospedagem mantém no ar a versão anterior.
async function ler(tabela, ordem) {
  const linhas = [];
  for (;;) {
    const r = await fetch(`${url}/rest/v1/${tabela}?select=*${ordem ? `&order=${ordem}` : ''}&limit=500&offset=${linhas.length}`, { headers: { apikey: chave }, signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error(`O banco respondeu ${r.status} ao ler ${tabela}: ${await r.text()}`);
    const parte = await r.json();
    linhas.push(...parte);
    if (!parte.length || !ordem) return linhas;
  }
}

const linhas = real ? await ler('imoveis_publicos', 'atualizado_em.desc,codigo') : [];
const config = { dominio: 'https://www.vertenteimoveis.com.br', ...(real ? (await ler('config_publica'))[0]?.valor : {}) };
config.dominio = (config.dominio || 'https://www.vertenteimoveis.com.br').replace(/\/+$/, '');
const imoveis = linhas.filter((l) => l.no_site).map((l) => paraSite(l, urlFoto));

await rm(dist, { recursive: true, force: true });
await cp(path.join(raiz, 'site'), dist, { recursive: true });
await cp(path.join(raiz, 'painel'), path.join(dist, 'painel'), { recursive: true });
await cp(path.join(raiz, 'comum'), path.join(dist, 'painel/comum'), { recursive: true });
await mkdir(path.join(dist, 'painel/vendor'), { recursive: true });
await cp(path.join(raiz, 'node_modules/@supabase/supabase-js/dist/umd/supabase.js'), path.join(dist, 'painel/vendor/supabase.js'));
for (const f of ['leaflet-src.esm.js', 'leaflet.css']) await cp(path.join(raiz, 'node_modules/leaflet/dist', f), path.join(dist, 'painel/vendor', f));
await gravar('js/config.js', `window.VERTENTE_CONFIG = ${js(real ? { url, chave } : {})};\n`);
if (real) await gravar('js/imoveis-dados.js', `window.IMOVEIS_REAIS = true;\nwindow.IMOVEIS_CRM = ${js(imoveis)};\n`);

// Contatos da empresa no lugar dos espaços reservados
const digitos = String(config.telefone || '').replace(/\D/g, '');
const zap = digitos.length >= 12 ? digitos : digitos.length >= 10 ? '55' + digitos : '';
const contatos = [['55DDNUMERO', zap], ['[WhatsApp com DDD]', config.telefone], ['[WhatsApp]', config.telefone], ['[E-mail]', config.email],
  ['[Endereço]', config.endereco], ['[Dias e horários de atendimento]', config.horario], ['CRECI [número] J', config.creci && `CRECI ${config.creci}`]];
const preencher = (t) => contatos.reduce((s, [de, para]) => para ? s.replaceAll(de, esc(para)) : s, t);
for (const [de, para] of contatos) if (!para) avisos.push(`Falta preencher nas Configurações do painel: ${de}`);

const pagina = (html, caminho, indexar = true) => {
  let h = preencher(html);
  if (real) h = h.replace(/\s*<p class="aviso-exemplo">.*?<\/p>/s, '');
  h = h.replace('</head>', '  <link rel="stylesheet" href="/css/animacoes.css">\n  <script src="/js/animacoes.js"></script>\n</head>');
  return h.replace('</head>', `  ${real && indexar ? `<link rel="canonical" href="${esc(config.dominio + caminho)}">` : '<meta name="robots" content="noindex">'}\n</head>`);
};
const html = {};
for (const f of (await readdir(dist)).filter((n) => n.endsWith('.html'))) html[f] = await readFile(path.join(dist, f), 'utf8');
const fora = new Set(['404.html', 'imovel.html']);
for (const [f, h] of Object.entries(html)) {
  const caminho = f === 'index.html' ? '/' : '/' + f.replace('.html', '');
  let saida = pagina(h, caminho, !fora.has(f));
  const neg = { 'comprar.html': 'venda', 'alugar.html': 'locacao' }[f];
  if (real && neg) { // links já no HTML, para o Google achar os imóveis sem depender de JavaScript
    const links = imoveis.filter((i) => i.negocio === neg || i.negocio === 'ambos').map((i) => `<a href="${esc(i.url)}">${esc(i.titulo)}</a>`).join('\n');
    saida = trocar(saida, /(?<=id="lista"[^>]*>)/, links);
  }
  await gravar(f, saida);
}
for (const f of ['js/formularios.js', 'js/imovel.js']) await gravar(f, preencher(await readFile(path.join(dist, f), 'utf8')));

// Uma página por imóvel, com título, descrição e conteúdo próprios
for (const i of imoveis) {
  const aluguel = i.negocio === 'locacao';
  const titulo = `${i.titulo} | ${i.bairro}, ${i.cidade || 'Teresópolis'} | Vertente Imóveis`;
  const resumo = [aluguel ? 'Para alugar' : 'À venda', i.preco && moeda(i.preco) + (aluguel ? '/mês' : ''), i.area && `${i.area.toLocaleString('pt-BR')} m²`, i.quartos && `${i.quartos} quarto${i.quartos > 1 ? 's' : ''}`].filter(Boolean).join(' · ');
  const texto = `${resumo}. ${i.descricao[0] || ''}`;
  const descricao = texto.length > 158 ? texto.slice(0, 157).replace(/\s+\S*$/, '') + '…' : texto;
  const capa = i.fotos[0]?.grande;
  const ld = { '@context': 'https://schema.org', '@type': 'RealEstateListing', name: i.titulo, url: config.dominio + i.url, description: i.descricao.join(' '), image: i.fotos.map((f) => f.grande),
    ...(i.preco ? { offers: { '@type': 'Offer', price: i.preco, priceCurrency: 'BRL' } } : {}) };
  let h = pagina(html['imovel.html'], i.url);
  h = trocar(h, /<title>.*?<\/title>/s, `<title>${esc(titulo)}</title>`);
  h = h.replace(/\s*<meta name="description"[^>]*>/, '');
  h = trocar(h, '</head>', `  <meta name="description" content="${esc(descricao)}">
  <meta property="og:type" content="website"><meta property="og:locale" content="pt_BR">
  <meta property="og:title" content="${esc(i.titulo)}"><meta property="og:description" content="${esc(descricao)}">
  <meta property="og:url" content="${esc(config.dominio + i.url)}">${capa ? `<meta property="og:image" content="${esc(capa)}">` : ''}
  <script type="application/ld+json">${js(ld)}</script>
  <script>window.IMOVEL_CODIGO = ${js(i.codigo)};</script>
</head>`);
  h = trocar(h, 'Carregando imóvel…', esc(i.titulo));
  h = trocar(h, /(?<=id="local">)/, esc(`${i.tipo} · ${i.bairro} · ${i.cidade || 'Teresópolis'}, ${i.uf || 'RJ'}`));
  h = trocar(h, /(?<=id="descricao">)/, i.descricao.map((p) => `<p>${esc(p)}</p>`).join(''));
  h = trocar(h, /(?<=id="preco">)/, i.preco ? moeda(i.preco) : 'Sob consulta');
  await gravar(decodeURIComponent(i.url) + 'index.html', h);
}

if (real) {
  const paginas = ['/', '/comprar', '/alugar', '/anuncie', '/contato', '/privacidade'].map((p) => [p]).concat(imoveis.map((i) => [i.url, new Date(i.data).toISOString().slice(0, 10)]));
  await gravar('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paginas.map(([p, d]) => `<url><loc>${esc(config.dominio + p)}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
  await gravar('robots.txt', `User-agent: *\nDisallow: /painel/\n\nSitemap: ${config.dominio}/sitemap.xml\n`);
  await gravar('feeds/grupo-olx-vrsync.xml', gerarVrsync(linhas.filter((l) => l.nos_portais), config, urlFoto));
  if (/\[MINUTA/.test(html['privacidade.html'])) avisos.push('A Política de privacidade ainda é uma minuta.');
} else await gravar('robots.txt', 'User-agent: *\nDisallow: /\n');

await gravar('_headers', `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
${real ? '' : '  X-Robots-Tag: noindex\n'}/painel/*
  X-Robots-Tag: noindex
https://vertente-imoveis.leonardocoelho-advrj.workers.dev/*
  X-Robots-Tag: noindex
/js/*
  Cache-Control: no-cache
/feeds/*
  Cache-Control: no-cache
`);
console.log(real ? `Site gerado: ${imoveis.length} imóveis no site, ${linhas.filter((l) => l.nos_portais).length} nos portais.` : 'Site gerado em MODO DE TESTE, com imóveis de exemplo.');
if (real) avisos.forEach((a) => console.warn('AVISO: ' + a));
