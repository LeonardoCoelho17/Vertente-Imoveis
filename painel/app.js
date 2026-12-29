// Vertente — Gestão de imóveis
// Cadastro, fotos com marca d'água, contatos do site e publicação.
import { STATUS, NEGOCIO, TIPOS, COMERCIAIS, SEM_COMODOS, CARACTERISTICAS, slug, caminhoImovel } from './comum/referencia.js';
import { criarInicio } from './inicio.js';
import { criarEquipe } from './equipe.js';
import { criarCarteira } from './carteira.js';
import { criarFicha } from './ficha.js';
import { abrirTela, revelar, redesenhar, conhecer, destacarNovos, salvando as botaoSalvando, salvo as botaoSalvo, voltarBotao, trocarFoto } from './animacoes.js';
import { IMOVEL_INICIAL, FOTOS_INICIAIS } from './imovel-inicial.js';

// ---------------------------------------------------------------- utilidades
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const moeda = (v) => (v == null || v === '' || isNaN(v)) ? '—' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const num = (v) => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const numOuNulo = (v) => { if (v === '' || v == null) return null; let t = String(v).trim(); if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); const n = Number(t); return isNaN(n) ? null : n; };
const agora = () => new Date().toISOString();
const quando = (iso) => { if (!iso) return ''; const d = new Date(iso); const dias = Math.floor((Date.now() - d) / 864e5); return dias < 1 ? 'hoje' : dias === 1 ? 'ontem' : dias < 30 ? `há ${dias} dias` : d.toLocaleDateString('pt-BR'); };
const blobUrl = (id) => S.banco.fotos.url(id);
const clone = (o) => JSON.parse(JSON.stringify(o ?? null));

const ICONES = {
  casa: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  enviar: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/>',
  engrenagem: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  foto: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-9 8"/>',
  esq: '<path d="M15 6l-6 6 6 6"/>', dir: '<path d="M9 6l6 6-6 6"/>',
  lixo: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  estrela: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/>',
  alerta: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
  ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
  contato: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  sair: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>',
  voltar: '<path d="M15 6l-6 6 6 6"/>',
  cama: '<path d="M3 18v-6h18v6M3 15h18M5 12V7h14v5M8 12V9.5h8V12"/>', suite: '<path d="M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM6 12V6a2 2 0 0 1 4 0M7 19l-1 2M17 19l1 2"/>',
  banho: '<path d="M4 20V7a3 3 0 0 1 6 0M7 10a4 4 0 0 1 7-2.5zM12 13v.01M15 11v.01M14 16v.01M17 14v.01M16 19v.01M19 17v.01"/>', carro: '<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16M6 16v2M18 16v2M7.5 14h.01M16.5 14h.01"/>',
  terreno: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/>', predio: '<path d="M6 21V4h12v17M4 21h16M10 8h.01M14 8h.01M10 12h.01M14 12h.01M10 21v-4h4v4"/>', imposto: '<path d="M4 9l8-5 8 5zM5 20h14M7 9v8M12 9v8M17 9v8"/>',
  grade: '<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>', lista: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  painel: '<path d="M4 13a8 8 0 1 1 16 0M4 13v5h16v-5M12 13l4-4"/>', papel: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h4"/>', olho: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  compartilhar: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.3 10.8l7.4-4.4M8.3 13.2l7.4 4.4"/>', baixar: '<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M4 20h16"/>', lupa: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', historico: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5M3.5 4v4.5H8M12 7.5V12l3 2"/>',
  pontos: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>', pessoa: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', cadeado: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  pino: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', planta: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 12h7M10 4v5M10 15v5M14 12h7"/>',
  cifrao: '<circle cx="12" cy="12" r="9"/><path d="M14.8 9.2C14.3 8.2 13.2 7.8 12 7.8c-1.6 0-2.9.8-2.9 2.1 0 2.9 5.9 1.3 5.9 4.2 0 1.3-1.3 2.1-3 2.1-1.4 0-2.5-.5-3-1.6M12 6v12"/>', megafone: '<path d="M4 10v4h3l9 4V6L7 10z"/><path d="M19 9.5v5M8 14l1 5h2.5l-1-4"/>',
  pacote: '<path d="M21 8l-9-5-9 5 9 5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>'
};
const ico = (n, t = 20) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[n]}</svg>`;

function toast(msg, ms = 3200) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, ms);
}

const avisarDepois = (msg) => setTimeout(() => toast(msg), 2000);

const CONFIG_PADRAO = {
  empresa: 'Vertente Imóveis', creci: '', email: '', telefone: '', dominio: 'https://www.vertenteimoveis.com.br', contato: 'Vertente Imóveis', endereco: '', horario: '',
  marca: { tipo: 'texto', texto: 'VERTENTE', logo: null, posicao: 'centro', opacidade: 0.35, tamanho: 0.32 }
};

// ---------------------------------------------------------------- estado
const S = { banco: null, imoveis: new Map(), leads: [], equipe: [], eventos: [], eu: null, papel: null, codigos: [], abrirLead: null, antes: '', publicacao: {}, config: clone(CONFIG_PADRAO), carregado: false, form: null, uploadsSessao: new Set() };

// ---------------------------------------------------------------- pendências
// Cada falta diz a etapa do cadastro (0 a 5) e o campo onde se resolve.
function faltas(i) {
  const p = []; const falta = (texto, etapa, onde) => p.push({ texto, etapa, onde });
  if (!i.tipo) falta('Tipo do imóvel', 0, '#p-tipo');
  if (!i.negocio) falta('Venda ou locação', 0, '#p-negocio');
  if (!i.bairro) falta('Sem bairro', 1, '#f-bairro');
  if (i.publicar?.portais && !i.endereco?.cep) falta('CEP (exigido pelos portais)', 1, '#f-endereco-cep');
  if (i.negocio !== 'locacao' && !i.preco) falta('Sem valor de venda', 3, '#f-preco');
  if (i.negocio && i.negocio !== 'venda' && !i.precoLocacao) falta('Sem valor de aluguel', 3, '#f-precoLocacao');
  if (i.iptu && !i.iptuPeriodo) falta('IPTU anual ou mensal?', 3, '#f-iptuPeriodo');
  if (!i.fotos || !i.fotos.length) falta('Sem fotos', 4, '#solta');
  else if (i.fotos.some((f) => !f.marcada)) falta('Fotos sem marca d’água', 4, '#aplicar-marca');
  if (i.publicar?.portais && (i.fotos || []).length < 5) falta('Menos de 5 fotos para os portais', 4, '#solta');
  if (!i.titulo) falta('Sem título', 5, '#f-titulo');
  if (!i.descricao || i.descricao.trim().length < 80) falta('Descrição curta', 5, '#f-descricao');
  return p;
}
const pendencias = (i) => faltas(i).map((f) => f.texto);
// Nota interna do anúncio, de 0 a 100. É um critério nosso, não dos portais.
function qualidade(i) {
  const semCom = SEM_COMODOS.includes(i.tipo); const n = (i.fotos || []).length;
  const itens = [
    [20, n >= 10, `Chegar a 10 fotos (${n}/10)`, 4, '#solta'], [16, (i.descricao || '').trim().length >= 300, 'Descrição com 300 caracteres ou mais', 5, '#f-descricao'],
    [8, (i.titulo || '').trim().length >= 20, 'Título com 20 caracteres ou mais', 5, '#f-titulo'], [8, !!(i.negocio === 'locacao' ? i.precoLocacao : i.preco), 'Informar o valor', 3, i.negocio === 'locacao' ? '#f-precoLocacao' : '#f-preco'],
    [8, !!(i.area || i.areaTotal), 'Informar a área', 2, '#f-area'], !semCom && [8, i.quartos != null && i.banheiros != null || (COMERCIAIS.includes(i.tipo) && i.banheiros != null), COMERCIAIS.includes(i.tipo) ? 'Informar banheiros' : 'Informar quartos e banheiros', 2, COMERCIAIS.includes(i.tipo) ? '#f-banheiros' : '#f-quartos'],
    [8, (i.caracteristicas || []).length >= 5, 'Marcar 5 características', 2, '[name=car]'], [6, !!i.bairro, 'Informar o bairro', 1, '#f-bairro'], [6, !!i.video, 'Incluir um vídeo', 5, '#f-video'],
    !semCom && [4, i.vagas != null, 'Informar as vagas', 2, '#f-vagas'], [4, !!i.endereco?.cep, 'Informar o CEP', 1, '#f-endereco-cep'], [4, i.iptu != null, 'Informar o IPTU', 3, '#f-iptu']].filter(Boolean);
  const total = itens.reduce((a, x) => a + x[0], 0); const pts = (v) => Math.round(v / total * 100);
  return { nota: pts(itens.reduce((a, x) => a + (x[1] ? x[0] : 0), 0)), feitos: itens.filter((x) => x[1]).length, total: itens.length,
    sugestoes: itens.filter((x) => !x[1]).sort((a, z) => z[0] - a[0]).map(([v, , texto, etapa, onde]) => ({ pontos: pts(v), texto, etapa, onde })) };
}

// ---------------------------------------------------------------- marca d'água
let logoCache = { id: null, img: null };
async function carregarLogo(id) {
  if (!id) return null;
  if (logoCache.id === id) return logoCache.img;
  const img = new Image();
  img.src = URL.createObjectURL(await S.banco.fotos.baixar(id));
  await img.decode();
  logoCache = { id, img };
  return img;
}
// Mesmo desenho da logo, todo em branco: logo escura some sobre as fotos.
function emBranco(logo) {
  const c = document.createElement('canvas'); c.width = logo.naturalWidth; c.height = logo.naturalHeight;
  const x = c.getContext('2d'); x.drawImage(logo, 0, 0);
  x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  return c;
}
function desenharMarca(ctx, W, H, m, logo) {
  ctx.save();
  ctx.globalAlpha = m.opacidade;
  const margem = Math.round(Math.min(W, H) * 0.04);
  let w, h;
  if (m.tipo === 'logo' && logo) {
    w = W * m.tamanho; h = w * (logo.naturalHeight / logo.naturalWidth);
  } else {
    const fonte = Math.round(W * m.tamanho / Math.max(4, (m.texto || 'VERTENTE').length) * 1.5);
    ctx.font = `600 ${fonte}px ${getComputedStyle(document.body).getPropertyValue('--titulo') || 'sans-serif'}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${Math.round(fonte * 0.18)}px`;
    w = ctx.measureText(m.texto || 'VERTENTE').width - ('letterSpacing' in ctx ? Math.round(fonte * 0.18) : 0); h = fonte;
  }
  let x = (W - w) / 2, y = (H - h) / 2;
  if (m.posicao === 'inf-dir') { x = W - w - margem; y = H - h - margem; }
  if (m.posicao === 'inf-esq') { x = margem; y = H - h - margem; }
  if (m.tipo === 'logo' && logo) {
    ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = Math.round(W * 0.004);
    ctx.drawImage(m.logoBranca ? emBranco(logo) : logo, x, y, w, h);
  } else {
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'top';
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = Math.round(W * 0.006);
    ctx.fillText(m.texto || 'VERTENTE', x, y);
  }
  ctx.restore();
}
async function abrirImagem(blob) {
  try { return await createImageBitmap(blob, { imageOrientation: 'from-image' }); }
  catch (e) { const img = new Image(); img.src = URL.createObjectURL(blob); await img.decode(); return img; }
}
function redimensionar(img, max) {
  const iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight;
  const k = Math.min(1, max / Math.max(iw, ih));
  const c = document.createElement('canvas');
  c.width = Math.round(iw * k); c.height = Math.round(ih * k);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
const paraBlob = (c, q = 0.86) => new Promise((ok, erro) => c.toBlob((b) => b ? ok(b) : erro(new Error('Não foi possível gerar a imagem.')), 'image/jpeg', q));
// Gera as duas versões com marca: 1600 px (página do imóvel e portais) e 960 px (cards).
async function gerarMarcadas(fonteBlob) {
  await document.fonts?.ready;
  const c = redimensionar(await abrirImagem(fonteBlob), 1600);
  const m = S.config.marca;
  const logo = m.tipo === 'logo' ? await carregarLogo(m.logo) : null;
  desenharMarca(c.getContext('2d'), c.width, c.height, m, logo);
  return [await paraBlob(c, 0.85), await paraBlob(redimensionar(c, 960), 0.82)];
}
async function enviarFoto(blob, pasta) {
  const id = await S.banco.fotos.upload(blob, pasta);
  S.uploadsSessao.add(id);
  return id;
}
async function enviarMarcadas(fonteBlob) {
  const [grande, menor] = await gerarMarcadas(fonteBlob);
  return { marcada: await enviarFoto(grande, 'fotos'), pequena: await enviarFoto(menor, 'fotos'), marcaEm: agora() };
}
async function processarArquivo(file) {
  const original = await paraBlob(redimensionar(await abrirImagem(file), 2000), 0.88);
  return { ...(await enviarMarcadas(original)), original: await enviarFoto(original, 'originais') };
}
async function remarcar(foto) {
  return { ...foto, ...(await enviarMarcadas(await S.banco.fotos.baixar(foto.original))) };
}
const idsDaFoto = (f) => [f.original, f.marcada, f.pequena].filter(Boolean);
// Fotos que podem estar no site publicado só são apagadas depois que uma publicação já as tirou do ar.
async function aposentarFotos(fotos) {
  if (!admin()) return apagarFotos(fotos.flatMap(idsDaFoto)); // rascunho do corretor nunca foi ao ar
  await apagarFotos(fotos.map((f) => f.original).filter(Boolean));
  const ids = fotos.flatMap((f) => [f.marcada, f.pequena]).filter(Boolean);
  if (!ids.length) return;
  const { config } = await S.banco.carregar();
  await S.banco.salvarConfig('lixeira', { fotos: [...(config.lixeira?.fotos || []), ...ids.map((id) => ({ id, em: agora() }))] });
}
async function esvaziarLixeira() {
  const ultima = S.publicacao.ultima;
  if (!ultima || Date.now() - new Date(ultima) < 36e5) return; // a última publicação pode ainda estar em andamento
  const { config } = await S.banco.carregar();
  const fotos = config.lixeira?.fotos || [];
  await apagarFotos(fotos.filter((f) => f.em < ultima).map((f) => f.id));
  await S.banco.salvarConfig('lixeira', { fotos: fotos.filter((f) => f.em >= ultima) });
}
async function apagarFotos(ids) {
  for (const id of new Set(ids)) { try { await S.banco.fotos.delete(id); } catch (e) { /* fica órfã; não bloqueia */ } }
}
const erroAsset = (e) => e?.message || 'Falha ao enviar a foto.';

// ---------------------------------------------------------------- navegação
const ROTAS = [
  ['#/inicio', 'Dashboard', 'painel'],
  ['#/imoveis', 'Imóveis', 'casa'],
  ['#/contatos', 'Atendimentos', 'contato'],
  ['#/publicar', 'Publicar', 'enviar'],
  ['#/equipe', 'Equipe', 'pessoa'],
  ['#/config', 'Configurações', 'engrenagem']
];
// O banco já recusa o que o corretor não pode; aqui é só para não mostrar o que não funcionaria.
const admin = () => S.papel === 'admin';
// O corretor altera só o imóvel que ele cadastrou, enquanto um administrador não libera.
const podeEditar = (i) => admin() || (i.criadoPor === S.eu && i.status === 'rascunho');
const SO_ADMIN = ['#/distribuir', '#/publicar', '#/equipe', '#/config'];
// Itens com submenu: abrem ali mesmo. No celular (barra de baixo) o toque vai direto para o primeiro.
const SUBMENU = {
  '#/imoveis': [['#/imoveis', 'Todos os imóveis'], ['#/novo', 'Novo imóvel']],
  '#/contatos': [['#/contatos', 'Quadro'], ['#/distribuir', 'Distribuir'], ['#/clientes', 'Novo contato']]
};
const menuAberto = new Set();
function montarNav() {
  const novos = S.leads.filter((l) => l.situacao === 'novo').length;
  const atual = $('#nav [aria-current]')?.getAttribute('href');
  const conta = (n, t) => n ? `<b class="nav__novos" aria-label="${n} ${t}">${n}</b>` : '';
  const pode = ([h]) => admin() || !SO_ADMIN.includes(h);
  $('#nav').innerHTML = ROTAS.filter(pode).map(([h, t, i]) => {
    const n = h === '#/contatos' ? conta(novos, 'novos') : '';
    if (!SUBMENU[h]) return `<a href="${h}">${ico(i)}<span>${t}</span>${n}</a>`;
    return `<div class="nav__grupo" data-grupo="${h}"><button type="button">${ico(i)}<span>${t}</span>${n}${ico('dir', 16)}</button>
      <div class="nav__sub">${SUBMENU[h].filter(pode).map(([g, r], k) => k ? `<a href="${g}"><span>${r}</span>${g === '#/distribuir' ? conta(carteira.semDono().length, 'sem responsável') : ''}</a>` : `<a href="${g}">${ico(i)}<span class="nav__pc">${r}</span><span class="nav__cel">${t}</span>${n && `<span class="nav__cel">${n}</span>`}</a>`).join('')}</div></div>`;
  }).join('');
  $$('.nav__grupo > button').forEach((b) => b.addEventListener('click', () => { const g = b.parentElement.dataset.grupo; if (!menuAberto.delete(g)) menuAberto.add(g); abrirMenu(); }));
  abrirMenu();
  if (atual) marcarNav(atual);
}
function abrirMenu() { $$('.nav__grupo').forEach((g) => { const x = menuAberto.has(g.dataset.grupo); g.classList.toggle('aberto', x); $('button', g).setAttribute('aria-expanded', x); }); }
function marcarNav(h) { $$('#nav a').forEach((a) => { if (a.getAttribute('href') === h) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }

async function rota() {
  const h = location.hash || '#/inicio';
  if (S.form?.sujo && h !== S.form.hash) {
    if (!confirm('Há alterações não salvas neste imóvel. Sair sem salvar?')) { history.replaceState(null, '', S.form.hash); return; }
    await descartarUploads();
  }
  if (!h.startsWith('#/imovel/') && h !== '#/novo') S.form = null;
  S.ocupado = false; document.body.classList.remove('cadastro');
  if (/^#\/(imoveis|novo|imovel\/|ver\/)/.test(h)) { menuAberto.add('#/imoveis'); abrirMenu(); }
  if (/^#\/(contatos|distribuir|clientes)/.test(h)) { menuAberto.add('#/contatos'); abrirMenu(); }
  const v = $('#vista');
  v.oninput = v.onclick = null;
  if (!S.carregado) return;
  if (!admin() && SO_ADMIN.includes(h)) { location.replace('#/inicio'); return; }
  // Ficha sobre a lista e cadastro recém-salvo continuam na mesma tela.
  abrirTela(/^#\/(novo|imovel\/)/.test(h) ? 'cadastro' : h.startsWith('#/ver/') ? '#/imoveis' : h, v);
  if (h === '#/distribuir') { marcarNav(h); return carteira.telaDistribuir(); }
  if (h === '#/clientes') { marcarNav(h); return carteira.telaClientes(); }
  if (h === '#/equipe') { marcarNav(h); return perfis.telaEquipe(); }
  if (h === '#/conta') { marcarNav(''); return perfis.telaConta(); }
  if (h.startsWith('#/imovel/')) { const c = decodeURIComponent(h.slice(9)), i = S.imoveis.get(c); if (!admin() && !(i && podeEditar(i))) { S.form = null; location.replace('#/ver/' + encodeURIComponent(c)); return; } }
  if (h.startsWith('#/ver/')) { marcarNav('#/imoveis'); telaLista(); return ficha.abrirFicha(decodeURIComponent(h.slice(6))); }
  if (h === '#/novo') { marcarNav('#/novo'); return telaForm(null); }
  if (h.startsWith('#/imovel/')) { marcarNav('#/imoveis'); return telaForm(decodeURIComponent(h.slice(9))); }
  if (h === '#/contatos') { marcarNav('#/contatos'); return telaContatos(); }
  if (h === '#/inicio') { marcarNav('#/inicio'); return telaInicio(); }
  if (h === '#/publicar') { marcarNav('#/publicar'); return telaPublicar(); }
  if (h === '#/config') { marcarNav('#/config'); return telaConfig(); }
  marcarNav('#/imoveis'); telaLista();
  v.focus({ preventScroll: true });
}

// ---------------------------------------------------------------- tela: lista
const filtrosLista = { busca: '', status: '', negocio: '', tipo: '', preco: '', quartos: '', suites: '', ordem: 'recentes' };
const FAIXAS = {
  venda: [[0, 3e5, 'Até R$ 300 mil'], [3e5, 6e5, 'R$ 300 mil a R$ 600 mil'], [6e5, 1e6, 'R$ 600 mil a R$ 1 milhão'], [1e6, 2e6, 'R$ 1 a 2 milhões'], [2e6, Infinity, 'Acima de R$ 2 milhões']],
  locacao: [[0, 1500, 'Até R$ 1.500/mês'], [1500, 3000, 'R$ 1.500 a R$ 3.000/mês'], [3000, 6000, 'R$ 3.000 a R$ 6.000/mês'], [6000, Infinity, 'Acima de R$ 6.000/mês']]
};
const lembrar = { ler: () => { try { return localStorage.getItem('vertente-vista'); } catch (e) { return null; } }, gravar: (x) => { try { localStorage.setItem('vertente-vista', x); } catch (e) { /* só não lembra */ } } };
let vistaLista = lembrar.ler() === 'lista' ? 'lista' : 'grade';

function cartaoImovel(i) {
  const n = i.fotos?.length || 0, capa = i.fotos?.[0], p = pendencias(i), semCom = SEM_COMODOS.includes(i.tipo); const e = i.endereco || {};
  const inteiro = (v) => v == null ? '–' : num(v), area = (v) => v ? `${num(v)} m²` : 'não inf.', valor = (v) => v == null ? 'não inf.' : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dado = (icone, nome, v) => `<span title="${nome}">${ico(icone, 16)}<span class="so-leitor">${nome}: </span>${esc(v)}</span>`;
  const preco = i.negocio === 'locacao' ? `<small>Aluguel</small>${i.precoLocacao ? moeda(i.precoLocacao) : 'A informar'}` : `${i.negocio === 'ambos' && i.precoLocacao ? `<small>Aluguel ${moeda(i.precoLocacao)}</small>` : ''}${i.preco ? moeda(i.preco) : 'A informar'}`;
  const href = '#/ver/' + encodeURIComponent(i.codigo);
  return `<article class="icard" data-cartao="${esc(i.codigo)}" data-foto="0">
    <div class="icard__foto">${capa ? `<img src="${blobUrl(capa.pequena || capa.marcada)}" alt="" loading="lazy">` : `<div class="icard__sem">${ico('foto', 30)}<span>Sem fotos</span></div>`}
      <div class="icard__chips"><span>${esc(i.tipo || 'Sem tipo')}</span><span>${esc(NEGOCIO[i.negocio] || '')}</span></div>
      <div class="icard__preco"><strong>${preco}</strong><span>Cód. ${esc(i.codigo)}</span></div>
      ${n > 1 ? `<div class="icard__tracos" aria-hidden="true">${i.fotos.slice(0, 10).map((_, k) => `<i class="${k ? '' : 'on'}"></i>`).join('')}</div>` : ''}</div>
    <a class="icard__abrir" href="${href}" aria-label="Abrir ${esc(i.titulo || 'imóvel')}, código ${esc(i.codigo)}"></a>
    ${n > 1 ? `<button type="button" class="icard__seta icard__seta--esq" data-passa="-1" aria-label="Foto anterior">${ico('esq', 18)}</button><button type="button" class="icard__seta icard__seta--dir" data-passa="1" aria-label="Próxima foto">${ico('dir', 18)}</button>` : ''}
    <details class="icard__menu"><summary aria-label="Mais opções do imóvel ${esc(i.codigo)}">${ico('pontos', 18)}</summary><div><a href="${href}">Ver ficha</a>${podeEditar(i) ? `<a href="#/imovel/${encodeURIComponent(i.codigo)}">Editar imóvel</a>` : ''}${i.status === 'ativo' && i.publicar?.site ? `<a href="${esc(urlNoSite(i))}" target="_blank" rel="noopener">Ver no site</a><button type="button" data-copiar>Copiar link</button>` : ''}</div></details>
    <div class="icard__corpo"><div class="icard__nome"><h2>${esc(i.bairro || 'Sem bairro')}</h2><span class="etiqueta st-${esc(i.status)}">${esc(STATUS[i.status] || i.status)}</span></div>
      <p class="icard__local">${ico('pino', 15)}<span>${esc([`${e.cidade || 'Teresópolis'} - ${e.uf || 'RJ'}`, e.condominioNome].filter(Boolean).join(' · '))}</span></p>
      <div class="icard__comodos">${semCom ? '' : dado('cama', 'Quartos', inteiro(i.quartos)) + dado('suite', 'Suítes', inteiro(i.suites)) + dado('banho', 'Banheiros', inteiro(i.banheiros)) + dado('carro', 'Vagas', inteiro(i.vagas))}</div>
      <div class="icard__medidas">${dado('terreno', 'Área total', area(i.areaTotal))}${dado('planta', 'Área privativa', area(i.area))}${dado('imposto', 'IPTU', valor(i.iptu))}${dado('predio', 'Condomínio', valor(i.condominio))}</div></div>
    <footer class="icard__pe">${admin() ? `<span class="icard__captador">${ico('pessoa', 16)}<span>${esc(i.captacao?.captador || 'Sem captador')}</span></span>` : ''}
      <span class="canais"><span class="canal ${i.status === 'ativo' && i.publicar?.site ? 'canal--on' : ''}">Site</span><span class="canal ${i.status === 'ativo' && i.publicar?.portais ? 'canal--on' : ''}">Portais</span></span>
      ${!podeEditar(i) ? '' : p.length ? `<span class="pend" title="${esc(p.join(' · '))}">${p.length} ${p.length === 1 ? 'pendência' : 'pendências'}</span>` : '<span class="icard__ok">Completo</span>'}</footer></article>`;
}

function telaLista() {
  const esperando = admin() ? [...S.imoveis.values()].filter((i) => i.status === 'rascunho' && S.equipe.some((e) => e.user_id === i.criadoPor && e.papel === 'corretor')) : [];
  const v = $('#vista');
  const todos = [...S.imoveis.values()];
  const ativos = todos.filter((i) => i.status === 'ativo');
  const F = filtrosLista;
  const pilula = (id, rotulo, itens) => `<select class="pilula ${F[id] ? 'pilula--on' : ''}" data-filtro="${id}" aria-label="${rotulo}"><option value="">${rotulo}</option>${itens.map(([k, t]) => `<option value="${esc(k)}" ${String(F[id]) === String(k) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const mais = [1, 2, 3, 4].map((n) => [n, `${n} ou mais`]);
  const pintarFiltros = () => {
    $('#filtros').innerHTML = pilula('negocio', 'Operação', [['venda', 'Venda'], ['locacao', 'Locação']]) + pilula('tipo', 'Tipo', Object.keys(TIPOS).map((x) => [x, x])) +
      pilula('preco', F.negocio === 'locacao' ? 'Aluguel' : 'Preço de venda', FAIXAS[F.negocio === 'locacao' ? 'locacao' : 'venda'].map((f, k) => [k, f[2]])) + pilula('quartos', 'Quartos', mais) + pilula('suites', 'Suítes', mais) + pilula('status', 'Status', Object.entries(STATUS)) +
      (['negocio', 'tipo', 'preco', 'quartos', 'suites', 'status'].some((k) => F[k] !== '') ? '<button type="button" class="btn btn--texto btn--pequeno" id="limpar">Limpar filtros</button>' : '') +
      `<select class="pilula pilula--ordem" data-filtro="ordem" aria-label="Ordenar">${[['recentes', 'Mais recentes'], ['maior', 'Maior valor'], ['menor', 'Menor valor']].map(([k, t]) => `<option value="${k}" ${F.ordem === k ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  };
  v.innerHTML = `
    <div class="topo-mobile">Vertente</div>
    <header class="barra-imoveis">
      <div class="barra-imoveis__titulo"><h1>Imóveis</h1><span id="conta"></span></div>
      <input type="search" class="campo-linha" id="f-busca" placeholder="Buscar por código, título, bairro ou condomínio" value="${esc(F.busca)}" aria-label="Buscar">
      <div class="alterna" role="group" aria-label="Modo de ver">${[['grade', 'Grade'], ['lista', 'Lista']].map(([k, t]) => `<button type="button" data-vista="${k}" aria-pressed="${vistaLista === k}">${ico(k, 17)} ${t}</button>`).join('')}</div>
      <a class="btn btn--vinho" href="#/novo">${ico('mais', 18)} Novo imóvel</a>
    </header>
    <div class="filtros filtros--pilulas" id="filtros"></div>
    <p class="barra-imoveis__resumo">${ativos.length} ${ativos.length === 1 ? 'ativo' : 'ativos'} · ${ativos.filter((i) => i.publicar?.site).length} no site · ${ativos.filter((i) => i.publicar?.portais).length} nos portais</p>
    ${esperando.length ? `<div class="aviso aviso--info" id="liberar" style="margin-bottom:16px">${ico('info')}<div><p><b>${esperando.length === 1 ? '1 imóvel de corretor espera' : `${esperando.length} imóveis de corretores esperam`} sua conferência.</b> Abra, revise e mude o status para Ativo.</p><p>${esperando.map((i) => `<a href="#/imovel/${encodeURIComponent(i.codigo)}">${esc(i.codigo)}, por ${esc(nomeEquipe(i.criadoPor))}</a>`).join(' · ')}</p></div></div>` : ''}
    <div id="lista"></div>`;
  const precoDe = (i) => (F.negocio === 'locacao' || i.negocio === 'locacao' ? i.precoLocacao : i.preco) || 0;
  const pintar = () => redesenhar($('#lista'), '[data-cartao], tr[data-cod]', vistaLista === 'grade' ? 'cartao' : 'cod', desenharLista);
  const desenharLista = () => {
    const b = slug(F.busca); const faixa = F.preco === '' ? null : FAIXAS[F.negocio === 'locacao' ? 'locacao' : 'venda'][F.preco];
    const naFaixa = (i) => { const x = F.negocio === 'locacao' ? i.precoLocacao : i.negocio === 'locacao' ? null : i.preco; return x && x > faixa[0] && x <= faixa[1]; };
    const recente = (a, z) => String(z.atualizadoEm || '').localeCompare(String(a.atualizadoEm || ''));
    const lista = todos
      .filter((i) => (!F.status || i.status === F.status) && (!F.negocio || i.negocio === F.negocio || i.negocio === 'ambos') && (!F.tipo || i.tipo === F.tipo))
      .filter((i) => (!faixa || naFaixa(i)) && (!F.quartos || i.quartos >= F.quartos) && (!F.suites || i.suites >= F.suites))
      .filter((i) => !b || slug(`${i.codigo} ${i.titulo} ${i.bairro} ${i.endereco?.condominioNome || ''}`).includes(b))
      // Sem valor vai sempre para o fim.
      .sort((a, z) => F.ordem === 'recentes' ? recente(a, z) : (!precoDe(a) - !precoDe(z)) || (F.ordem === 'maior' ? precoDe(z) - precoDe(a) : precoDe(a) - precoDe(z)) || recente(a, z));
    $('#conta').textContent = lista.length === todos.length ? todos.length : `${lista.length} de ${todos.length}`;
    $('#lista').className = vistaLista === 'lista' || !lista.length ? 'cartao' : 'grade-imoveis';
    if (!todos.length) {
      $('#lista').innerHTML = `<div class="vazio">${ico('casa', 36)}<h2>Nenhum imóvel cadastrado</h2><p>Comece pelo primeiro imóvel captado.</p><a class="btn btn--vinho" href="#/novo">Cadastrar imóvel</a>${admin() ? ' <button type="button" class="btn btn--contorno" id="trazer">Trazer o imóvel 412651</button>' : ''}</div>`;
      $('#trazer')?.addEventListener('click', trazerInicial);
      return;
    }
    if (!lista.length) { $('#lista').innerHTML = `<div class="vazio"><h2>Nada encontrado</h2><p>Ajuste a busca ou os filtros.</p></div>`; return; }
    if (vistaLista === 'grade') { $('#lista').innerHTML = lista.map(cartaoImovel).join(''); return; }
    $('#lista').innerHTML = `<table class="tabela"><thead><tr><th>Imóvel</th><th>Valor</th><th>Status</th><th>Publicado em</th><th>Pendências</th><th>Atualizado</th></tr></thead><tbody>
      ${lista.map((i) => {
        const capa = i.fotos?.[0];
        const p = podeEditar(i) ? pendencias(i) : [];
        const valor = i.negocio === 'locacao' ? `${moeda(i.precoLocacao)}<small>/mês</small>` : moeda(i.preco);
        return `<tr data-cod="${esc(i.codigo)}" tabindex="0">
          <td class="col-item"><div class="item">${capa ? `<img src="${blobUrl(capa.pequena || capa.marcada)}" alt="" loading="lazy">` : `<div class="sem-foto">${ico('foto')}</div>`}
            <div class="item__texto"><div class="item__titulo">${esc(i.titulo || 'Sem título')}</div><div class="item__sub">Cód. ${esc(i.codigo)} · ${esc(i.tipo || '')} · ${esc(i.bairro || 'sem bairro')}</div></div></div></td>
          <td class="preco">${valor}</td>
          <td><span class="etiqueta st-${esc(i.status)}">${esc(STATUS[i.status] || i.status)}</span></td>
          <td><div class="canais"><span class="canal ${i.publicar?.site ? 'canal--on' : ''}">Site</span><span class="canal ${i.publicar?.portais ? 'canal--on' : ''}">Portais</span></div></td>
          <td>${p.length ? `<span class="pend" title="${esc(p.join(' · '))}">${p.length} ${p.length === 1 ? 'pendência' : 'pendências'}</span>` : `<span class="canal canal--on">Completo</span>`}</td>
          <td class="col-atual item__sub">${esc(quando(i.atualizadoEm))}</td></tr>`;
      }).join('')}</tbody></table>`;
  };
  pintarFiltros(); pintar();
  revelar(v, '#conta, .barra-imoveis__resumo'); conhecer('imovel', S.imoveis.keys()); destacarNovos($('#lista'), '[data-cartao]', 'cartao', 'imovel'); destacarNovos($('#lista'), 'tr[data-cod]', 'cod', 'imovel');
  $('#f-busca').addEventListener('input', (e) => { F.busca = e.target.value; pintar(); });
  $('#filtros').addEventListener('change', (e) => { const k = e.target.dataset.filtro; if (!k) return; F[k] = e.target.value; if (k === 'negocio') F.preco = ''; pintarFiltros(); $(`[data-filtro="${k}"]`).focus(); pintar(); });
  $('#filtros').addEventListener('click', (e) => { if (e.target.id !== 'limpar') return; Object.assign(F, { status: '', negocio: '', tipo: '', preco: '', quartos: '', suites: '' }); pintarFiltros(); pintar(); });
  $('.alterna').addEventListener('click', (e) => { const b = e.target.closest('[data-vista]'); if (!b) return; vistaLista = b.dataset.vista; lembrar.gravar(vistaLista); $$('[data-vista]').forEach((x) => x.setAttribute('aria-pressed', x === b)); pintar(); });
  $('#lista').addEventListener('click', async (e) => {
    const c = e.target.closest('[data-cartao]'); if (!c) return; const i = S.imoveis.get(c.dataset.cartao);
    const passa = e.target.closest('[data-passa]');
    if (passa) {
      const n = i.fotos.length, k = (Number(c.dataset.foto) + Number(passa.dataset.passa) + n) % n; c.dataset.foto = k;
      $('.icard__foto img', c).src = blobUrl(i.fotos[k].pequena || i.fotos[k].marcada);
      const tr = $$('.icard__tracos i', c); tr.forEach((x, y) => x.classList.toggle('on', y === Math.min(k, tr.length - 1)));
    }
    if (e.target.closest('[data-copiar]')) { try { await navigator.clipboard.writeText(urlNoSite(i)); toast('Link copiado.'); } catch (err) { toast(urlNoSite(i), 8000); } $('.icard__menu', c).open = false; }
  });
  // Um menu aberto por vez; clicar fora fecha.
  v.onclick = (e) => $$('.icard__menu[open]').forEach((m) => { if (!m.contains(e.target)) m.open = false; });
  $('#lista').addEventListener('click', (e) => { const tr = e.target.closest('tr[data-cod]'); if (tr) location.hash = '#/ver/' + encodeURIComponent(tr.dataset.cod); });
  $('#lista').addEventListener('keydown', (e) => { const tr = e.target.closest('tr[data-cod]'); if (tr && e.key === 'Enter') location.hash = '#/ver/' + encodeURIComponent(tr.dataset.cod); });
}

async function trazerInicial(e) {
  const b = e.currentTarget; b.disabled = true;
  try {
    const im = { ...imovelVazio(), ...clone(IMOVEL_INICIAL), fotos: [] };
    for (const [n, f] of FOTOS_INICIAIS.entries()) {
      b.textContent = `Preparando foto ${n + 1} de ${FOTOS_INICIAIS.length}…`;
      const r = await fetch(f.url); if (!r.ok) throw new Error('Foto do pacote não encontrada.');
      im.fotos.push({ ...(await processarArquivo(await r.blob())), legenda: f.legenda });
    }
    await S.banco.salvarImovel(im, null);
    S.uploadsSessao.clear();
    await recarregar(); location.hash = '#/imovel/' + im.codigo;
    toast('Imóvel trazido como rascunho. Confira as observações internas antes de publicar.', 6000);
  } catch (err) { await descartarUploads(); toast(err.message, 5000); b.disabled = false; b.textContent = 'Trazer o imóvel 412651'; }
}

// ---------------------------------------------------------------- tela: formulário
function proximoCodigo() {
  const nums = [...S.codigos, ...S.imoveis.keys()].map((c) => /^VT(\d+)$/.exec(c)).filter(Boolean).map((m) => Number(m[1]));
  return 'VT' + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, '0');
}
const ACEITA = ['Financiamento', 'FGTS', 'Permuta', 'Consórcio', 'Parcelamento direto', 'Fiador', 'Caução', 'Seguro-fiança'];
function imovelVazio() {
  return {
    codigo: proximoCodigo(), status: 'rascunho', negocio: 'venda', tipo: 'Casa', finalidade: 'Residencial',
    titulo: '', descricao: '', bairro: '', endereco: { cep: '', rua: '', numero: '', complemento: '', cidade: 'Teresópolis', uf: 'RJ', condominioNome: '', exibir: 'bairro' },
    preco: null, precoLocacao: null, condominio: null, iptu: null, iptuPeriodo: 'anual',
    area: null, areaTotal: null, quartos: null, suites: null, banheiros: null, vagas: null, vagasCobertas: null, anoConstrucao: null,
    posicaoSol: '', documentacao: '', situacao: '', caracteristicas: [], outras: '', aceita: [], andar: null, elevadores: null, padrao: '', construtora: '',
    fotos: [], video: '', selo: '', destaque: false,
    publicar: { site: true, portais: false, tipoAnuncio: 'STANDARD' },
    proprietario: { nome: '', telefone: '', email: '', observacoes: '' }, captacao: { captador: '', data: '', exclusividade: false, comissao: null },
    criadoEm: null, atualizadoEm: null
  };
}

const campo = (nome, rotulo, extra = {}) => {
  const { tipo = 'text', cls = 'c4', ajuda = '', opcoes = null, req = false, prefixo = '', ph = '', attrs = '' } = extra;
  const id = 'f-' + nome.replace(/\./g, '-');
  let ctrl;
  if (opcoes) ctrl = `<select id="${id}" data-campo="${nome}" ${attrs}>${opcoes.map((o) => Array.isArray(o) ? `<option value="${esc(o[0])}">${esc(o[1])}</option>` : `<option>${esc(o)}</option>`).join('')}</select>`;
  else if (tipo === 'textarea') ctrl = `<textarea id="${id}" data-campo="${nome}" placeholder="${esc(ph)}" ${attrs}></textarea>`;
  else if (tipo === 'dinheiro') ctrl = `<input id="${id}" type="text" inputmode="decimal" autocomplete="off" data-dinheiro data-campo="${nome}" placeholder="${esc(ph)}" ${attrs}>`;
  else ctrl = `<input id="${id}" type="${tipo}" data-campo="${nome}" placeholder="${esc(ph)}" ${tipo === 'number' ? 'inputmode="decimal" step="any" min="0"' : ''} ${attrs}>`;
  if (prefixo) ctrl = `<div class="prefixo" data-prefixo="${esc(prefixo)}">${ctrl}</div>`;
  return `<label class="campo ${cls}" for="${id}"><span>${esc(rotulo)}${req ? '' : ''}${extra.opcional ? ' <em>(opcional)</em>' : ''}</span>${ctrl}${ajuda ? `<small>${esc(ajuda)}</small>` : ''}<span class="campo__erro" hidden></span></label>`;
};
const obter = (o, caminho) => caminho.split('.').reduce((a, k) => a?.[k], o);
const definir = (o, caminho, v) => { const ks = caminho.split('.'); const ult = ks.pop(); const alvo = ks.reduce((a, k) => (a[k] ??= {}), o); alvo[ult] = v; };
const NUMERICOS = new Set(['preco', 'precoLocacao', 'condominio', 'iptu', 'area', 'areaTotal', 'quartos', 'suites', 'banheiros', 'vagas', 'vagasCobertas', 'anoConstrucao', 'andar', 'elevadores', 'captacao.comissao']);

// Dinheiro no jeito brasileiro: o ponto separa milhares e a vírgula, centavos.
const textoDinheiro = (t) => { const [int, ...dec] = String(t).replace(/[^\d,]/g, '').split(','); const n = int.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+$)/g, '.'); return dec.length ? `${n || '0'},${dec.join('').slice(0, 2)}` : n; };
const lerDinheiro = (t) => { const n = String(t).replace(/\./g, '').replace(',', '.'); return n === '' ? null : Number(n); };
function mascararDinheiro(el) {
  const direita = el.value.slice(el.selectionEnd).replace(/[^\d,]/g, '').length;
  el.value = textoDinheiro(el.value);
  let k = el.value.length; for (let n = direita; n > 0 && k > 0; k--) if (el.value[k - 1] !== '.') n--;
  if (document.activeElement === el) el.setSelectionRange(k, k);
}
const reais = (v) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const comissaoDe = (i) => Math.round(i.preco * i.captacao.comissao) / 100;
const CATEGORIAS = {
  residencial: ['Residencial', 'Para morar: casas, apartamentos e terrenos', Object.keys(TIPOS).filter((x) => !COMERCIAIS.includes(x) && !/^Sítio/.test(x))],
  comercial: ['Comercial', 'Para negócios: salas, lojas e galpões', COMERCIAIS],
  rural: ['Rural', 'No campo: sítios e chácaras', Object.keys(TIPOS).filter((x) => /^Sítio/.test(x))]
};
const categoriaDe = (tipo) => Object.keys(CATEGORIAS).find((c) => CATEGORIAS[c][2].includes(tipo)) || '';
const OPERACOES = { venda: 'O imóvel está à venda', locacao: 'O imóvel é para alugar', ambos: 'Pode vender ou alugar' };
const ILUSTRA = {
  residencial: '<path d="M22 84h116" stroke="#D9CEC6" stroke-width="3"/><path d="M36 46h88v38H36z" fill="#F3E3DC"/><path d="M104 18h9v18h-9z" fill="#2E020B"/><path d="M80 12L26 47h108z" fill="#8A2F40"/><circle cx="80" cy="34" r="5" fill="#F7F4F1"/><path d="M72 84V64a8 8 0 0 1 16 0v20z" fill="#490312"/><path d="M44 56h18v15H44zM98 56h18v15H98z" fill="#fff" stroke="#B98A3C" stroke-width="2.5"/><path d="M53 56v15M107 56v15" stroke="#B98A3C" stroke-width="2"/>',
  comercial: '<path d="M22 84h116" stroke="#D9CEC6" stroke-width="3"/><path d="M34 20h92v64H34z" fill="#F3E3DC"/><path d="M30 14h100v7H30z" fill="#2E020B"/><path d="M56 25h48v9H56z" fill="#fff"/><path d="M34 40h92v8H34z" fill="#490312"/><path d="M34 48h92v3a7.67 7.67 0 0 1-15.33 0 7.67 7.67 0 0 1-15.34 0 7.67 7.67 0 0 1-15.33 0 7.67 7.67 0 0 1-15.33 0 7.67 7.67 0 0 1-15.34 0A7.67 7.67 0 0 1 34 51z" fill="#8A2F40"/><path d="M42 63h26v16H42zM92 63h26v16H92z" fill="#B98A3C"/><path d="M73 62h14v22H73z" fill="#490312"/>',
  rural: '<path d="M22 84h116" stroke="#D9CEC6" stroke-width="3"/><path d="M46 84V42l14-20 20-10 20 10 14 20v42z" fill="#8A2F40"/><path d="M42 44l16-24 22-11 22 11 16 24" fill="none" stroke="#2E020B" stroke-width="5" stroke-linejoin="round"/><path d="M73 30h14v13H73z" fill="#F7F4F1"/><path d="M80 30v13M73 36.5h14" stroke="#8A2F40" stroke-width="2"/><path d="M65 58h30v26H65z" fill="#490312"/><path d="M65 58l30 26M95 58L65 84" stroke="#EAD5D9" stroke-width="2.5"/>'
};
const ilustra = (n) => `<svg viewBox="0 0 160 92" aria-hidden="true">${ILUSTRA[n]}</svg>`;
const cartoes = (nome, itens, extra = '') => `<div class="escolhas" id="p-${nome}" role="radiogroup" tabindex="-1">${itens.map(([valor, titulo, texto, arte]) => `<label class="escolha ${arte ? 'escolha--arte' : ''}"><input type="radio" name="${nome}" value="${esc(valor)}" ${extra}>${arte ? `<span class="escolha__arte">${arte}</span>` : ''}<span class="escolha__texto"><b>${esc(titulo)}</b>${texto ? `<small>${esc(texto)}</small>` : ''}</span></label>`).join('')}</div>`;
const PASSOS = [
  ['Dados iniciais', 'Primeiro, o que é o imóvel', 'Escolha a categoria, o tipo e a operação.', 'casa'],
  ['Endereço e localização', 'Onde fica o imóvel', 'Digite o CEP: a rua, o bairro e o mapa aparecem sozinhos.', 'pino'],
  ['Dados do imóvel', 'Como é o imóvel', 'Áreas, cômodos e características.', 'planta'],
  ['Dados financeiros', 'Valores e comissão', 'A comissão é calculada sozinha sobre o valor de venda.', 'cifrao'],
  ['Imagens', 'Fotos do imóvel', 'A primeira é a capa. A marca d’água é aplicada ao enviar.', 'foto'],
  ['Anúncio', 'Texto e publicação', 'O que o cliente lê e onde o imóvel aparece.', 'megafone']
];

function telaForm(codigo) {
  const v = $('#vista');
  const existente = codigo ? S.imoveis.get(codigo) : null;
  if (codigo && !existente) {
    v.innerHTML = `<div class="vazio cartao"><h2>Imóvel não encontrado</h2><p>O código ${esc(codigo)} não está no cadastro.</p><a class="btn btn--vinho" href="#/imoveis">Voltar para a lista</a></div>`;
    return;
  }
  if (!S.form || S.form.codigoOriginal !== (codigo || null)) {
    const dados = existente ? Object.assign(imovelVazio(), clone(existente)) : Object.assign(imovelVazio(), { tipo: '', negocio: '' });
    dados.endereco = Object.assign(imovelVazio().endereco, dados.endereco || {});
    dados.publicar = Object.assign(imovelVazio().publicar, dados.publicar || {});
    dados.proprietario = Object.assign(imovelVazio().proprietario, dados.proprietario || {});
    dados.captacao = Object.assign(imovelVazio().captacao, dados.captacao || {});
    if (!existente && !admin()) dados.captacao.captador = nomeEquipe(S.eu);
    if (typeof dados.captacao.comissao === 'string') dados.captacao.comissao = numOuNulo(dados.captacao.comissao.replace('%', ''));
    S.form = { codigoOriginal: codigo || null, dados, base: existente?.atualizadoEm || null, sujo: false, removidas: [], hash: location.hash, ocupado: 0, etapa: S.irEtapa || 0 };
    S.irEtapa = 0;
  }
  const d = S.form.dados;
  document.body.classList.add('cadastro');
  v.innerHTML = `<div class="cad">
    <aside class="cad__passos">
      <div class="cad__titulo"><button type="button" class="icone" data-sair aria-label="Sair do cadastro">${ico('x')}</button><strong>${existente ? `Imóvel ${esc(existente.codigo)}` : 'Novo imóvel'}</strong></div>
      <nav aria-label="Etapas do cadastro">${PASSOS.map(([nome, , , icone], k) => `<button type="button" class="passo" data-ir="${k}"><span class="passo__ico">${ico(icone, 22)}</span><span class="passo__nome">${nome}</span><span class="passo__n"></span></button>`).join('')}</nav>
      ${existente ? `<div class="cad__extra">${S.config.dominio && existente.status === 'ativo' ? `<a class="btn btn--contorno btn--pequeno" href="${esc(urlNoSite(existente))}" target="_blank" rel="noopener">Ver no site</a>` : ''}${admin() ? '<button type="button" class="btn btn--texto btn--perigo btn--pequeno" id="excluir">Excluir</button>' : ''}</div>` : ''}
    </aside>
    <form id="form" class="cad__centro" novalidate>
      <header class="cad__cabeca"><div><span id="cad-n"></span><h1 id="cad-titulo" tabindex="-1"></h1><p id="cad-sub"></p></div></header>
      <div class="cad__meio" id="cad-meio">
        <section class="etapa" data-etapa="0">
          <h2>Qual é a categoria do imóvel?</h2>${cartoes('categoria', Object.entries(CATEGORIAS).map(([c, [n, x]]) => [c, n, x, ilustra(c)]))}
          <div id="b-tipo"><h2>Qual é o tipo?</h2><div id="tipos"></div></div>
          <div id="b-negocio"><h2>Qual é a operação?</h2>${cartoes('negocio', Object.entries(NEGOCIO).map(([k, n]) => [k, n, OPERACOES[k]]), 'data-campo="negocio"')}</div>
          <div class="grade" id="b-codigo">
            ${campo('codigo', 'Código', { cls: 'c3', attrs: existente ? 'readonly' : 'required maxlength="20"', ajuda: existente ? 'Não muda depois de salvo.' : 'Automático. Só mude se quiser.' })}
          </div>
        </section>
        <section class="etapa" data-etapa="1"><div class="cartao bloco">
          <div class="grade">
            ${campo('endereco.cep', 'CEP', { cls: 'c3', attrs: 'inputmode="numeric" maxlength="9"', ph: '25960-000', ajuda: 'Preenche rua, bairro e cidade.' })}
            ${campo('bairro', 'Bairro', { cls: 'c3', attrs: 'list="bairros" required', ph: 'Ex.: Carlos Guinle' })}
            ${campo('endereco.condominioNome', 'Nome do condomínio', { cls: 'c6', opcional: true })}
            ${campo('endereco.rua', 'Rua', { cls: 'c8' })}
            ${campo('endereco.numero', 'Número', { cls: 'c4' })}
            ${campo('endereco.complemento', 'Complemento', { cls: 'c4', opcional: true })}
            ${campo('endereco.cidade', 'Cidade', { cls: 'c4' })}
            ${campo('endereco.uf', 'UF', { cls: 'c2', attrs: 'maxlength="2"' })}
          </div>
          <div class="mapa" id="mapa"></div><p class="ajuda mapa__nota" id="mapa-nota"></p>
          <div class="grade" style="margin-top:16px">
            ${campo('endereco.exibir', 'Mostrar nos anúncios', { cls: 'c6', opcoes: [['bairro', 'Só o bairro (recomendado)'], ['rua', 'Rua, sem o número'], ['completo', 'Endereço completo']], ajuda: 'O endereço completo fica só no cadastro, a não ser que você mude aqui.' })}
          </div></div></section>
        <section class="etapa" data-etapa="2">
          <div class="cartao bloco"><h2>Áreas e cômodos</h2><div class="grade">
            ${campo('area', 'Área privativa (m²)', { tipo: 'number', cls: 'c3' })}
            ${campo('areaTotal', 'Área total (m²)', { tipo: 'number', cls: 'c3' })}
            ${campo('anoConstrucao', 'Ano de construção', { tipo: 'number', cls: 'c3', attrs: 'min="1800" max="2100" step="1"' })}
            ${campo('posicaoSol', 'Sol', { cls: 'c3', opcoes: [['', '—'], 'Manhã', 'Tarde', 'Manhã e tarde', 'Dia todo'] })}
            ${campo('quartos', 'Quartos', { tipo: 'number', cls: 'c2', attrs: 'step="1"' })}
            ${campo('suites', 'Suítes', { tipo: 'number', cls: 'c2', attrs: 'step="1"' })}
            ${campo('banheiros', 'Banheiros', { tipo: 'number', cls: 'c2', attrs: 'step="1"' })}
            ${campo('vagas', 'Vagas (total)', { tipo: 'number', cls: 'c2', attrs: 'step="1"' })}
            ${campo('vagasCobertas', 'Vagas cobertas', { tipo: 'number', cls: 'c2', attrs: 'step="1"', opcional: true })}
            ${campo('documentacao', 'Documentação', { cls: 'c3', opcoes: [['', '—'], 'Escriturada', 'Escritura em andamento', 'Promessa de compra e venda', 'Inventário'] })}
            ${campo('situacao', 'Situação financeira', { cls: 'c3', opcoes: [['', '—'], 'Quitado', 'Financiado', 'Aceita financiamento'] })}
            ${campo('padrao', 'Padrão', { cls: 'c3', opcoes: [['', '—'], 'Simples', 'Médio', 'Alto', 'Luxo'] })}
            ${campo('andar', 'Andar', { tipo: 'number', cls: 'c2', attrs: 'step="1"', opcional: true })}
            ${campo('elevadores', 'Elevadores', { tipo: 'number', cls: 'c2', attrs: 'step="1"', opcional: true })}
            ${campo('construtora', 'Construtora', { cls: 'c5', opcional: true })}
          </div></div>
          <div class="cartao bloco"><h2>Características</h2><p class="ajuda">Aparecem na página do imóvel e, quando o portal tem o item correspondente, no anúncio.</p>
          ${Object.entries(CARACTERISTICAS).map(([g, itens]) => `<div class="grupo-car"><h3>${esc(g)}</h3><div class="opcoes">${Object.keys(itens).map((c) => `<label class="opcao"><input type="checkbox" name="car" value="${esc(c)}"><span>${esc(c)}</span></label>`).join('')}</div></div>`).join('')}
          <div class="grade">${campo('outras', 'Outras características', { cls: 'c12', ph: 'Separe por vírgula. Ex.: horta, poço artesiano, casa de caseiro', opcional: true })}</div>
          </div></section>
        <section class="etapa" data-etapa="3">
          <div class="cartao bloco"><h2>Valores</h2><p class="ajuda">Deixe em branco o que não se aplica.</p><div class="grade">
            ${campo('preco', 'Valor de venda', { tipo: 'dinheiro', cls: 'c4', prefixo: 'R$' })}
            ${campo('precoLocacao', 'Aluguel mensal', { tipo: 'dinheiro', cls: 'c4', prefixo: 'R$' })}
            ${campo('condominio', 'Condomínio mensal', { tipo: 'dinheiro', cls: 'c4', prefixo: 'R$' })}
            ${campo('iptu', 'IPTU', { tipo: 'dinheiro', cls: 'c4', prefixo: 'R$' })}
            ${campo('iptuPeriodo', 'IPTU é', { cls: 'c4', opcoes: [['', 'A confirmar'], ['anual', 'Anual'], ['mensal', 'Mensal']] })}
          </div></div>
          <div class="cartao bloco bloco--privado"><h2>O que o proprietário aceita</h2><p class="ajuda">Só a equipe vê, na ficha do imóvel.</p><div class="opcoes">${ACEITA.map((c) => `<label class="opcao"><input type="checkbox" name="aceita" value="${esc(c)}"><span>${esc(c)}</span></label>`).join('')}</div></div>
          <div class="cartao bloco bloco--privado"><h2>Comissão</h2><p class="ajuda">Só a equipe vê. Não vai para o site nem para os portais.</p><div class="grade">
            ${campo('captacao.comissao', 'Porcentagem da comissão', { cls: 'c4', prefixo: '%', ph: 'Ex.: 6', attrs: 'inputmode="decimal" autocomplete="off" maxlength="6"' })}
            <div class="campo c8"><span>Valor da comissão</span><output class="calculo" id="comissao-valor" for="f-captacao-comissao f-preco"></output><small id="comissao-ajuda"></small></div>
          </div></div>
          <div class="cartao bloco bloco--privado"><h2>Proprietário e captação</h2><p class="ajuda">Só a equipe vê. Não vai para o site nem para os portais.</p><div class="grade">
            ${campo('proprietario.nome', 'Proprietário', { cls: 'c6' })}
            ${campo('proprietario.telefone', 'Telefone do proprietário', { cls: 'c3', tipo: 'tel' })}
            ${campo('proprietario.email', 'E-mail do proprietário', { cls: 'c3', tipo: 'email' })}
            ${campo('captacao.captador', 'Captado por', { cls: 'c6' })}
            ${campo('captacao.data', 'Data da captação', { cls: 'c6', tipo: 'date' })}
            <label class="marcar c12"><input type="checkbox" data-campo="captacao.exclusividade"> Captação com exclusividade</label>
            ${campo('proprietario.observacoes', 'Observações', { tipo: 'textarea', cls: 'c12', attrs: 'style="min-height:90px"', ph: 'Chaves, horários de visita, condições de negociação…' })}
          </div></div></section>
        <section class="etapa" data-etapa="4"><div class="cartao bloco">
          <label class="solta" id="solta" tabindex="0">${ico('foto', 32)}<strong>Arraste as fotos aqui ou clique para escolher</strong><span>JPG ou PNG. Envie em boa resolução; o sistema reduz o tamanho.</span><input type="file" id="arquivos" accept="image/jpeg,image/png,image/webp,image/heic" multiple hidden></label>
          <div id="aviso-fotos"></div>
          <div class="fotos" id="fotos"></div>
        </div></section>
        <section class="etapa" data-etapa="5">
          <div class="cartao bloco"><h2>Título e descrição</h2><p class="ajuda">Escreva como a Vertente fala: fatos concretos, sem exagero. Deixe uma linha em branco entre parágrafos.</p><div class="grade">
            ${campo('titulo', 'Título do anúncio', { cls: 'c12', attrs: 'maxlength="90" required', ph: 'Ex.: Casa com piscina, jardim e vista para as montanhas', ajuda: 'Até 90 caracteres. Sem caixa alta e sem "oportunidade imperdível".' })}
            ${campo('descricao', 'Descrição', { tipo: 'textarea', cls: 'c12', attrs: 'maxlength="3000"', ph: 'Comece pelo que diferencia o imóvel: localização, vista, terreno, lazer. Depois cômodos e acabamento. Termine com documentação.' })}
            <small class="contador c12" id="contador"></small>
            ${campo('selo', 'Selo no card', { cls: 'c4', opcoes: [['', 'Nenhum'], 'Novo', 'Exclusivo', 'Oportunidade', 'Reduziu o preço'] })}
            ${campo('video', 'Vídeo do YouTube', { cls: 'c8', ph: 'Cole o link do vídeo', opcional: true })}
          </div></div>
          ${admin() ? '' : `<div class="aviso aviso--info">${ico('info')}<div><p>O imóvel fica como rascunho até um administrador conferir e liberar. Depois disso, só ele altera.</p></div></div>`}
          <div class="cartao bloco" ${admin() ? '' : 'style="display:none"'}><h2>Publicação</h2><p class="ajuda">Só imóveis com status <b>Ativo</b> saem no site e nos portais. Vendidos, alugados e inativos saem do ar na próxima publicação.</p>
          <div class="grade" style="margin-bottom:16px">
            ${campo('status', 'Status', { cls: 'c6', opcoes: Object.entries(STATUS) })}
          </div>
          <div class="canais-form">
            <div class="canal-form"><div><strong>Site da Vertente</strong><p>${esc(dominio().replace('https://', ''))}</p></div><label class="chave"><input type="checkbox" data-campo="publicar.site" aria-label="Publicar no site"><span></span></label></div>
            <div class="canal-form"><div><strong>Portais: ZAP, VivaReal e OLX</strong><p>Pelo arquivo XML do Grupo OLX. Exige contrato com o portal.</p></div><label class="chave"><input type="checkbox" data-campo="publicar.portais" aria-label="Publicar nos portais"><span></span></label></div>
            <div class="canal-form"><div><strong>Destaque na home</strong><p>Entra na aba “Destaques” da Seleção Vertente.</p></div><label class="chave"><input type="checkbox" data-campo="destaque" aria-label="Destaque na home"><span></span></label></div>
          </div>
          <div class="grade" style="margin-top:16px">${campo('publicar.tipoAnuncio', 'Tipo de anúncio nos portais', { cls: 'c6', opcoes: [['STANDARD', 'Padrão'], ['PREMIUM', 'Destaque'], ['SUPER_PREMIUM', 'Super destaque']], ajuda: 'Depende da cota de destaques do seu plano no portal.' })}</div>
          </div></section>
      </div>
      <footer class="cad__pe">
        <button type="button" class="btn btn--texto" data-sair>${ico('sair', 18)} Sair</button>
        <span class="barra-salvar__estado" id="estado" role="status">${existente ? `Salvo em ${esc(dataHora(existente.atualizadoEm))}` : 'Ainda não salvo'}</span>
        <button type="button" class="btn btn--contorno" id="anterior">Voltar</button>
        <button type="submit" class="btn btn--contorno" id="salvar">Salvar</button>
        <button type="button" class="btn btn--vinho" id="proximo">Próximo ${ico('dir', 18)}</button>
      </footer>
    </form>
    <aside class="cad__lado" id="lado" aria-label="Resumo do imóvel"></aside>
    </div>
    <datalist id="bairros">${[...new Set(['Agriões', 'Alto', 'Carlos Guinle', 'Comary', 'Golfe', 'Granja Comary', 'Iucas', 'Parque do Imbuí', 'Quebra Frascos', 'Várzea', 'Vale do Paraíso', 'Pimenteiras', 'Bom Retiro', 'Taumaturgo', ...[...S.imoveis.values()].map((i) => i.bairro).filter(Boolean)])].sort().map((b) => `<option value="${esc(b)}">`).join('')}</datalist>`;

  // Preencher
  $$('[data-campo]').forEach((el) => {
    const val = obter(d, el.dataset.campo);
    if (el.type === 'checkbox') el.checked = !!val;
    else if (el.type === 'radio') el.checked = el.value === val;
    else if ('dinheiro' in el.dataset) el.value = val == null ? '' : textoDinheiro(String(val).replace('.', ','));
    else if (el.id === 'f-captacao-comissao') el.value = val == null ? '' : String(val).replace('.', ',');
    else el.value = val ?? '';
  });
  $$('input[name="aceita"]').forEach((el) => { el.checked = (d.aceita || []).includes(el.value); });
  $$('input[name="car"]').forEach((el) => { el.checked = (d.caracteristicas || []).includes(el.value); });
  if (existente && d.status !== 'rascunho' && !STATUS[d.status]) $('#f-status').value = 'rascunho';

  const form = $('#form');
  // Endereço pelo CEP. O serviço recebe só o CEP. Rua e bairro digitados à mão não são trocados.
  const doCep = {}; let ultimoCep = '';
  async function preencherCep(n) {
    if (n === ultimoCep) return; ultimoCep = n;
    const aviso = $('#f-endereco-cep').closest('.campo').querySelector('small');
    if (n.length < 8) { aviso.textContent = 'Preenche rua, bairro e cidade.'; return; }
    aviso.textContent = 'Buscando…';
    let r;
    try { const q = await fetch(`https://viacep.com.br/ws/${n}/json/`, { signal: AbortSignal.timeout(8000) }); if (!q.ok) throw 0; r = await q.json(); } catch (e) { r = null; }
    if (ultimoCep !== n || !aviso.isConnected) return;
    if (!r || r.erro) { aviso.textContent = r ? 'CEP não encontrado. Confira ou preencha à mão.' : 'Busca fora do ar. Preencha à mão.'; if (!r) ultimoCep = ''; return; }
    const por = (nome, valor, sempre) => {
      const atual = String(obter(d, nome) || '').trim();
      if (!valor || (!sempre && atual && atual !== doCep[nome])) return;
      doCep[nome] = valor; definir(d, nome, valor); const el = $('#f-' + nome.replace(/\./g, '-')); el.value = valor; el.closest('.campo').classList.remove('campo--erro');
    };
    por('endereco.rua', r.logradouro); por('bairro', r.bairro); por('endereco.cidade', r.localidade, true); por('endereco.uf', r.uf, true);
    aviso.textContent = r.bairro && r.logradouro ? 'Endereço encontrado. Confira o bairro.' : 'CEP geral: complete o que faltou.';
    pintarMapa(); marcarSujo();
  }
  const marcarSujo = () => { S.form.sujo = true; $('#estado').textContent = 'Alterações não salvas'; atualizarLado(); };
  form.addEventListener('input', (e) => {
    const el = e.target;
    if (el.name === 'categoria') {
      categoria = el.value; const tipos = CATEGORIAS[categoria][2];
      if (!tipos.includes(d.tipo)) d.tipo = tipos.length === 1 ? tipos[0] : '';
      pintarInicio(); tipoMuda(); return marcarSujo();
    }
    if ('dinheiro' in el.dataset) mascararDinheiro(el);
    if (el.dataset.campo) {
      let val = el.type === 'checkbox' ? el.checked : el.value;
      if ('dinheiro' in el.dataset) val = lerDinheiro(val);
      else if (NUMERICOS.has(el.dataset.campo)) val = numOuNulo(String(val).replace('%', ''));
      definir(d, el.dataset.campo, val);
      el.closest('.campo')?.classList.remove('campo--erro');
    }
    if (el.name === 'tipo' || el.name === 'negocio') { pintarInicio(); tipoMuda(); }
    if (el.name === 'aceita') d.aceita = $$('input[name="aceita"]:checked').map((c) => c.value);
    if (el.name === 'car') d.caracteristicas = $$('input[name="car"]:checked').map((c) => c.value);
    if (el.id === 'f-endereco-cep') { const n = el.value.replace(/\D/g, '').slice(0, 8); el.value = n.length > 5 ? n.slice(0, 5) + '-' + n.slice(5) : n; d.endereco.cep = el.value; preencherCep(n); }
    if (el.id === 'f-descricao') contar();
    if (el.id === 'f-preco' || el.id === 'f-captacao-comissao') calcularComissao();
    if (el.id === 'f-bairro' || el.dataset.campo?.startsWith('endereco.')) agendarMapa();
    marcarSujo();
  });
  const calcularComissao = () => {
    const pct = d.captacao.comissao, valido = pct > 0 && pct <= 100; const valor = valido && d.preco ? comissaoDe(d) : null;
    $('#comissao-valor').textContent = valor == null ? '—' : reais(valor);
    $('#comissao-ajuda').textContent = pct > 100 ? 'A porcentagem vai até 100.' : !d.preco ? 'Preencha o valor de venda para calcular.' : !valido ? 'Preencha a porcentagem para calcular.' : `${num(pct)}% de ${reais(d.preco)}`;
  };
  calcularComissao();
  // Mapa só da equipe. O iframe é trocado inteiro para não encher o botão Voltar do navegador.
  let esperaMapa, mapaAtual = '';
  const pintarMapa = () => {
    const box = $('#mapa'); if (!box || S.form?.etapa !== 1) return;
    const e = d.endereco, txt = (v) => String(v || '').trim(); const cep = /^\d{5}-?\d{3}$/.test(txt(e.cep)) ? txt(e.cep) : '';
    const cidade = `${txt(e.cidade) || 'Teresópolis'} - ${txt(e.uf) || 'RJ'}`; const rua = txt(e.rua), bairro = txt(d.bairro);
    const q = (rua ? [rua, txt(e.numero), bairro, cidade, cep, 'Brasil'] : cep ? [cep, cidade, 'Brasil'] : [bairro && `Bairro ${bairro}`, cidade, 'Brasil']).filter(Boolean).join(', ');
    const zoom = rua && txt(e.numero) ? 17 : rua || cep ? 16 : bairro ? 14 : 12;
    $('#mapa-nota').textContent = 'Este mapa só a equipe vê. ' + { bairro: 'No site, o mapa mostra só o bairro.', rua: 'No site, o mapa mostra a rua, sem o número.', completo: 'No site, o mapa mostra o endereço completo.' }[e.exibir || 'bairro'];
    if (q === mapaAtual) return; mapaAtual = q;
    const f = document.createElement('iframe'); f.title = 'Mapa do imóvel'; f.referrerPolicy = 'no-referrer-when-downgrade'; f.allowFullscreen = true;
    f.src = `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=${zoom}&hl=pt-BR&output=embed`;
    box.replaceChildren(f);
  };
  const agendarMapa = () => { clearTimeout(esperaMapa); esperaMapa = setTimeout(pintarMapa, 900); };
  const contar = () => { const n = (d.descricao || '').length; $('#contador').textContent = `${n} de 3.000 caracteres${n && n < 300 ? ' · descrições com mais de 300 caracteres convertem melhor nos portais' : ''}`; };
  contar();
  let categoria = categoriaDe(d.tipo);
  const pintarInicio = () => {
    $$('[name=categoria]').forEach((el) => { el.checked = el.value === categoria; });
    $('#tipos').innerHTML = categoria ? cartoes('tipo', CATEGORIAS[categoria][2].map((x) => [x, x]), 'data-campo="tipo"') : '';
    $$('[name=tipo]').forEach((el) => { el.checked = el.value === d.tipo; });
    $('#b-tipo').hidden = !categoria; $('#b-negocio').hidden = !d.tipo; $('#b-codigo').hidden = !(d.tipo && d.negocio);
    $('#f-preco').closest('.campo').hidden = d.negocio === 'locacao'; $('#f-precoLocacao').closest('.campo').hidden = d.negocio === 'venda';
  };
  const tipoMuda = () => { const semCom = SEM_COMODOS.includes(d.tipo); ['quartos', 'suites', 'banheiros', 'vagasCobertas'].forEach((n) => { $('#f-' + n).closest('.campo').hidden = semCom; }); };
  pintarInicio(); tipoMuda();

  // Etapas: as seguintes ficam travadas até escolher tipo e operação.
  const travado = () => !(d.tipo && d.negocio);
  const focar = (onde) => { const el = onde && $(onde); if (!el) return; el.scrollIntoView({ block: 'center' }); el.focus({ preventScroll: true }); };
  function irPara(k, onde) {
    if (k > 0 && travado()) { k = 0; onde = !d.tipo ? (categoria ? '#p-tipo' : '#p-categoria') : '#p-negocio'; toast('Escolha a categoria, o tipo e a operação para continuar.'); }
    S.form.etapa = k;
    $$('.etapa').forEach((x) => { x.hidden = Number(x.dataset.etapa) !== k; });
    $('#cad-n').textContent = `Etapa ${k + 1} de ${PASSOS.length}`; $('#cad-titulo').textContent = PASSOS[k][1]; $('#cad-sub').textContent = PASSOS[k][2];
    $('#anterior').hidden = k === 0; $('#proximo').hidden = k === PASSOS.length - 1;
    $('#salvar').classList.toggle('btn--vinho', k === PASSOS.length - 1); $('#salvar').classList.toggle('btn--contorno', k !== PASSOS.length - 1);
    $('#cad-meio').scrollTop = 0; scrollTo(0, 0); $(`.passo[data-ir="${k}"]`).scrollIntoView({ block: 'nearest', inline: 'center' });
    pintarMapa(); atualizarLado();
    if (onde) focar(onde);
  }
  let todasSugestoes = false;
  function atualizarLado() {
    const f = faltas(d), q = qualidade(d), k = S.form.etapa;
    $$('.passo').forEach((b, n) => {
      const c = f.filter((x) => x.etapa === n).length; const preso = n > 0 && travado();
      b.classList.toggle('passo--preso', preso); if (n === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      $('.passo__n', b).innerHTML = preso ? ico('cadeado', 16) : c ? `<b title="Itens que faltam">${c}</b>` : q.sugestoes.some((x) => x.etapa === n) ? '' : `<i>${ico('ok', 18)}</i>`;
    });
    const capa = d.fotos[0]; const preco = d.negocio === 'locacao' ? d.precoLocacao && `${moeda(d.precoLocacao)}/mês` : d.preco && moeda(d.preco);
    const temComissao = d.preco && d.captacao.comissao > 0 && d.captacao.comissao <= 100;
    const ir = (x, dentro) => `<button type="button" data-ir="${x.etapa}" data-onde="${esc(x.onde)}">${dentro}${ico('dir', 16)}</button>`;
    const arco = 2 * Math.PI * 20;
    $('#lado').innerHTML = `<div class="cartao previa">${capa ? `<img src="${capa._previa || blobUrl(capa.pequena || capa.marcada)}" alt="">` : `<div class="previa__vazia">${ico('foto', 26)}<span>A capa aparece aqui</span></div>`}
        <div class="previa__texto"><b>${esc(d.titulo || 'Novo imóvel')}</b><span>${esc([d.tipo, d.bairro].filter(Boolean).join(' · '))}</span><strong>${preco || 'Valor ainda não informado'}</strong>${temComissao ? `<span class="previa__comissao">Comissão: <b>${reais(comissaoDe(d))}</b> (${num(d.captacao.comissao)}%)</span>` : ''}</div></div>
      <div class="lado__bloco"><h2>Falta para publicar <b>${f.length}</b></h2>${f.length ? f.map((x) => ir(x, `<span>${esc(x.texto)}</span>`)).join('') : '<p>Nada. O imóvel está completo.</p>'}</div>
      <div class="cartao lado__nota"><div class="nota"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20"/><circle cx="24" cy="24" r="20" stroke-dasharray="${q.nota / 100 * arco} ${arco}" transform="rotate(-90 24 24)"/></svg><b>${q.nota}</b></div>
        <div><span>Qualidade do anúncio</span><strong>${q.nota >= 80 ? 'Ótimo' : q.nota >= 50 ? 'Bom, dá para melhorar' : 'Pode melhorar'}</strong><span>${q.feitos} de ${q.total} itens completos</span></div>
        <div class="lado__sug">${q.sugestoes.slice(0, todasSugestoes ? 99 : 3).map((x) => ir(x, `<em>+${x.pontos}</em><span>${esc(x.texto)}</span>`)).join('')}${q.sugestoes.length > 3 ? `<button type="button" class="lado__mais" data-mais>${todasSugestoes ? 'Ver menos' : `Ver todas as ${q.sugestoes.length} sugestões`}</button>` : ''}</div></div>
      <div class="cartao lado__status"><span class="etiqueta st-${esc(d.status)}">${esc(STATUS[d.status] || d.status)}</span><span>${d.status !== 'ativo' ? 'Não aparece no site' : ['publicar.site', 'publicar.portais'].map((c, n) => obter(d, c) && ['Site', 'Portais'][n]).filter(Boolean).join(' e ') || 'Nenhum canal ligado'}</span></div>`;
  }
  $('.cad').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ir != null) irPara(Number(b.dataset.ir), b.dataset.onde);
    else if ('mais' in b.dataset) { todasSugestoes = !todasSugestoes; atualizarLado(); }
  });
  $('#anterior').addEventListener('click', () => irPara(S.form.etapa - 1));
  // Rascunho é salvo ao avançar. Imóvel já ativo só muda quando a pessoa clica em Salvar.
  $('#proximo').addEventListener('click', () => {
    const k = S.form.etapa + 1;
    if (!travado() && S.form.sujo && !S.form.ocupado && d.status === 'rascunho' && (!existente || existente.status === 'rascunho')) salvarForm(k); else irPara(k);
  });

  // Fotos
  const numeroDaFoto = new WeakMap(); let ultimaFoto = 0;
  const idFoto = (f) => { if (!numeroDaFoto.has(f)) numeroDaFoto.set(f, ++ultimaFoto); return numeroDaFoto.get(f); };
  const progresso = (texto, passo) => `<div class="foto__progresso"><div>${passo < 3 ? '<i class="foto__giro"></i>' : ''}<span>${esc(texto)}</span><span class="foto__passos" aria-hidden="true">${[1, 2, 3].map((n) => `<b class="${n <= passo ? 'on' : ''}"></b>`).join('')}</span></div></div>`;
  const pintarFotos = () => redesenhar($('#fotos'), '.foto', 'f', desenharFotos);
  const desenharFotos = () => {
    const box = $('#fotos');
    box.innerHTML = d.fotos.map((f, k) => `
      <div class="foto" data-k="${k}" data-f="${idFoto(f)}">
        <div class="foto__img">${f._antes ? `<img class="foto__antes" src="${f._antes}" alt="">` : ''}<img ${f._antes ? 'class="foto__final"' : ''} src="${f._previa || blobUrl(f.pequena || f.marcada)}" alt="">
          ${k === 0 ? '<span class="foto__selo">CAPA</span>' : ''}${!f.marcada && !f._processando ? '<span class="foto__selo foto__selo--alerta">SEM MARCA</span>' : ''}
          ${f._processando ? progresso(f._processando, f._processando === 'Na fila…' ? 1 : 2) : f._antes ? progresso('✓ Pronta', 3) : ''}</div>
        <div class="foto__corpo"><input type="text" value="${esc(f.legenda)}" placeholder="Legenda (ex.: piscina e jardim)" data-leg="${k}" maxlength="80" aria-label="Legenda da foto ${k + 1}">
          <div class="foto__acoes">
            <span><button type="button" class="icone" data-acao="esq" ${k === 0 ? 'disabled' : ''} aria-label="Mover para a esquerda">${ico('esq', 18)}</button><button type="button" class="icone" data-acao="dir" ${k === d.fotos.length - 1 ? 'disabled' : ''} aria-label="Mover para a direita">${ico('dir', 18)}</button><button type="button" class="icone" data-acao="capa" ${k === 0 ? 'disabled' : ''} aria-label="Usar como capa" title="Usar como capa">${ico('estrela', 18)}</button></span>
            <button type="button" class="icone" data-acao="remover" aria-label="Remover foto">${ico('lixo', 18)}</button>
          </div></div></div>`).join('');
    d.fotos.filter((f) => f._antes).forEach((f) => trocarFoto($(`[data-f="${idFoto(f)}"]`, box), f, () => {
      const c = $(`[data-f="${idFoto(f)}"]`, box); $$('.foto__antes, .foto__progresso', c || box.cloneNode()).forEach((x) => x.remove()); $('.foto__final', c || box.cloneNode())?.classList.remove('foto__final');
    }));
    const semMarca = d.fotos.filter((f) => !f.marcada && !f._processando).length;
    $('#aviso-fotos').innerHTML = semMarca ? `<div class="aviso aviso--alerta" style="margin-top:14px">${ico('alerta')}<div><p>${semMarca} ${semMarca === 1 ? 'foto está' : 'fotos estão'} sem marca d’água.</p><p><button type="button" class="btn btn--contorno btn--pequeno" id="aplicar-marca" style="margin-top:6px">Aplicar marca d’água agora</button></p></div></div>` : '';
    $('#aplicar-marca')?.addEventListener('click', aplicarPendentes);
    atualizarLado();
  };
  pintarFotos();
  async function aplicarPendentes() {
    const alvo = d.fotos.filter((f) => !f.marcada);
    for (const f of alvo) {
      f._processando = 'Aplicando marca…'; pintarFotos();
      try { Object.assign(f, await remarcar(f)); } catch (e) { toast(erroAsset(e)); }
      delete f._processando; pintarFotos();
    }
    marcarSujo();
  }
  async function adicionar(files) {
    const lista = [...files].filter((f) => /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic)$/i.test(f.name));
    if (!lista.length) return;
    S.form.ocupado++; $('#salvar').disabled = true;
    const itens = lista.map((file) => ({ file, f: { original: null, marcada: null, legenda: '', _previa: URL.createObjectURL(file), _processando: 'Na fila…' } }));
    itens.forEach(({ f }) => d.fotos.push(f));
    pintarFotos(); marcarSujo();
    for (const { file, f } of itens) {
      f._processando = 'Aplicando marca e enviando…'; pintarFotos();
      try {
        Object.assign(f, await processarArquivo(file));
        f._antes = f._previa; delete f._previa; // a prévia fica por baixo até a foto final carregar
      } catch (e) {
        toast(file.name + ': ' + erroAsset(e), 5000);
        d.fotos.splice(d.fotos.indexOf(f), 1);
      }
      delete f._processando; pintarFotos();
    }
    S.form.ocupado--; if (!S.form.ocupado) $('#salvar').disabled = false;
  }
  $('#arquivos').addEventListener('change', (e) => { adicionar(e.target.files); e.target.value = ''; });
  const solta = $('#solta');
  solta.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#arquivos').click(); } });
  ['dragenter', 'dragover'].forEach((t) => solta.addEventListener(t, (e) => { e.preventDefault(); solta.classList.add('arrastando'); }));
  ['dragleave', 'drop'].forEach((t) => solta.addEventListener(t, (e) => { e.preventDefault(); solta.classList.remove('arrastando'); }));
  solta.addEventListener('drop', (e) => adicionar(e.dataTransfer.files));
  $('#fotos').addEventListener('input', (e) => { const k = e.target.dataset.leg; if (k != null) { d.fotos[k].legenda = e.target.value; marcarSujo(); } });
  $('#fotos').addEventListener('click', (e) => {
    const b = e.target.closest('[data-acao]'); if (!b) return;
    const k = Number(b.closest('.foto').dataset.k); const f = d.fotos;
    if (f[k]._processando) return;
    if (b.dataset.acao === 'esq') [f[k - 1], f[k]] = [f[k], f[k - 1]];
    if (b.dataset.acao === 'dir') [f[k + 1], f[k]] = [f[k], f[k + 1]];
    if (b.dataset.acao === 'capa') f.unshift(f.splice(k, 1)[0]);
    if (b.dataset.acao === 'remover') { const [r] = f.splice(k, 1); S.form.removidas.push(r); }
    pintarFotos(); marcarSujo();
  });

  irPara(S.form.etapa);
  if (S.acabouDeSalvar) botaoSalvo($('#salvar')); S.acabouDeSalvar = false;

  // Salvar. Com "seguir", é o salvamento do rascunho ao avançar de etapa.
  form.addEventListener('submit', (e) => { e.preventDefault(); salvarForm(); });
  let salvando = false;
  async function salvarForm(seguir) {
    if (salvando) return;
    if (travado()) return irPara(1);
    if (S.form.ocupado) return toast('Aguarde as fotos terminarem de enviar.');
    const erros = [];
    const erro = (nome, msg) => { const el = $('#f-' + nome.replace(/\./g, '-')); const c = el?.closest('.campo'); if (c) { c.classList.add('campo--erro'); const s = c.querySelector('.campo__erro'); s.hidden = false; s.textContent = msg; } erros.push(el); };
    $$('.campo--erro').forEach((c) => c.classList.remove('campo--erro'));
    d.codigo = String(d.codigo || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9][A-Z0-9_-]{0,19}$/.test(d.codigo)) erro('codigo', 'Use só letras, números, hífen ou sublinhado.');
    else if (!existente && (S.imoveis.has(d.codigo) || S.codigos.includes(d.codigo))) erro('codigo', 'Já existe um imóvel com esse código.');
    if (d.status === 'ativo') {
      if (!d.titulo?.trim()) erro('titulo', 'Obrigatório para publicar.');
      if (!d.bairro?.trim()) erro('bairro', 'Obrigatório para publicar.');
      if (d.negocio !== 'locacao' && !d.preco) erro('preco', 'Informe o valor de venda.');
      if (d.negocio !== 'venda' && !d.precoLocacao) erro('precoLocacao', 'Informe o aluguel.');
    }
    if (d.captacao.comissao != null && (d.captacao.comissao < 0 || d.captacao.comissao > 100)) erro('captacao.comissao', 'Use um número de 0 a 100.');
    if (d.suites != null && d.quartos != null && d.suites > d.quartos) erro('suites', 'Mais suítes do que quartos.');
    if (d.video && !/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(d.video)) erro('video', 'Cole um link do YouTube começando com https://');
    if (erros.length) { const el = erros[0]; if (el) irPara(Number(el.closest('.etapa').dataset.etapa), '#' + el.id); toast('Confira os campos destacados.'); return; }

    const salvar = clone(d);
    salvar.fotos = d.fotos.filter((f) => f.original || f.marcada).map(({ original, marcada, pequena, legenda, marcaEm }) => ({ original, marcada, pequena, legenda: legenda || '', marcaEm: marcaEm || null }));
    salvar.bairro = (salvar.bairro || '').trim(); salvar.titulo = (salvar.titulo || '').trim();
    const travar = (x) => { salvando = x; $('#salvar').disabled = $('#proximo').disabled = x; form.inert = x; };
    travar(true); $('#estado').textContent = 'Salvando…'; if (seguir == null) botaoSalvando($('#salvar'));
    try {
      try { await S.banco.salvarImovel(salvar, S.form.base); }
      catch (err) {
        if (err.code !== 'conflito') throw err;
        if (!existente) {
          await recarregar().catch(() => {}); d.codigo = proximoCodigo(); $('#f-codigo').value = d.codigo;
          throw new Error(`Outra pessoa acabou de usar esse código. Troquei para ${d.codigo}: salve de novo.`);
        }
        if (!confirm('Outra pessoa salvou este imóvel enquanto você editava. Substituir a versão dela pela sua?')) throw new Error('Não salvo: a versão da outra pessoa foi mantida.');
        await S.banco.salvarImovel(salvar, null, true);
      }
    } catch (err) {
      travar(false); $('#estado').textContent = 'Não foi salvo'; voltarBotao($('#salvar'));
      return toast(err.message, 6000);
    }
    // Apagar do armazenamento as fotos removidas e as versões antigas da marca
    const usadas = new Set(salvar.fotos.flatMap(idsDaFoto));
    await apagarFotos([...S.uploadsSessao].filter((id) => !usadas.has(id)));
    await aposentarFotos((existente?.fotos || []).map((f) => Object.fromEntries(Object.entries(f).filter(([k, id]) => ['original', 'marcada', 'pequena'].includes(k) && !usadas.has(id))))).catch(() => {});
    S.uploadsSessao.clear();
    S.irEtapa = seguir ?? S.form.etapa; S.form = null;
    await recarregar().catch(() => {});
    S.acabouDeSalvar = seguir == null;
    // O aviso fica sobre o rodapé: espera o "Salvo" do botão terminar.
    if (seguir == null) avisarDepois(salvar.status === 'ativo' ? 'Imóvel salvo. Para aparecer no site, use Publicar.' : admin() ? 'Imóvel salvo.' : 'Imóvel salvo. Um administrador vai conferir e liberar.');
    location.hash = '#/imovel/' + encodeURIComponent(salvar.codigo);
    if (existente) rota();
  }
  const sairDoForm = async () => {
    if (S.form.sujo && !confirm('Descartar as alterações?')) return;
    await descartarUploads(); S.form = null; location.hash = '#/imoveis';
  };
  $$('[data-sair]').forEach((b) => b.addEventListener('click', sairDoForm));
  $('#excluir')?.addEventListener('click', async () => {
    if (!confirm(`Excluir o imóvel ${existente.codigo} e as fotos dele? Isso não pode ser desfeito. Se ele foi vendido, prefira mudar o status para Vendido.`)) return;
    try {
      await S.banco.excluirImovel(existente.codigo);
      await aposentarFotos(existente.fotos || []).catch(() => {});
      await descartarUploads();
      S.form = null; await recarregar().catch(() => {}); toast('Imóvel excluído.'); location.hash = '#/imoveis';
    } catch (e) { toast(e.message); }
  });
}
async function descartarUploads() {
  const salvos = new Set([...S.imoveis.values()].flatMap((i) => (i.fotos || []).flatMap(idsDaFoto)));
  await apagarFotos([...S.uploadsSessao].filter((id) => !salvos.has(id)));
  S.uploadsSessao.clear();
}

// ---------------------------------------------------------------- publicação
const dominio = () => String(S.config.dominio || '').replace(/\/+$/, '');
// O painel mora no mesmo endereço do site: o link vale hoje e continua valendo quando o domínio próprio for ligado.
const urlNoSite = (i) => location.origin + caminhoImovel(i);
const publicaveis = (canal) => [...S.imoveis.values()].filter((i) => i.status === 'ativo' && i.publicar?.[canal]);
// Fotografia do que deveria estar no ar: se mudar em relação à última publicação, há algo a publicar.
const retrato = () => Object.fromEntries([...new Set([...publicaveis('site'), ...publicaveis('portais')])].map((i) => [i.codigo, i.atualizadoEm]));
function mudancas() {
  const antes = S.publicacao.itens || {}, depois = retrato();
  return [...new Set([...Object.keys(antes), ...Object.keys(depois)])].filter((c) => antes[c] !== depois[c])
    .map((c) => [c, !antes[c] ? 'entra no ar' : !depois[c] ? 'sai do ar' : 'atualizado']);
}

function telaPublicar() {
  const site = publicaveis('site'), portais = publicaveis('portais');
  const comPend = [...new Set([...site, ...portais])].map((i) => [i, pendencias(i)]).filter(([, p]) => p.length);
  const mud = mudancas(); const pub = S.publicacao;
  $('#vista').innerHTML = `
    <div class="topo-mobile">Vertente</div>
    <header class="cabeca"><div><h1>Publicar</h1><p>Envie as mudanças do cadastro para o site e para os portais.</p></div></header>
    <div class="duas-colunas">
      <div>
        <section class="cartao bloco"><h2>O que vai ser publicado</h2>
          <div class="resumo" style="grid-template-columns:repeat(2,1fr);margin:14px 0 0">
            <div class="cartao"><strong>${site.length}</strong><span>imóveis no site</span></div>
            <div class="cartao"><strong>${portais.length}</strong><span>imóveis nos portais</span></div>
          </div>
          <p class="ajuda" style="margin:14px 0">Entram apenas imóveis com status <b>Ativo</b> e o canal ligado. ${pub.ultima ? `Última publicação: ${esc(new Date(pub.ultima).toLocaleString('pt-BR'))}.` : 'Nenhuma publicação feita ainda.'}</p>
          ${mud.length ? `<ul class="lista-pend">${mud.map(([c, t]) => `<li><b>${esc(c)}</b><span>${t}</span></li>`).join('')}</ul>` : `<div class="aviso aviso--ok">${ico('ok')}<p>Nenhum imóvel mudou desde a última publicação.</p></div>`}
          <div style="margin-top:18px"><button class="btn btn--vinho" id="publicar" ${pub.hook && S.banco.modo !== 'teste' ? '' : 'disabled'}>${ico('enviar', 18)} Publicar agora</button></div>
          ${S.banco.modo === 'teste' ? '<p class="ajuda" style="margin:12px 0 0">No modo de teste nada é publicado.</p>' : pub.hook ? '' : '<p class="ajuda" style="margin:12px 0 0">Falta preencher o link de publicação em <a href="#/config">Configurações</a>.</p>'}
        </section>
        <section class="cartao bloco"><h2>Pendências</h2>
          ${comPend.length ? `<p class="ajuda">Esses imóveis vão ser publicados, mas o anúncio fica mais fraco ou pode ser recusado pelo portal.</p><ul class="lista-pend">${comPend.map(([i, p]) => `<li><span><b>${esc(i.codigo)}</b> · ${esc(p.join(' · '))}</span><a href="#/imovel/${encodeURIComponent(i.codigo)}">Corrigir</a></li>`).join('')}</ul>` : `<div class="aviso aviso--ok">${ico('ok')}<p>Nenhuma pendência nos imóveis ativos.</p></div>`}
        </section>
      </div>
      <section class="cartao bloco"><h2>Como funciona</h2>
        <ol class="passos" style="margin-top:16px">
          <li><div><b>Cadastre ou altere</b><p>Mudou preço, vendeu, captou? Salve no cadastro.</p></div></li>
          <li><div><b>Publique</b><p>O site é refeito com os imóveis ativos. Leva alguns minutos.</p></div></li>
          <li><div><b>Os portais leem sozinhos</b><p>ZAP, VivaReal e OLX buscam o arquivo <code>${esc(dominio())}/feeds/grupo-olx-vrsync.xml</code>. Esse endereço é cadastrado uma vez no Canal Pro.</p></div></li>
        </ol>
        <div class="aviso aviso--info" style="margin-top:18px">${ico('info')}<div><p>Antes do primeiro envio aos portais, peça ao suporte do Canal Pro para validar o arquivo. O CEP vai no arquivo; rua e número só vão se você escolher mostrá-los.</p></div></div>
      </section>
    </div>`;
  revelar($('#vista'), '.resumo strong');
  $('#publicar').addEventListener('click', async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try {
      // A hospedagem não devolve resposta legível ao navegador; por isso a mensagem fala em pedido enviado.
      await esvaziarLixeira().catch(() => {});
      await fetch(S.publicacao.hook, { method: 'POST', mode: 'no-cors' });
      const novo = { ...S.publicacao, ultima: agora(), itens: retrato() };
      await S.banco.salvarConfig('publicacao', novo); S.publicacao = novo;
      toast('Pedido enviado. Confira o site em alguns minutos.', 6000); telaPublicar();
    } catch (err) { toast('Não foi possível enviar o pedido. Tente de novo.', 5000); b.disabled = false; }
  });
}

// ---------------------------------------------------------------- tela: atendimentos (kanban)
const ORIGEM = { visita: 'Pediu visita', contato: 'Fale conosco', anuncie: 'Quer anunciar', manual: 'Cadastrado pela equipe' };
const ETAPAS = { novo: 'Novo', atendimento: 'Em contato', visita: 'Visita', proposta: 'Proposta', concluido: 'Fechado', descartado: 'Perdido' };
const ORDEM = ['novo', 'atendimento', 'visita', 'proposta', 'concluido'];
const OBJETIVOS = { '': 'Não informado', comprar: 'Comprar', alugar: 'Alugar', investir: 'Investir', vender: 'Vender ou anunciar' };
const TERMOMETRO = { '': 'Não definido', frio: 'Frio', morno: 'Morno', quente: 'Quente' };
const MOTIVOS = ['Parou de responder', 'Comprou ou alugou com outro', 'Preço', 'Desistiu', 'Não achou o que queria', 'Outro'];
const SIT_VISITA = { agendada: 'Agendada', realizada: 'Realizada', cancelada: 'Cancelada' };
const SIT_PROPOSTA = { enviada: 'Enviada', aceita: 'Aceita', recusada: 'Recusada' };
const hojeLocal = () => new Date().toLocaleDateString('sv-SE');
const diaBr = (d) => d.slice(0, 10).split('-').reverse().join('/');
const dataHora = (iso) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const opcoes = (mapa, atual) => Object.entries(mapa).map(([k, r]) => `<option value="${esc(k)}" ${k === (atual || '') ? 'selected' : ''}>${esc(r)}</option>`).join('');
const nomeEquipe = (id) => S.equipe.find((e) => e.user_id === id)?.nome || '';
const CANAIS = ['Carteira própria', 'WhatsApp', 'Ligação', 'Portal (ZAP, VivaReal, OLX)', 'Instagram', 'Indicação', 'Placa', 'Outro'];
const ROTULOS = { canal: 'Chegou por', modo: 'Visita', data: 'Data preferida', periodo: 'Período', assunto: 'Assunto', mensagem: 'Mensagem', preferencia: 'Prefere contato por', finalidade: 'Deseja', tipo: 'Tipo', bairro: 'Bairro', area: 'Área (m²)', quartos: 'Quartos', suites: 'Suítes', vagas: 'Vagas', valor: 'Valor pretendido', descricao: 'Descrição' };
// Dias sem movimentação até o cartão ganhar alerta. Fechado e Perdido não têm alerta.
const LIMITE_PARADO = { novo: 1, atendimento: 3, visita: 3, proposta: 3 };
const filtroLeads = { busca: '', origem: '', perdidos: false };
const fone = (t) => t.replace(/^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3');
const zapDe = (t) => t.length <= 11 ? '55' + t : t;
const valorLead = (k, v) => k === 'data' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v.split('-').reverse().join('/') : k === 'modo' ? (v === 'video' ? 'Por vídeo' : 'Presencial') : v;
const diasParado = (x) => Math.floor((Date.now() - new Date(x.movido_em || x.criado_em)) / 864e5);
const opcoesEtapa = (atual) => Object.entries(ETAPAS).map(([k, t]) => `<option value="${k}" ${k === atual ? 'selected' : ''}>${t}</option>`).join('');
const opcoesImovel = (atual) => `<option value="">Nenhum</option>${atual && !S.imoveis.has(atual) ? `<option selected value="${esc(atual)}">${esc(atual)} (fora do cadastro)</option>` : ''}${[...S.imoveis.values()].map((i) => `<option value="${esc(i.codigo)}" ${i.codigo === atual ? 'selected' : ''}>${esc(i.codigo)} · ${esc(i.titulo || 'Sem título')}</option>`).join('')}`;

function cartaoLead(x) {
  const i = S.imoveis.get(x.imovel_codigo); const capa = i?.fotos?.[0];
  const preco = i && (i.preco || i.precoLocacao); const d = diasParado(x); const aberto = x.situacao in LIMITE_PARADO; const hoje = hojeLocal();
  // Com próximo passo marcado, vale a data dele; sem data, vale o tempo parado.
  const passo = aberto && x.proximo_em; const parado = passo ? passo <= hoje : d >= LIMITE_PARADO[x.situacao];
  const alerta = !passo ? `${d === 1 ? '1 dia' : `${d} dias`} sem movimentação` : passo === hoje ? 'Próximo passo hoje' : `Atrasado desde ${diaBr(passo)}`;
  return `<article class="cartao kcard ${parado ? 'kcard--parado' : ''}" draggable="true" data-id="${esc(x.id)}">
    <button type="button" class="kcard__nome" data-abrir>${esc(x.nome)}</button>
    <span class="item__sub">${esc(x.dados?.canal || ORIGEM[x.origem] || x.origem)} · ${esc(quando(x.criado_em))}</span>
    ${x.termometro || nomeEquipe(x.responsavel) ? `<div class="kcard__tags">${x.termometro ? `<span class="termo termo--${esc(x.termometro)}">${TERMOMETRO[x.termometro]}</span>` : ''}${nomeEquipe(x.responsavel) ? `<span>${esc(nomeEquipe(x.responsavel))}</span>` : ''}</div>` : ''}
    ${x.imovel_codigo ? `<div class="kcard__imovel">${capa ? `<img src="${blobUrl(capa.pequena || capa.marcada)}" alt="" draggable="false" loading="lazy">` : ''}<div><b>${esc(i?.titulo || 'Imóvel ' + x.imovel_codigo)}</b><span>${esc(x.imovel_codigo)}${preco ? ' · ' + moeda(preco) : ''}</span></div></div>` : ''}
    ${x.anotacoes ? `<p class="kcard__nota">${esc(x.anotacoes)}</p>` : ''}
    ${parado ? `<p class="kcard__alerta">${ico('alerta', 15)} ${alerta}</p>` : passo ? `<p class="kcard__passo">Próximo passo: ${diaBr(passo)}</p>` : ''}
    <div class="kcard__pe"><a href="https://wa.me/${esc(zapDe(x.telefone))}" target="_blank" rel="noopener" draggable="false">${esc(fone(x.telefone))}</a>
      <select data-mover aria-label="Etapa de ${esc(x.nome)}">${opcoesEtapa(x.situacao)}</select></div>
  </article>`;
}

function telaContatos() {
  $('#vista').innerHTML = `
    <div class="topo-mobile">Vertente</div>
    ${carteira.abas('#/contatos')}
    <header class="cabeca"><div><h1>Atendimentos</h1><p>Arraste o cartão ou use a lista dele para mudar de etapa. Clique no nome para ver tudo e anotar.</p></div>
      <div class="cabeca__acoes"><button class="btn btn--contorno" id="atualizar">Atualizar</button><button class="btn btn--vinho" id="novo-lead">${ico('mais', 18)} Novo atendimento</button></div></header>
    <div class="filtros">
      <input type="search" class="campo-linha" id="l-busca" placeholder="Nome, telefone ou código do imóvel" aria-label="Buscar atendimento" value="${esc(filtroLeads.busca)}">
      <select class="campo-linha" id="l-ori" aria-label="Origem"><option value="">Todas as origens</option>${Object.entries(ORIGEM).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select>
      <label class="marcar"><input type="checkbox" id="l-perdidos" ${filtroLeads.perdidos ? 'checked' : ''}> Mostrar perdidos</label>
    </div>
    <div class="kanban" id="leads"></div>
    <dialog class="janela" id="janela-lead"></dialog>`;
  $('#l-ori').value = filtroLeads.origem;
  const quadro = $('#leads'), janela = $('#janela-lead');
  const pintar = () => { redesenhar(quadro, '.kcard', 'id', desenharQuadro); conhecer('lead', S.leads.map((x) => x.id)); destacarNovos(quadro, '.kcard', 'id', 'lead'); };
  const desenharQuadro = () => {
    const b = filtroLeads.busca.trim().toLowerCase(); const dig = b.replace(/\D/g, '');
    const l = S.leads.filter((x) => (!filtroLeads.origem || x.origem === filtroLeads.origem) &&
      (!b || x.nome.toLowerCase().includes(b) || x.imovel_codigo.toLowerCase().includes(b) || (dig.length > 2 && x.telefone.includes(dig))));
    const topo = quadro.scrollLeft;
    quadro.innerHTML = Object.entries(ETAPAS).filter(([k]) => k !== 'descartado' || filtroLeads.perdidos).map(([k, t]) => {
      const c = l.filter((x) => x.situacao === k).sort((a, z) => (z.movido_em || z.criado_em).localeCompare(a.movido_em || a.criado_em));
      const soma = c.reduce((s, x) => s + (Number(S.imoveis.get(x.imovel_codigo)?.preco) || 0), 0);
      return `<section class="coluna coluna--${k}" data-etapa="${k}" aria-label="${t}"><header><h2>${t}</h2><b>${c.length}</b>${soma ? `<span>${moeda(soma)} em imóveis à venda</span>` : ''}</header>
        <div class="coluna__lista">${c.map(cartaoLead).join('') || '<p class="coluna__vazia">Nenhum atendimento aqui</p>'}</div></section>`;
    }).join('');
    quadro.scrollLeft = topo;
  };
  const doCartao = (el) => S.leads.find((x) => String(x.id) === el.closest('[data-id]').dataset.id);
  const gravar = async (x, campos) => {
    try {
      await S.banco.atualizarLead(x.id, campos);
      if ((campos.situacao ?? x.situacao) !== x.situacao || (campos.anotacoes ?? x.anotacoes) !== x.anotacoes) x.movido_em = agora();
      if (campos.responsavel && campos.responsavel !== x.responsavel) x.movido_em = agora();
      Object.assign(x, campos); montarNav(); pintar(); return true;
    } catch (err) { toast(err.message); pintar(); return false; }
  };
  const mover = async (x, etapa) => { if (x && x.situacao !== etapa && await gravar(x, { situacao: etapa })) toast(`${x.nome}: ${ETAPAS[etapa]}.`); };
  pintar();
  $('#l-busca').addEventListener('input', (e) => { filtroLeads.busca = e.target.value; pintar(); });
  $('#l-ori').addEventListener('change', (e) => { filtroLeads.origem = e.target.value; pintar(); });
  $('#l-perdidos').addEventListener('change', (e) => { filtroLeads.perdidos = e.target.checked; pintar(); });
  $('#atualizar').addEventListener('click', async () => { try { await recarregarLeads(); pintar(); toast('Atendimentos atualizados.'); } catch (e) { toast(e.message); } });

  // Arrastar (computador). No celular e no teclado, a etapa muda pela lista do cartão.
  let arrastado = null;
  const limpar = () => $$('.coluna--alvo', quadro).forEach((c) => c.classList.remove('coluna--alvo'));
  quadro.addEventListener('dragstart', (e) => {
    const c = e.target.closest?.('.kcard'); if (!c) return;
    arrastado = doCartao(c); S.ocupado = true; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', arrastado.nome);
    c.classList.add('kcard--arrastado');
  });
  quadro.addEventListener('dragover', (e) => { const c = e.target.closest('.coluna'); if (!arrastado || !c) return; e.preventDefault(); if (!c.classList.contains('coluna--alvo')) { limpar(); c.classList.add('coluna--alvo'); } });
  quadro.addEventListener('drop', (e) => { const c = e.target.closest('.coluna'); if (!arrastado || !c) return; e.preventDefault(); mover(arrastado, c.dataset.etapa); });
  quadro.addEventListener('dragend', () => { arrastado = null; S.ocupado = false; limpar(); $$('.kcard--arrastado', quadro).forEach((c) => c.classList.remove('kcard--arrastado')); });
  quadro.addEventListener('change', (e) => { if (e.target.matches('[data-mover]')) mover(doCartao(e.target), e.target.value); });
  quadro.addEventListener('click', (e) => { if (e.target.closest('[data-abrir]')) abrir(doCartao(e.target)); });

  // Janela: detalhes ou cadastro novo
  let sujo = false;
  const fechar = () => { if (!sujo || confirm('Sair sem salvar?')) { sujo = false; janela.close(); } };
  janela.addEventListener('cancel', (e) => { e.preventDefault(); fechar(); });
  janela.addEventListener('close', () => { S.ocupado = false; });
  janela.addEventListener('input', (e) => { if (!e.target.matches('.ficha [data-campo-lead], .ficha [data-por-imovel], .ficha [data-ev-sit]')) sujo = true; });
  const mostrar = (html) => {
    janela.className = 'janela'; janela.onclick = janela.onchange = janela.oninput = janela.onsubmit = null;
    janela.innerHTML = html; sujo = false; S.ocupado = true; janela.showModal();
    $('[data-fechar]', janela).addEventListener('click', fechar);
  };
  const abrir = async (x) => {
    let aba = 'info', acao = null, eventos = null, rascunho = x.anotacoes;
    const id = x.id;
    const recarregarEventos = async () => { try { eventos = await S.banco.eventos(id); } catch (e) { eventos = eventos || []; toast(e.message); } };
    const codigos = () => [x.imovel_codigo, ...(x.outros_imoveis || [])].filter(Boolean);
    const salvarCampos = async (campos) => { const deu = await gravar(x, campos); if (deu && (campos.situacao || campos.responsavel)) await recarregarEventos(); desenhar(); return deu; };
    const registrar = async (ev, campos) => {
      await S.banco.criarEvento({ lead_id: id, ...ev }); x.movido_em = agora();
      if (Object.keys(campos).length) await gravar(x, campos); else pintar();
      acao = null; await recarregarEventos(); desenhar();
    };
    // Só avança a etapa; nunca puxa para trás um atendimento mais adiantado.
    const avancarPara = (etapa) => ORDEM.indexOf(x.situacao) < ORDEM.indexOf(etapa) ? { situacao: etapa } : {};
    const seletorImovel = () => `<label class="campo"><span>Imóvel</span><select name="imovel_codigo">${opcoesImovel(x.imovel_codigo)}</select></label>`;
    const FORMS = {
      followup: () => ['Registrar follow-up', `<label class="campo"><span>Como foi o contato</span><select name="canal">${['WhatsApp', 'Ligação', 'E-mail', 'Presencial'].map((c) => `<option>${c}</option>`).join('')}</select></label>
        <label class="campo"><span>O que foi conversado</span><textarea name="texto" required maxlength="4000" rows="4"></textarea></label>
        <label class="campo"><span>Próximo contato <em>(opcional)</em></span><input type="date" name="proximo" min="${hojeLocal()}"></label>`],
      visita: () => ['Agendar visita', `<label class="campo"><span>Data e hora</span><input type="datetime-local" name="quando" required></label>${seletorImovel()}
        <label class="campo"><span>Formato</span><select name="canal"><option>Presencial</option><option>Por vídeo</option></select></label>
        <label class="campo"><span>Observações <em>(opcional)</em></span><textarea name="texto" maxlength="4000" rows="3"></textarea></label>`],
      proposta: () => ['Registrar proposta', `<label class="campo"><span>Valor da proposta (R$)</span><input name="valor" inputmode="decimal" required placeholder="Ex.: 2.100.000" autocomplete="off"></label>${seletorImovel()}
        <label class="campo"><span>Condições <em>(opcional)</em></span><textarea name="texto" maxlength="4000" rows="4" placeholder="Entrada, financiamento, permuta, prazo de resposta…"></textarea></label>`],
      perda: () => ['Enviar para Perdido', `<label class="campo"><span>Motivo</span><select name="canal">${MOTIVOS.map((m) => `<option>${m}</option>`).join('')}</select></label>
        <label class="campo"><span>Observações <em>(opcional)</em></span><textarea name="texto" maxlength="4000" rows="3"></textarea></label>`],
      editar: () => ['Editar cliente', `<label class="campo"><span>Nome</span><input name="nome" required maxlength="120" value="${esc(x.nome)}"></label>
        <label class="campo"><span>WhatsApp ou telefone, com DDD</span><input name="telefone" type="tel" required value="${esc(fone(x.telefone))}"></label>
        <label class="campo"><span>E-mail</span><input name="email" type="email" maxlength="160" value="${esc(x.email)}"></label>`]
    };
    const linhaEvento = (e) => {
      const [de, para] = e.tipo === 'etapa' ? e.texto.split('>') : [];
      const sits = e.tipo === 'visita' ? SIT_VISITA : e.tipo === 'proposta' ? SIT_PROPOSTA : null;
      const titulo = { etapa: `${ETAPAS[de] || de} → ${ETAPAS[para] || para}`, followup: `Follow-up · ${e.canal}`, visita: `Visita · ${e.quando ? dataHora(e.quando) : ''} · ${e.canal}`, proposta: `Proposta · ${moeda(e.valor)}`, perda: `Perdido · ${e.canal}`, passagem: `Passado para ${e.texto}` }[e.tipo];
      const automatico = ['etapa', 'passagem'].includes(e.tipo);
      return `<li class="evento evento--${esc(e.tipo)}" data-ev="${esc(e.id)}"><div><b>${esc(titulo)}</b>${e.imovel_codigo ? `<span class="item__sub">Imóvel ${esc(e.imovel_codigo)}</span>` : ''}${!automatico && e.texto ? `<p>${esc(e.texto)}</p>` : ''}
        <span class="item__sub">${esc([nomeEquipe(e.autor), dataHora(e.criado_em)].filter(Boolean).join(' · '))}</span></div>
        <div class="evento__acoes">${sits ? `<select data-ev-sit aria-label="Situação">${opcoes(sits, e.situacao)}</select>` : ''}${!automatico && (admin() || e.autor === S.eu) ? `<button type="button" class="icone" data-ev-apagar aria-label="Apagar registro">${ico('lixo', 17)}</button>` : ''}</div></li>`;
    };
    const listaEventos = (l, vazio) => eventos === null ? '<p class="item__sub">Carregando…</p>' : l.length ? `<ol class="eventos">${l.map(linhaEvento).join('')}</ol>` : `<p class="coluna__vazia">${vazio}</p>`;
    const ABAS = {
      info: ['Informações', () => {
        const l = Object.entries(ROTULOS).filter(([k]) => x.dados?.[k]);
        return `${l.length ? `<dl class="lead__dados">${l.map(([k, r]) => `<div><dt>${r}</dt><dd>${esc(valorLead(k, String(x.dados[k])))}</dd></div>`).join('')}</dl>` : ''}
          <label class="campo"><span>Próximo passo em</span><input type="date" data-campo-lead="proximo_em" value="${esc(x.proximo_em || '')}"></label>
          <label class="campo"><span>Anotações da equipe</span><textarea data-notas maxlength="4000" rows="6">${esc(rascunho)}</textarea></label>
          <div class="ficha__linha"><button type="button" class="btn btn--vinho btn--pequeno" data-salvar-notas>Salvar anotações</button>${admin() ? '<button type="button" class="btn btn--texto btn--perigo btn--pequeno" data-apagar>Apagar atendimento</button>' : ''}</div>`;
      }],
      imoveis: ['Imóveis', () => `${codigos().map((c, k) => { const i = S.imoveis.get(c); const f = i?.fotos?.[0]; const v = i && (i.preco || i.precoLocacao);
        return `<div class="ficha__imovel">${f ? `<img src="${blobUrl(f.pequena || f.marcada)}" alt="">` : ''}<div><b>${esc(i?.titulo || 'Imóvel fora do cadastro')}</b><span class="item__sub">${esc([c, i?.bairro, v ? moeda(v) : ''].filter(Boolean).join(' · '))}${k === 0 && x.imovel_codigo ? ' · principal' : ''}</span>${i ? `<a href="#/ver/${encodeURIComponent(c)}">Ver imóvel</a>` : ''}</div><button type="button" class="icone" data-tirar="${esc(c)}" aria-label="Tirar imóvel ${esc(c)}">${ico('lixo', 17)}</button></div>`; }).join('') || '<p class="coluna__vazia">Nenhum imóvel ligado a este atendimento</p>'}
        <label class="campo"><span>Adicionar imóvel de interesse</span><select data-por-imovel><option value="">Escolha…</option>${[...S.imoveis.values()].filter((i) => !codigos().includes(i.codigo)).map((i) => `<option value="${esc(i.codigo)}">${esc(i.codigo)} · ${esc(i.titulo || 'Sem título')}</option>`).join('')}</select></label>`],
      historico: ['Histórico', () => listaEventos(eventos || [], 'Nada registrado ainda')],
      visitas: ['Visitas', () => listaEventos((eventos || []).filter((e) => e.tipo === 'visita'), 'Nenhuma visita agendada')],
      propostas: ['Propostas', () => listaEventos((eventos || []).filter((e) => e.tipo === 'proposta'), 'Nenhuma proposta registrada')]
    };
    const desenhar = () => {
      if (!janela.open) return;
      const k = ORDEM.indexOf(x.situacao); const antes = ORDEM[k - 1], depois = ORDEM[k + 1]; const rola = $('.ficha__meio', janela)?.scrollTop || 0;
      const equipe = Object.fromEntries([['', 'Ninguém'], ...S.equipe.filter((e) => e.ativo || e.user_id === x.responsavel).map((e) => [e.user_id, e.nome || 'Sem nome'])]);
      const [titulo, campos] = acao ? FORMS[acao]() : [];
      janela.innerHTML = `<div class="ficha__corpo">
        <header class="ficha__topo"><div><h2>${esc(x.nome)}</h2><span class="item__sub">${esc(x.dados?.canal || ORIGEM[x.origem] || x.origem)} · chegou em ${esc(dataHora(x.criado_em))}</span>
          <p class="ficha__contato"><a href="tel:+${esc(zapDe(x.telefone))}">${esc(fone(x.telefone))}</a>${x.email ? `<a href="mailto:${esc(x.email)}">${esc(x.email)}</a>` : ''}</p></div>
          <div class="ficha__acoes"><a class="btn btn--contorno btn--pequeno" href="https://wa.me/${esc(zapDe(x.telefone))}" target="_blank" rel="noopener">WhatsApp</a><button type="button" class="btn btn--contorno btn--pequeno" data-acao="editar">Editar cliente</button><button type="button" class="btn btn--texto btn--pequeno" data-fechar>Fechar</button></div></header>
        <div class="ficha__meio">
          ${acao ? `<form class="ficha__form"><h3>${titulo}</h3>${campos}<div class="ficha__linha"><button class="btn ${acao === 'perda' ? 'btn--contorno btn--perigo' : 'btn--vinho'}">${acao === 'perda' ? 'Enviar para Perdido' : 'Salvar'}</button><button type="button" class="btn btn--texto" data-cancelar>Cancelar</button></div></form>` : `
          <div class="ficha__campos">
            <label class="campo"><span>Objetivo</span><select data-campo-lead="objetivo">${opcoes(OBJETIVOS, x.objetivo)}</select></label>
            <label class="campo"><span>Responsável</span><select data-campo-lead="responsavel" ${admin() ? '' : 'disabled'}>${opcoes(equipe, x.responsavel)}</select></label>
            <label class="campo"><span>Termômetro</span><select data-campo-lead="termometro">${opcoes(TERMOMETRO, x.termometro)}</select></label>
            <label class="campo"><span>Etapa</span><select data-campo-lead="situacao">${opcoesEtapa(x.situacao)}</select></label>
          </div>
          <div class="abas" role="tablist">${Object.entries(ABAS).map(([a, [r]]) => `<button type="button" role="tab" aria-selected="${a === aba}" data-aba="${a}">${r}</button>`).join('')}</div>
          <div class="ficha__aba" role="tabpanel">${ABAS[aba][1]()}</div>`}
        </div>
        ${acao ? '' : `<footer class="ficha__pe">
          <button type="button" class="btn btn--contorno" data-ir="${antes || ''}" ${antes ? '' : 'disabled'}>← ${antes ? ETAPAS[antes] : 'Voltar'}</button>
          <button type="button" class="btn btn--contorno" data-acao="followup">Registrar follow-up</button>
          ${x.situacao === 'descartado' ? '<button type="button" class="btn btn--contorno" data-ir="atendimento">Reabrir</button>' : `<button type="button" class="btn btn--contorno" data-ir="${depois || ''}" ${depois ? '' : 'disabled'}>${depois ? ETAPAS[depois] : 'Avançar'} →</button>`}
          <button type="button" class="btn btn--contorno btn--perigo" data-acao="perda" ${x.situacao === 'descartado' ? 'disabled' : ''}>Enviar para Perdido</button>
          <button type="button" class="btn btn--contorno" data-acao="visita">Agendar visita</button>
          <button type="button" class="btn btn--vinho" data-acao="proposta">Registrar proposta</button></footer>`}</div>`;
      $('.ficha__meio', janela).scrollTop = acao ? 0 : rola;
      sujo = rascunho !== x.anotacoes;
      if (acao) $('.ficha__form input, .ficha__form select, .ficha__form textarea', janela)?.focus();
    };
    janela.className = 'janela ficha'; janela.innerHTML = ''; S.ocupado = true; janela.showModal(); desenhar();

    janela.onclick = async (e) => {
      const b = e.target.closest('button, a'); if (!b) return;
      if (b.matches('[data-fechar]')) return fechar();
      if (b.matches('a[href^="#/"]')) { e.preventDefault(); if (sujo && !confirm('Sair sem salvar?')) return; sujo = false; janela.close(); location.hash = b.getAttribute('href'); return; }
      if (b.dataset.aba) { aba = b.dataset.aba; return desenhar(); }
      if (b.dataset.acao) { acao = b.dataset.acao; return desenhar(); }
      if (b.matches('[data-cancelar]')) { acao = null; return desenhar(); }
      if (b.dataset.ir) { b.disabled = true; return salvarCampos({ situacao: b.dataset.ir }); }
      if (b.matches('[data-salvar-notas]')) { b.disabled = true; botaoSalvando(b); rascunho = rascunho.trim(); if (await salvarCampos({ anotacoes: rascunho })) { toast('Anotações salvas.'); botaoSalvo($('[data-salvar-notas]', janela)); } return; }
      if (b.dataset.tirar) { const c = b.dataset.tirar; const resto = codigos().filter((y) => y !== c); return salvarCampos({ imovel_codigo: resto[0] || '', outros_imoveis: resto.slice(1) }); }
      if (b.matches('[data-ev-apagar]')) {
        if (!confirm('Apagar este registro do histórico?')) return;
        try { await S.banco.excluirEvento(eventos.find((y) => String(y.id) === b.closest('[data-ev]').dataset.ev).id); await recarregarEventos(); desenhar(); } catch (err) { toast(err.message); }
        return;
      }
      if (b.matches('[data-apagar]')) {
        if (!confirm(`Apagar o atendimento de ${x.nome} e todo o histórico? Isso não pode ser desfeito.`)) return;
        try { await S.banco.excluirLead(id); S.leads = S.leads.filter((y) => y !== x); montarNav(); pintar(); sujo = false; janela.close(); } catch (err) { toast(err.message); }
      }
    };
    janela.oninput = (e) => { if (e.target.matches('[data-notas]')) { rascunho = e.target.value; sujo = rascunho !== x.anotacoes; } };
    janela.onchange = async (e) => {
      const el = e.target;
      if (el.dataset.campoLead) { const c = el.dataset.campoLead; const v = el.value || (['responsavel', 'proximo_em'].includes(c) ? null : ''); if (await salvarCampos({ [c]: v })) toast('Salvo.'); }
      else if (el.matches('[data-por-imovel]') && el.value) await salvarCampos(x.imovel_codigo ? { outros_imoveis: [...(x.outros_imoveis || []), el.value] } : { imovel_codigo: el.value });
      else if (el.matches('[data-ev-sit]')) {
        const ev = eventos.find((y) => String(y.id) === el.closest('[data-ev]').dataset.ev);
        try { await S.banco.atualizarEvento(ev.id, { situacao: el.value }); ev.situacao = el.value; toast('Salvo.'); } catch (err) { toast(err.message); desenhar(); }
      }
    };
    janela.onsubmit = async (e) => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const b = e.submitter; const texto = (f.texto || '').trim();
      if (b) { b.disabled = true; if (b.textContent === 'Salvar') botaoSalvando(b); }
      try {
        if (acao === 'editar') {
          const telefone = f.telefone.replace(/\D/g, '');
          if (!f.nome.trim() || telefone.length < 10 || telefone.length > 13) throw new Error('Confira o nome e o telefone com DDD.');
          acao = null; if (!await salvarCampos({ nome: f.nome.trim(), telefone, email: f.email.trim() })) return;
        } else if (acao === 'followup') {
          if (!texto) throw new Error('Escreva o que foi conversado.');
          await registrar({ tipo: 'followup', canal: f.canal, texto }, { proximo_em: f.proximo || null, ...avancarPara('atendimento') });
        } else if (acao === 'visita') {
          await registrar({ tipo: 'visita', canal: f.canal, texto, imovel_codigo: f.imovel_codigo, quando: new Date(f.quando).toISOString(), situacao: 'agendada' }, { proximo_em: f.quando.slice(0, 10), ...avancarPara('visita') });
        } else if (acao === 'proposta') {
          const valor = numOuNulo(/^\d{1,3}(\.\d{3})+$/.test(f.valor.trim()) ? f.valor.replace(/\./g, '') : f.valor.replace(/R\$|\s/g, ''));
          if (!valor || valor <= 0) throw new Error('Confira o valor da proposta.');
          await registrar({ tipo: 'proposta', texto, imovel_codigo: f.imovel_codigo, valor, situacao: 'enviada' }, avancarPara('proposta'));
        } else if (acao === 'perda') {
          await registrar({ tipo: 'perda', canal: f.canal, texto }, { situacao: 'descartado', proximo_em: null });
        }
        toast('Salvo.');
      } catch (err) { toast(err.message, 5000); if (b) { b.disabled = false; voltarBotao(b); } }
    };
    // Só as abas com histórico mudam: redesenhar as outras engoliria um clique dado nesse instante.
    await recarregarEventos(); if (!acao && ['historico', 'visitas', 'propostas'].includes(aba)) desenhar();
  };
  if (S.abrirLead != null) { const x = S.leads.find((y) => String(y.id) === String(S.abrirLead)); S.abrirLead = null; if (x) abrir(x); }
  $('#novo-lead').addEventListener('click', () => {
    mostrar(`<form class="janela__corpo"><header><h2>Novo atendimento</h2><button type="button" class="btn btn--texto btn--pequeno" data-fechar>Fechar</button></header>
      <label class="campo"><span>Nome</span><input name="nome" required maxlength="120" autocomplete="off"></label>
      <label class="campo"><span>WhatsApp ou telefone, com DDD</span><input name="telefone" type="tel" required placeholder="(21) 99999-9999" autocomplete="off"></label>
      <label class="campo"><span>E-mail <em>(opcional)</em></span><input name="email" type="email" maxlength="160" autocomplete="off"></label>
      <label class="campo"><span>Chegou por</span><select name="canal">${CANAIS.map((c) => `<option>${c}</option>`).join('')}</select></label>
      <label class="campo"><span>Imóvel de interesse</span><select name="imovel_codigo">${opcoesImovel('')}</select></label>
      <label class="campo"><span>Etapa</span><select name="situacao">${opcoesEtapa('atendimento')}</select></label>
      <label class="campo"><span>Anotações da equipe</span><textarea name="anotacoes" maxlength="4000" rows="4"></textarea></label>
      <footer><button class="btn btn--vinho">Cadastrar</button></footer></form>`);
    $('form', janela).addEventListener('submit', async (e) => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const b = e.submitter;
      const telefone = f.telefone.replace(/\D/g, '');
      if (!f.nome.trim() || telefone.length < 10 || telefone.length > 13) { toast('Confira o nome e o telefone com DDD.'); return; }
      if (b) b.disabled = true;
      try {
        S.leads.unshift(await S.banco.criarLead({ origem: 'manual', consentimento_em: null, nome: f.nome.trim(), telefone, email: f.email.trim(), imovel_codigo: f.imovel_codigo, dados: { canal: f.canal }, situacao: f.situacao, anotacoes: f.anotacoes.trim() }));
        montarNav(); pintar(); sujo = false; janela.close(); toast('Atendimento cadastrado.');
      } catch (err) { toast(err.message); if (b) b.disabled = false; }
    });
  });
}

// ---------------------------------------------------------------- tela: configurações
function telaConfig() {
  const c = clone(S.config); c.marca = Object.assign({}, CONFIG_PADRAO.marca, c.marca);
  const v = $('#vista');
  v.innerHTML = `
    <div class="topo-mobile">Vertente</div>
    <header class="cabeca"><div><h1>Configurações</h1><p>Dados da empresa nos anúncios e marca d’água das fotos.</p></div><a class="btn btn--contorno" href="#/equipe">${ico('pessoa', 18)} Equipe e acessos</a></header>
    <div class="duas-colunas">
      <section class="cartao bloco"><h2>Empresa</h2><p class="ajuda">Aparecem no site e no contato de cada anúncio dos portais.</p>
        <div class="grade">
          <label class="campo c12"><span>Nome</span><input data-c="empresa" value="${esc(c.empresa)}"></label>
          <label class="campo c6"><span>CRECI (PJ)</span><input data-c="creci" value="${esc(c.creci)}" placeholder="Ex.: 12345-J"></label>
          <label class="campo c6"><span>Nome do contato</span><input data-c="contato" value="${esc(c.contato)}"></label>
          <label class="campo c6"><span>E-mail para leads</span><input type="email" data-c="email" value="${esc(c.email)}"></label>
          <label class="campo c6"><span>Telefone / WhatsApp</span><input type="tel" data-c="telefone" value="${esc(c.telefone)}" placeholder="(21) 99999-9999"></label>
          <label class="campo c12"><span>Endereço do site</span><input type="url" data-c="dominio" value="${esc(c.dominio)}"></label>
          <label class="campo c12"><span>Endereço do escritório</span><input data-c="endereco" value="${esc(c.endereco)}" placeholder="Rua, número, bairro"></label>
          <label class="campo c12"><span>Horário de atendimento</span><input data-c="horario" value="${esc(c.horario)}" placeholder="Ex.: segunda a sexta, 9h às 18h"></label>
          <label class="campo c12"><span>Link de publicação <em>(só a equipe vê)</em></span><input type="url" id="hook" value="${esc(S.publicacao.hook || '')}" placeholder="https://api.cloudflare.com/…"><small>É o “Deploy hook” da hospedagem. Faz o botão Publicar funcionar.</small></label>
        </div></section>
      <section class="cartao bloco"><h2>Marca d’água</h2><p class="ajuda">Discreta, sem telefone ou site: os portais costumam recusar fotos com contato escrito.</p>
        <div class="previa-marca" style="margin-bottom:16px"><canvas id="previa" width="1200" height="900" aria-label="Prévia da marca d’água"></canvas></div>
        <div class="grade">
          <div class="campo c12"><span>Usar</span><div class="opcoes">
            <label class="opcao"><input type="radio" name="mtipo" value="texto" ${c.marca.tipo !== 'logo' ? 'checked' : ''}><span>Texto</span></label>
            <label class="opcao"><input type="radio" name="mtipo" value="logo" ${c.marca.tipo === 'logo' ? 'checked' : ''}><span>Logo (PNG transparente)</span></label></div></div>
          <label class="campo c12" id="m-texto-c"><span>Texto</span><input data-m="texto" value="${esc(c.marca.texto)}" maxlength="30"></label>
          <div class="campo c12" id="m-logo-c"><span>Logo</span><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><label class="btn btn--contorno btn--pequeno">Enviar logo<input type="file" id="m-logo" accept="image/png,image/webp" hidden></label><small id="m-logo-st">${c.marca.logo ? 'Logo enviada.' : 'Use a versão branca, com fundo transparente.'}</small></div></div>
          <label class="marcar c12" id="m-branca-c"><input type="checkbox" id="m-branca" ${c.marca.logoBranca ? 'checked' : ''}> Logo em branco (aparece melhor sobre as fotos)</label>
          <label class="campo c6"><span>Posição</span><select data-m="posicao"><option value="centro">Centro</option><option value="inf-dir">Canto inferior direito</option><option value="inf-esq">Canto inferior esquerdo</option></select></label>
          <label class="campo c6"><span>Opacidade <em id="m-op-v"></em></span><input type="range" class="faixa" data-m="opacidade" min="0.1" max="0.8" step="0.05" value="${c.marca.opacidade}"></label>
          <label class="campo c12"><span>Tamanho <em id="m-tam-v"></em></span><input type="range" class="faixa" data-m="tamanho" min="0.12" max="0.6" step="0.02" value="${c.marca.tamanho}"></label>
        </div>
        <div id="m-aviso"></div>
      </section>
    </div>
    <div class="barra-salvar"><span class="barra-salvar__estado" id="estado">Sem alterações</span><div class="barra-salvar__acoes"><button class="btn btn--vinho" id="salvar-config">Salvar configurações</button></div></div>`;
  $('[data-m="posicao"]').value = c.marca.posicao;
  let amostra = null;
  const primeira = [...S.imoveis.values()].flatMap((i) => i.fotos || []).find((f) => f.original);
  const pintar = async () => {
    $('#m-texto-c').hidden = c.marca.tipo === 'logo'; $('#m-logo-c').hidden = $('#m-branca-c').hidden = c.marca.tipo !== 'logo';
    $('#m-op-v').textContent = Math.round(c.marca.opacidade * 100) + '%'; $('#m-tam-v').textContent = Math.round(c.marca.tamanho * 100) + '% da largura';
    const cv = $('#previa'); if (!cv) return; const ctx = cv.getContext('2d');
    if (amostra) { const k = Math.max(cv.width / amostra.width, cv.height / amostra.height); const w = amostra.width * k, h = amostra.height * k; ctx.drawImage(amostra, (cv.width - w) / 2, (cv.height - h) / 2, w, h); }
    else { const g = ctx.createLinearGradient(0, 0, cv.width, cv.height); g.addColorStop(0, '#6f8a6a'); g.addColorStop(1, '#2f3d36'); ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height); }
    await document.fonts?.ready;
    const logo = c.marca.tipo === 'logo' ? await carregarLogo(c.marca.logo).catch(() => null) : null;
    desenharMarca(ctx, cv.width, cv.height, c.marca, logo);
  };
  if (primeira) { const img = new Image(); img.onload = () => { amostra = img; pintar(); }; S.banco.fotos.baixar(primeira.original).then((b) => { img.src = URL.createObjectURL(b); }).catch(() => {}); }
  pintar();
  let mudouMarca = false;
  // Fica sempre à mostra: a marca nova não troca sozinha as fotos já cadastradas.
  const avisoRemarcar = () => {
    const qtd = [...S.imoveis.values()].reduce((s, i) => s + (i.fotos || []).length, 0);
    $('#m-aviso').innerHTML = !qtd ? '' : mudouMarca ? '<div class="aviso aviso--alerta" style="margin-top:16px"><div><p>Salve as configurações para poder reaplicar a marca nas fotos.</p></div></div>'
      : `<div class="aviso aviso--alerta" style="margin-top:16px">${ico('alerta')}<div><p>Mudar a marca vale só para fotos novas. Para trocar nas fotos já cadastradas, reaplique e depois publique.</p><p><button type="button" class="btn btn--contorno btn--pequeno" id="remarcar-tudo" style="margin-top:6px">Reaplicar nas ${qtd} fotos</button></p></div></div>`;
    $('#remarcar-tudo')?.addEventListener('click', remarcarTudo);
  };
  avisoRemarcar();
  const sujo = () => { $('#estado').textContent = 'Alterações não salvas'; if (mudouMarca) avisoRemarcar(); };
  v.oninput = (e) => {
    const el = e.target;
    if (el.dataset.c) c[el.dataset.c] = el.value.trim();
    if (el.dataset.m) { c.marca[el.dataset.m] = el.type === 'range' ? Number(el.value) : el.value; mudouMarca = true; pintar(); }
    if (el.id === 'm-branca') { c.marca.logoBranca = el.checked; mudouMarca = true; pintar(); }
    if (el.name === 'mtipo') { c.marca.tipo = el.value; mudouMarca = true; pintar(); }
    sujo();
  };
  $('#m-logo').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    $('#m-logo-st').textContent = 'Enviando…';
    try { c.marca.logo = await S.banco.fotos.upload(f, 'fotos'); c.marca.tipo = 'logo'; $$('input[name="mtipo"]').forEach((r) => { r.checked = r.value === 'logo'; }); mudouMarca = true; $('#m-logo-st').textContent = 'Logo enviada.'; pintar(); sujo(); }
    catch (err) { $('#m-logo-st').textContent = erroAsset(err); }
  });
  $('#salvar-config').addEventListener('click', async (e) => {
    const b = e.currentTarget; b.disabled = true; botaoSalvando(b); let deu = false;
    try {
      if (c.dominio && !/^https:\/\//.test(c.dominio)) { toast('O endereço do site precisa começar com https://'); return; }
      const hook = $('#hook').value.trim();
      if (hook && !/^https:\/\/api\.cloudflare\.com\//.test(hook)) { toast('O link de publicação precisa começar com https://api.cloudflare.com/'); return; }
      await S.banco.salvarConfig('empresa', c);
      if (hook !== (S.publicacao.hook || '')) { const pub = { ...S.publicacao, hook }; await S.banco.salvarConfig('publicacao', pub); S.publicacao = pub; }
      S.config = clone(c); $('#estado').textContent = 'Salvo';
      avisarDepois('Configurações salvas.');
      mudouMarca = false; avisoRemarcar(); deu = true;
    } catch (err) { toast(err.message); }
    finally { b.disabled = false; if (deu) botaoSalvo(b); else voltarBotao(b); }
  });
}
async function remarcarTudo(e) {
  const b = e.currentTarget; b.disabled = true;
  await recarregar().catch(() => {});
  const lista = [...S.imoveis.values()].filter((i) => (i.fotos || []).length);
  const total = lista.reduce((s, i) => s + i.fotos.length, 0); let n = 0, falhas = 0;
  for (const i of lista) {
    const novo = clone(i); const velhas = []; S.uploadsSessao.clear();
    for (const [k, f] of novo.fotos.entries()) {
      b.textContent = `Reaplicando ${++n}/${total}…`;
      try { novo.fotos[k] = await remarcar(f); velhas.push({ marcada: f.marcada, pequena: f.pequena }); } catch (err) { falhas++; }
    }
    try { await S.banco.salvarImovel(novo, i.atualizadoEm); await aposentarFotos(velhas).catch(() => {}); }
    catch (err) { falhas++; await apagarFotos(S.uploadsSessao); toast(`Não foi possível atualizar ${i.codigo}.`); }
  }
  S.uploadsSessao.clear();
  await recarregar().catch(() => {});
  b.textContent = 'Pronto'; toast(falhas ? `Terminou com ${falhas} falha(s). As fotos com falha mantêm a marca antiga.` : 'Marca d’água reaplicada. Use Publicar para atualizar o site.', 5000);
}

// ---------------------------------------------------------------- início
async function recarregarLeads() { [S.leads, S.equipe] = await Promise.all([S.banco.leads(), S.banco.equipe()]); montarNav(); }
async function recarregar() {
  const { imoveis, config, codigos } = await S.banco.carregar();
  S.codigos = codigos || [];
  S.imoveis = new Map(imoveis.map((i) => [i.codigo, i]));
  S.config = Object.assign(clone(CONFIG_PADRAO), config.empresa);
  S.config.marca = Object.assign({}, CONFIG_PADRAO.marca, config.empresa?.marca);
  S.publicacao = config.publicacao || {};
}

function telaEntrar() {
  document.body.classList.add('sem-login');
  $('#vista').innerHTML = `<form class="cartao entrar" id="entrar"><h1>Vertente</h1><p>Gestão de imóveis</p>
    <label class="campo"><span>E-mail</span><input type="email" name="email" autocomplete="username" required></label>
    <label class="campo"><span>Senha</span><input type="password" name="senha" autocomplete="current-password" required></label>
    <p class="campo__erro" role="alert" id="entrar-erro"></p>
    <button class="btn btn--vinho">Entrar</button></form>`;
  $('#entrar').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target; const b = f.querySelector('button'); b.disabled = true;
    try { await S.banco.entrar(f.email.value.trim(), f.senha.value); await abrir(); }
    catch (err) { const m = $('#entrar-erro'); if (m) m.textContent = err.message; b.disabled = false; }
  });
}
async function sair() {
  if (S.form?.sujo && !confirm('Há alterações não salvas. Sair mesmo assim?')) return;
  S.form = null; await S.banco.sair(); location.reload();
}

async function abrir() {
  const v = $('#vista');
  const sessao = await S.banco.sessao(); S.eu = sessao?.id || null; S.papel = sessao?.papel || null;
  if (!sessao) return telaEntrar();
  document.body.classList.remove('sem-login');
  v.innerHTML = `<div class="carregando"><div class="giro"></div><p>Carregando o cadastro…</p></div>`;
  if (S.banco.modo === 'teste') $('#papel').innerHTML = '<b>Modo de teste</b><br>Os dados ficam só neste navegador.';
  else {
    $('#papel').innerHTML = `${esc(sessao.email)}<br>${sessao.papel ? '<a class="sair" href="#/conta">Minha conta</a><br>' : ''}<button type="button" class="sair">${ico('sair', 16)} Sair</button>`;
    $('#papel button.sair').addEventListener('click', sair);
  }
  if (!sessao.daEquipe) { v.innerHTML = `<div class="cartao vazio"><h2>Acesso ainda não liberado</h2><p>Seu login existe, mas falta incluir você na equipe.</p></div>`; return; }
  await Promise.all([recarregar(), recarregarLeads()]);
  S.carregado = true; conhecer('imovel', S.imoveis.keys()); conhecer('lead', S.leads.map((x) => x.id));
  rota();
}

const { telaInicio, abrirArte } = criarInicio({ admin, semDono: () => carteira.semDono(), S, $, $$, esc, ico, moeda, num, reais, toast, blobUrl, carregarLogo, emBranco, abrirImagem, paraBlob, urlNoSite, fone, zapDe, ETAPAS, LIMITE_PARADO, NEGOCIO, SEM_COMODOS, diasParado, hojeLocal, diaBr });

const carteira = criarCarteira({ admin, S, $, esc, ico, toast, quando, fone, zapDe, nomeEquipe, montarNav, opcoesImovel, agora, blobUrl, ORIGEM, ETAPAS, CANAIS });
const perfis = criarEquipe({ S, $, esc, ico, toast, sair });
const ficha = criarFicha({ admin, podeEditar, S, $, $$, esc, ico, toast, num, moeda, reais, fone, zapDe, blobUrl, urlNoSite, abrirArte, nomeEquipe, dataHora, STATUS, NEGOCIO, COMERCIAIS, SEM_COMODOS, CARACTERISTICAS });

async function iniciar() {
  const cfg = window.VERTENTE_CONFIG || {};
  const { criarBanco } = await import(cfg.url ? './banco-supabase.js' : './banco-teste.js');
  S.banco = await criarBanco(cfg);
  if (S.banco.modo === 'teste') $('#faixa-teste').hidden = false;
  montarNav();
  window.addEventListener('hashchange', (e) => {
    // A ficha abre por cima da lista: ao fechar, volta para onde a pessoa estava, na mesma altura.
    const antes = new URL(e.oldURL).hash, ver = (h) => h.startsWith('#/ver/');
    if (ver(location.hash) && !ver(antes)) S.antes = /^#\/(imovel|novo)/.test(antes) ? '' : antes;
    if (!ver(location.hash) && !ver(antes)) scrollTo(0, 0);
    rota();
  });
  window.addEventListener('beforeunload', (e) => { if (S.form?.sujo) { e.preventDefault(); e.returnValue = ''; } });
  // Ao voltar para a aba, busca o que a equipe mudou, sem mexer em formulário aberto.
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || !S.carregado || S.form || location.hash === '#/config') return;
    try { await Promise.all([recarregar(), recarregarLeads()]); if (!S.form && !S.ocupado && location.hash !== '#/config') rota(); } catch (e) { /* tenta na próxima */ }
  });
  if (S.banco.modo !== 'teste') vigiarVersao();
  await abrir();
}
// Aba aberta há muito tempo continua com o painel antigo: avisa quando sai versão nova.
async function vigiarVersao() {
  const ler = async () => { try { const e = await Promise.all(['app.js', 'inicio.js', 'equipe.js', 'carteira.js', 'ficha.js', 'arredores.js', 'animacoes.js'].map(async (n) => { const r = await fetch('/painel/' + n, { method: 'HEAD', cache: 'no-store' }); return r.ok && r.headers.get('etag')?.replace(/^W\//, ''); })); return e.every(Boolean) ? e.join() : null; } catch (e) { return null; } };
  const inicial = await ler(); if (!inicial) return;
  const conferir = async () => {
    if (document.hidden || $('.versao')) return;
    const atual = await ler(); if (!atual || atual === inicial || $('.versao')) return;
    document.body.insertAdjacentHTML('beforeend', '<div class="versao" role="status"><span>O painel foi atualizado.</span><button type="button" class="btn btn--contorno btn--pequeno">Carregar versão nova</button></div>');
    $('.versao button').addEventListener('click', () => location.reload());
  };
  document.addEventListener('visibilitychange', conferir); setInterval(conferir, 5 * 60e3);
}
iniciar().catch((e) => {
  $('#vista').innerHTML = `<div class="cartao vazio"><h2>Não foi possível abrir o cadastro</h2><p>${esc(e.message)}</p><button class="btn btn--vinho" onclick="location.reload()">Tentar de novo</button></div>`;
});
