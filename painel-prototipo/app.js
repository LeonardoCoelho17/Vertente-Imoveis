'use strict';
/* Vertente — Gestão de imóveis
   Cadastro de imóveis, fotos com marca d'água e exportação para o site e portais. */

// ---------------------------------------------------------------- utilidades
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const xmlEsc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const moeda = (v) => (v == null || v === '' || isNaN(v)) ? '—' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const num = (v) => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const numOuNulo = (v) => { if (v === '' || v == null) return null; let t = String(v).trim(); if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); const n = Number(t); return isNaN(n) ? null : n; };
const agora = () => new Date().toISOString();
const quando = (iso) => { if (!iso) return ''; const d = new Date(iso); const dias = Math.floor((Date.now() - d) / 864e5); return dias < 1 ? 'hoje' : dias === 1 ? 'ontem' : dias < 30 ? `há ${dias} dias` : d.toLocaleDateString('pt-BR'); };
const slug = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const blobUrl = (id) => id ? '/_blob/' + id : '';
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
  voltar: '<path d="M15 6l-6 6 6 6"/>',
  pacote: '<path d="M21 8l-9-5-9 5 9 5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>'
};
const ico = (n, t = 20) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[n]}</svg>`;

function toast(msg, ms = 3200) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, ms);
}

// ---------------------------------------------------------------- tabelas de referência
const STATUS = { rascunho: 'Rascunho', ativo: 'Ativo', reservado: 'Reservado', vendido: 'Vendido', alugado: 'Alugado', inativo: 'Inativo' };
const NEGOCIO = { venda: 'Venda', locacao: 'Locação', ambos: 'Venda e locação' };
// tipo → [nome no site, PropertyType do padrão VRSync (ZAP/VivaReal/OLX)]
const TIPOS = {
  'Casa': 'Residential / Home',
  'Casa em condomínio': 'Residential / Condo',
  'Apartamento': 'Residential / Apartment',
  'Cobertura': 'Residential / Penthouse',
  'Terreno': 'Residential / Land Lot',
  'Terreno em condomínio': 'Residential / Land Lot',
  'Sítio / Chácara': 'Residential / Farm Ranch',
  'Sala comercial': 'Commercial / Office',
  'Loja': 'Commercial / Business',
  'Galpão': 'Commercial / Industrial'
};
const COMERCIAIS = ['Sala comercial', 'Loja', 'Galpão'];
const SEM_COMODOS = ['Terreno', 'Terreno em condomínio'];
// característica → código de Feature do VRSync (os que não têm código vão só na descrição)
const CARACTERISTICAS = {
  'Lazer': { 'Piscina': 'Pool', 'Churrasqueira': 'BBQ', 'Espaço gourmet': 'Gourmet Area', 'Espaço fitness': 'Gym', 'Sauna': 'Sauna', 'Playground': 'Playground', 'Salão de festas': 'Party Room', 'Quadra esportiva': 'Sports Court', 'Jardim': 'Garden', 'Gramado': null, 'Área de lazer': null },
  'O imóvel': { 'Varanda': 'Balcony', 'Lareira': 'Fireplace', 'Ar-condicionado': 'Cooling', 'Armários planejados': 'Builtin Wardrobe', 'Closet': 'Closet', 'Escritório': 'Home Office', 'Lavabo': null, 'Área de serviço': 'Laundry', 'Aquecimento a gás': 'Gas Heating', 'Mobiliado': 'Furnished', 'Sol da manhã': null, 'Vista para a montanha': 'Mountain View' },
  'Condomínio e segurança': { 'Condomínio fechado': 'Gated Community', 'Portaria 24h': 'Security Guard on Duty', 'Portão eletrônico': 'Electronic Gate', 'Elevador': 'Elevator', 'Aceita pet': 'Pets Allowed' }
};
const FEATURE = Object.fromEntries(Object.values(CARACTERISTICAS).flatMap((g) => Object.entries(g)));

const CONFIG_PADRAO = {
  empresa: 'Vertente Imóveis', creci: '', email: '', telefone: '', dominio: 'https://www.vertenteimoveis.com.br', contato: 'Vertente Imóveis',
  marca: { tipo: 'texto', texto: 'VERTENTE', logo: null, posicao: 'centro', opacidade: 0.35, tamanho: 0.32 }
};

// ---------------------------------------------------------------- estado
const S = { db: null, assets: null, downloads: null, imoveis: new Map(), config: clone(CONFIG_PADRAO), carregado: false, form: null, uploadsSessao: new Set() };

// ---------------------------------------------------------------- pendências
function pendencias(i, cfg = S.config) {
  const p = [];
  if (!i.titulo) p.push('Sem título');
  if (!i.bairro) p.push('Sem bairro');
  if (i.negocio !== 'locacao' && !i.preco) p.push('Sem valor de venda');
  if (i.negocio !== 'venda' && !i.precoLocacao) p.push('Sem valor de aluguel');
  if (!i.fotos || !i.fotos.length) p.push('Sem fotos');
  else if (i.fotos.some((f) => !f.marcada)) p.push('Fotos sem marca d’água');
  if (!i.descricao || i.descricao.trim().length < 80) p.push('Descrição curta');
  if (i.publicar?.portais) {
    if (!i.endereco?.cep) p.push('CEP (exigido pelos portais)');
    if ((i.fotos || []).length < 5) p.push('Menos de 5 fotos para os portais');
  }
  return p;
}

// ---------------------------------------------------------------- marca d'água
let logoCache = { id: null, img: null };
async function carregarLogo(id) {
  if (!id) return null;
  if (logoCache.id === id) return logoCache.img;
  const img = new Image();
  img.src = blobUrl(id);
  await img.decode();
  logoCache = { id, img };
  return img;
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
    ctx.drawImage(logo, x, y, w, h);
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
async function gerarMarcada(fonteBlob) {
  await document.fonts?.ready;
  const img = await abrirImagem(fonteBlob);
  const c = redimensionar(img, 1600);
  const m = S.config.marca;
  const logo = m.tipo === 'logo' ? await carregarLogo(m.logo).catch(() => null) : null;
  desenharMarca(c.getContext('2d'), c.width, c.height, m, logo);
  return paraBlob(c, 0.85);
}
async function enviarAsset(blob) {
  try { return await S.assets.upload(blob, { type: 'image/jpeg' }); }
  catch (e) {
    if (e?.code === 'store_unavailable') { await new Promise((r) => setTimeout(r, 1200)); return S.assets.upload(blob, { type: 'image/jpeg' }); }
    throw e;
  }
}
async function processarArquivo(file) {
  const img = await abrirImagem(file);
  const original = await paraBlob(redimensionar(img, 2000), 0.88);
  const marcada = await gerarMarcada(original);
  const a = await enviarAsset(original); S.uploadsSessao.add(a.id);
  const b = await enviarAsset(marcada); S.uploadsSessao.add(b.id);
  return { original: a.id, marcada: b.id, legenda: '', marcaEm: agora() };
}
async function remarcar(foto) {
  const resp = await fetch(blobUrl(foto.original));
  if (!resp.ok) throw new Error('Foto original não encontrada.');
  const b = await enviarAsset(await gerarMarcada(await resp.blob()));
  S.uploadsSessao.add(b.id);
  return { ...foto, marcada: b.id, marcaEm: agora() };
}
const erroAsset = (e) => ({ quota_or_state: 'O espaço de fotos está cheio. Apague fotos de imóveis antigos.', too_large: 'Arquivo grande demais.', unsupported_type: e?.message || 'Formato não aceito.', rate_limited: 'Muitos envios seguidos. Aguarde um pouco.' }[e?.code] || e?.message || 'Falha ao enviar a foto.');

// ---------------------------------------------------------------- navegação
const ROTAS = [
  ['#/imoveis', 'Imóveis', 'casa'],
  ['#/novo', 'Novo imóvel', 'mais'],
  ['#/publicar', 'Publicar', 'enviar'],
  ['#/config', 'Configurações', 'engrenagem']
];
function montarNav() {
  $('#nav').innerHTML = ROTAS.map(([h, t, i]) => `<a href="${h}">${ico(i)}<span>${t}</span></a>`).join('');
}
function marcarNav(h) { $$('#nav a').forEach((a) => { if (a.getAttribute('href') === h) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }

async function rota() {
  const h = location.hash || '#/imoveis';
  if (S.form?.sujo && h !== S.form.hash) {
    if (!confirm('Há alterações não salvas neste imóvel. Sair sem salvar?')) { history.replaceState(null, '', S.form.hash); return; }
    await descartarUploads();
  }
  if (!h.startsWith('#/imovel/') && h !== '#/novo') S.form = null;
  const v = $('#vista');
  if (!S.carregado) return;
  if (h === '#/novo') { marcarNav('#/novo'); return telaForm(null); }
  if (h.startsWith('#/imovel/')) { marcarNav('#/imoveis'); return telaForm(decodeURIComponent(h.slice(9))); }
  if (h === '#/publicar') { marcarNav('#/publicar'); return telaPublicar(); }
  if (h === '#/config') { marcarNav('#/config'); return telaConfig(); }
  marcarNav('#/imoveis'); telaLista();
  v.focus({ preventScroll: true });
}

// ---------------------------------------------------------------- tela: lista
const filtrosLista = { busca: '', status: '', negocio: '' };
function telaLista() {
  const v = $('#vista');
  const todos = [...S.imoveis.values()];
  const ativos = todos.filter((i) => i.status === 'ativo');
  v.innerHTML = `
    <div class="topo-mobile">Vertente</div>
    <header class="cabeca">
      <div><h1>Imóveis</h1><p>Carteira da Vertente. Clique em um imóvel para editar.</p></div>
      <div class="cabeca__acoes"><a class="btn btn--vinho" href="#/novo">${ico('mais', 18)} Novo imóvel</a></div>
    </header>
    <div class="resumo">
      <div class="cartao"><strong>${todos.length}</strong><span>cadastrados</span></div>
      <div class="cartao"><strong>${ativos.length}</strong><span>ativos</span></div>
      <div class="cartao"><strong>${ativos.filter((i) => i.publicar?.site).length}</strong><span>no site</span></div>
      <div class="cartao"><strong>${ativos.filter((i) => i.publicar?.portais).length}</strong><span>nos portais</span></div>
    </div>
    <div class="filtros">
      <input type="search" class="campo-linha" id="f-busca" placeholder="Buscar por código, título ou bairro" value="${esc(filtrosLista.busca)}" aria-label="Buscar">
      <select class="campo-linha" id="f-status" aria-label="Status"><option value="">Todos os status</option>${Object.entries(STATUS).map(([k, t]) => `<option value="${k}" ${filtrosLista.status === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <select class="campo-linha" id="f-negocio" aria-label="Negócio"><option value="">Venda e locação</option>${Object.entries(NEGOCIO).map(([k, t]) => `<option value="${k}" ${filtrosLista.negocio === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
    </div>
    <div class="cartao" id="lista"></div>`;
  const pintar = () => {
    const b = slug(filtrosLista.busca);
    const lista = todos
      .filter((i) => !filtrosLista.status || i.status === filtrosLista.status)
      .filter((i) => !filtrosLista.negocio || i.negocio === filtrosLista.negocio)
      .filter((i) => !b || slug(`${i.codigo} ${i.titulo} ${i.bairro}`).includes(b))
      .sort((a, z) => String(z.atualizadoEm || '').localeCompare(String(a.atualizadoEm || '')));
    if (!todos.length) {
      $('#lista').innerHTML = `<div class="vazio">${ico('casa', 36)}<h2>Nenhum imóvel cadastrado</h2><p>Comece pelo primeiro imóvel captado.</p><a class="btn btn--vinho" href="#/novo">Cadastrar imóvel</a></div>`;
      return;
    }
    if (!lista.length) { $('#lista').innerHTML = `<div class="vazio"><h2>Nada encontrado</h2><p>Ajuste a busca ou os filtros.</p></div>`; return; }
    $('#lista').innerHTML = `<table class="tabela"><thead><tr><th>Imóvel</th><th>Valor</th><th>Status</th><th>Publicado em</th><th>Pendências</th><th>Atualizado</th></tr></thead><tbody>
      ${lista.map((i) => {
        const capa = i.fotos?.[0];
        const p = pendencias(i);
        const valor = i.negocio === 'locacao' ? `${moeda(i.precoLocacao)}<small>/mês</small>` : moeda(i.preco);
        return `<tr data-cod="${esc(i.codigo)}" tabindex="0">
          <td class="col-item"><div class="item">${capa ? `<img src="${blobUrl(capa.marcada || capa.original)}" alt="" loading="lazy">` : `<div class="sem-foto">${ico('foto')}</div>`}
            <div class="item__texto"><div class="item__titulo">${esc(i.titulo || 'Sem título')}</div><div class="item__sub">Cód. ${esc(i.codigo)} · ${esc(i.tipo || '')} · ${esc(i.bairro || 'sem bairro')}</div></div></div></td>
          <td class="preco">${valor}</td>
          <td><span class="etiqueta st-${esc(i.status)}">${esc(STATUS[i.status] || i.status)}</span></td>
          <td><div class="canais"><span class="canal ${i.publicar?.site ? 'canal--on' : ''}">Site</span><span class="canal ${i.publicar?.portais ? 'canal--on' : ''}">Portais</span></div></td>
          <td>${p.length ? `<span class="pend" title="${esc(p.join(' · '))}">${p.length} ${p.length === 1 ? 'pendência' : 'pendências'}</span>` : `<span class="canal canal--on">Completo</span>`}</td>
          <td class="col-atual item__sub">${esc(quando(i.atualizadoEm))}</td></tr>`;
      }).join('')}</tbody></table>`;
  };
  pintar();
  $('#f-busca').addEventListener('input', (e) => { filtrosLista.busca = e.target.value; pintar(); });
  $('#f-status').addEventListener('change', (e) => { filtrosLista.status = e.target.value; pintar(); });
  $('#f-negocio').addEventListener('change', (e) => { filtrosLista.negocio = e.target.value; pintar(); });
  $('#lista').addEventListener('click', (e) => { const tr = e.target.closest('tr[data-cod]'); if (tr) location.hash = '#/imovel/' + encodeURIComponent(tr.dataset.cod); });
  $('#lista').addEventListener('keydown', (e) => { const tr = e.target.closest('tr[data-cod]'); if (tr && e.key === 'Enter') location.hash = '#/imovel/' + encodeURIComponent(tr.dataset.cod); });
}

// ---------------------------------------------------------------- tela: formulário
function proximoCodigo() {
  const nums = [...S.imoveis.keys()].map((c) => /^VT(\d+)$/.exec(c)).filter(Boolean).map((m) => Number(m[1]));
  return 'VT' + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, '0');
}
function imovelVazio() {
  return {
    codigo: proximoCodigo(), status: 'rascunho', negocio: 'venda', tipo: 'Casa', finalidade: 'Residencial',
    titulo: '', descricao: '', bairro: '', endereco: { cep: '', rua: '', numero: '', complemento: '', cidade: 'Teresópolis', uf: 'RJ', condominioNome: '', exibir: 'bairro' },
    preco: null, precoLocacao: null, condominio: null, iptu: null, iptuPeriodo: 'anual',
    area: null, areaTotal: null, quartos: null, suites: null, banheiros: null, vagas: null, vagasCobertas: null, anoConstrucao: null,
    posicaoSol: '', documentacao: '', situacao: '', caracteristicas: [], outras: '',
    fotos: [], video: '', selo: '', destaque: false,
    publicar: { site: true, portais: false, tipoAnuncio: 'STANDARD' },
    proprietario: { nome: '', telefone: '', email: '', observacoes: '' }, captacao: { captador: '', data: '', exclusividade: false, comissao: '' },
    criadoEm: null, atualizadoEm: null
  };
}

const campo = (nome, rotulo, extra = {}) => {
  const { tipo = 'text', cls = 'c4', ajuda = '', opcoes = null, req = false, prefixo = '', ph = '', attrs = '' } = extra;
  const id = 'f-' + nome.replace(/\./g, '-');
  let ctrl;
  if (opcoes) ctrl = `<select id="${id}" data-campo="${nome}" ${attrs}>${opcoes.map((o) => Array.isArray(o) ? `<option value="${esc(o[0])}">${esc(o[1])}</option>` : `<option>${esc(o)}</option>`).join('')}</select>`;
  else if (tipo === 'textarea') ctrl = `<textarea id="${id}" data-campo="${nome}" placeholder="${esc(ph)}" ${attrs}></textarea>`;
  else ctrl = `<input id="${id}" type="${tipo}" data-campo="${nome}" placeholder="${esc(ph)}" ${tipo === 'number' ? 'inputmode="decimal" step="any" min="0"' : ''} ${attrs}>`;
  if (prefixo) ctrl = `<div class="prefixo" data-prefixo="${esc(prefixo)}">${ctrl}</div>`;
  return `<label class="campo ${cls}" for="${id}"><span>${esc(rotulo)}${req ? '' : ''}${extra.opcional ? ' <em>(opcional)</em>' : ''}</span>${ctrl}${ajuda ? `<small>${esc(ajuda)}</small>` : ''}<span class="campo__erro" hidden></span></label>`;
};
const obter = (o, caminho) => caminho.split('.').reduce((a, k) => a?.[k], o);
const definir = (o, caminho, v) => { const ks = caminho.split('.'); const ult = ks.pop(); const alvo = ks.reduce((a, k) => (a[k] ??= {}), o); alvo[ult] = v; };
const NUMERICOS = new Set(['preco', 'precoLocacao', 'condominio', 'iptu', 'area', 'areaTotal', 'quartos', 'suites', 'banheiros', 'vagas', 'vagasCobertas', 'anoConstrucao']);

function telaForm(codigo) {
  const v = $('#vista');
  const existente = codigo ? S.imoveis.get(codigo) : null;
  if (codigo && !existente) {
    v.innerHTML = `<div class="vazio cartao"><h2>Imóvel não encontrado</h2><p>O código ${esc(codigo)} não está no cadastro.</p><a class="btn btn--vinho" href="#/imoveis">Voltar para a lista</a></div>`;
    return;
  }
  if (!S.form || S.form.codigoOriginal !== (codigo || null)) {
    const dados = existente ? Object.assign(imovelVazio(), clone(existente)) : imovelVazio();
    dados.endereco = Object.assign(imovelVazio().endereco, dados.endereco || {});
    dados.publicar = Object.assign(imovelVazio().publicar, dados.publicar || {});
    dados.proprietario = Object.assign(imovelVazio().proprietario, dados.proprietario || {});
    dados.captacao = Object.assign(imovelVazio().captacao, dados.captacao || {});
    S.form = { codigoOriginal: codigo || null, dados, base: existente?.atualizadoEm || null, sujo: false, removidas: [], hash: location.hash, ocupado: 0 };
  }
  const d = S.form.dados;
  const secoes = [['s-basico', 'Dados principais'], ['s-valores', 'Valores'], ['s-areas', 'Áreas e cômodos'], ['s-car', 'Características'], ['s-texto', 'Título e descrição'], ['s-fotos', 'Fotos'], ['s-local', 'Endereço'], ['s-publicar', 'Publicação'], ['s-interno', 'Uso interno']];
  v.innerHTML = `
    <div class="topo-mobile">Vertente</div>
    <header class="cabeca">
      <div><a class="btn btn--texto" href="#/imoveis" style="margin-left:-12px">${ico('voltar', 18)} Imóveis</a>
        <h1>${existente ? esc(existente.titulo || 'Imóvel ' + existente.codigo) : 'Novo imóvel'}</h1>
        <p>${existente ? `Cód. ${esc(existente.codigo)} · atualizado ${esc(quando(existente.atualizadoEm))}` : 'Preencha o que tiver agora. Dá para salvar como rascunho e completar depois.'}</p></div>
      <div class="cabeca__acoes">${existente && S.config.dominio ? `<a class="btn btn--contorno" href="${esc(urlNoSite(existente))}" target="_blank" rel="noopener">Ver no site</a>` : ''}</div>
    </header>
    <div id="aviso-form"></div>
    <div class="form-layout">
      <nav class="secoes" aria-label="Seções">${secoes.map(([id, t]) => `<a href="#" data-ir="${id}">${t}<span class="n" data-n="${id}"></span></a>`).join('')}</nav>
      <form id="form" novalidate>
        <section class="cartao bloco" id="s-basico"><h2>Dados principais</h2><p class="ajuda">O código aparece no site e nos portais. Use o mesmo do contrato de captação.</p>
          <div class="grade">
            ${campo('codigo', 'Código', { cls: 'c3', attrs: existente ? 'readonly' : 'required maxlength="20"', ajuda: existente ? 'Não muda depois de salvo.' : 'Letras e números.' })}
            ${campo('status', 'Status', { cls: 'c3', opcoes: Object.entries(STATUS) })}
            ${campo('negocio', 'Negócio', { cls: 'c3', opcoes: Object.entries(NEGOCIO) })}
            ${campo('tipo', 'Tipo', { cls: 'c3', opcoes: Object.keys(TIPOS) })}
            ${campo('bairro', 'Bairro', { cls: 'c6', attrs: 'list="bairros" required', ph: 'Ex.: Carlos Guinle' })}
            ${campo('endereco.condominioNome', 'Nome do condomínio', { cls: 'c6', opcional: true })}
          </div></section>

        <section class="cartao bloco" id="s-valores"><h2>Valores</h2><p class="ajuda">Deixe em branco o que não se aplica. Condomínio só aparece no site quando preenchido.</p>
          <div class="grade">
            ${campo('preco', 'Valor de venda', { tipo: 'number', cls: 'c4', prefixo: 'R$' })}
            ${campo('precoLocacao', 'Aluguel mensal', { tipo: 'number', cls: 'c4', prefixo: 'R$' })}
            ${campo('condominio', 'Condomínio mensal', { tipo: 'number', cls: 'c4', prefixo: 'R$' })}
            ${campo('iptu', 'IPTU', { tipo: 'number', cls: 'c4', prefixo: 'R$' })}
            ${campo('iptuPeriodo', 'IPTU é', { cls: 'c4', opcoes: [['anual', 'Anual'], ['mensal', 'Mensal']] })}
          </div></section>

        <section class="cartao bloco" id="s-areas"><h2>Áreas e cômodos</h2>
          <div class="grade">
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
          </div></section>

        <section class="cartao bloco" id="s-car"><h2>Características</h2><p class="ajuda">Aparecem na página do imóvel e, quando o portal tem o item correspondente, no anúncio.</p>
          ${Object.entries(CARACTERISTICAS).map(([g, itens]) => `<div class="grupo-car"><h3>${esc(g)}</h3><div class="opcoes">${Object.keys(itens).map((c) => `<label class="opcao"><input type="checkbox" name="car" value="${esc(c)}"><span>${esc(c)}</span></label>`).join('')}</div></div>`).join('')}
          <div class="grade">${campo('outras', 'Outras características', { cls: 'c12', ph: 'Separe por vírgula. Ex.: horta, poço artesiano, casa de caseiro', opcional: true })}</div>
        </section>

        <section class="cartao bloco" id="s-texto"><h2>Título e descrição</h2><p class="ajuda">Escreva como a Vertente fala: fatos concretos, sem exagero. Deixe uma linha em branco entre parágrafos.</p>
          <div class="grade">
            ${campo('titulo', 'Título do anúncio', { cls: 'c12', attrs: 'maxlength="90" required', ph: 'Ex.: Casa com piscina, jardim e vista para as montanhas', ajuda: 'Até 90 caracteres. Sem caixa alta e sem "oportunidade imperdível".' })}
            ${campo('descricao', 'Descrição', { tipo: 'textarea', cls: 'c12', attrs: 'maxlength="3000"', ph: 'Comece pelo que diferencia o imóvel: localização, vista, terreno, lazer. Depois cômodos e acabamento. Termine com documentação.' })}
            <small class="contador c12" id="contador"></small>
            ${campo('selo', 'Selo no card', { cls: 'c4', opcoes: [['', 'Nenhum'], 'Novo', 'Exclusivo', 'Oportunidade', 'Reduziu o preço'] })}
            ${campo('video', 'Vídeo do YouTube', { cls: 'c8', ph: 'Cole o link do vídeo', opcional: true })}
          </div></section>

        <section class="cartao bloco" id="s-fotos"><h2>Fotos</h2><p class="ajuda">A primeira é a capa. A marca d’água é aplicada automaticamente ao enviar. O original fica guardado para reaplicar a marca se ela mudar.</p>
          <label class="solta" id="solta" tabindex="0">${ico('foto', 32)}<strong>Arraste as fotos aqui ou clique para escolher</strong><span>JPG ou PNG. Envie em boa resolução; o sistema reduz o tamanho.</span><input type="file" id="arquivos" accept="image/jpeg,image/png,image/webp,image/heic" multiple hidden></label>
          <div id="aviso-fotos"></div>
          <div class="fotos" id="fotos"></div>
        </section>

        <section class="cartao bloco" id="s-local"><h2>Endereço</h2><p class="ajuda">O endereço completo fica só aqui. No site e nos portais aparece o que você escolher abaixo.</p>
          <div class="grade">
            ${campo('endereco.cep', 'CEP', { cls: 'c3', attrs: 'inputmode="numeric" maxlength="9"', ph: '25960-000' })}
            ${campo('endereco.rua', 'Rua', { cls: 'c6' })}
            ${campo('endereco.numero', 'Número', { cls: 'c3' })}
            ${campo('endereco.complemento', 'Complemento', { cls: 'c4', opcional: true })}
            ${campo('endereco.cidade', 'Cidade', { cls: 'c4' })}
            ${campo('endereco.uf', 'UF', { cls: 'c2', attrs: 'maxlength="2"' })}
            ${campo('endereco.exibir', 'Mostrar nos anúncios', { cls: 'c6', opcoes: [['bairro', 'Só o bairro (recomendado)'], ['rua', 'Rua, sem o número'], ['completo', 'Endereço completo']] })}
          </div></section>

        <section class="cartao bloco" id="s-publicar"><h2>Publicação</h2><p class="ajuda">Só imóveis com status <b>Ativo</b> saem no site e nos portais. Vendidos, alugados e inativos saem automaticamente na próxima publicação.</p>
          <div class="canais-form">
            <div class="canal-form"><div><strong>Site da Vertente</strong><p>vertenteimoveis.com.br</p></div><label class="chave"><input type="checkbox" data-campo="publicar.site" aria-label="Publicar no site"><span></span></label></div>
            <div class="canal-form"><div><strong>Portais: ZAP, VivaReal e OLX</strong><p>Pelo arquivo XML do Grupo OLX. Exige contrato com o portal.</p></div><label class="chave"><input type="checkbox" data-campo="publicar.portais" aria-label="Publicar nos portais"><span></span></label></div>
            <div class="canal-form"><div><strong>Destaque na home</strong><p>Entra na aba “Destaques” da Seleção Vertente.</p></div><label class="chave"><input type="checkbox" data-campo="destaque" aria-label="Destaque na home"><span></span></label></div>
          </div>
          <div class="grade" style="margin-top:16px">${campo('publicar.tipoAnuncio', 'Tipo de anúncio nos portais', { cls: 'c6', opcoes: [['STANDARD', 'Padrão'], ['PREMIUM', 'Destaque'], ['SUPER_PREMIUM', 'Super destaque']], ajuda: 'Depende da cota de destaques do seu plano no portal.' })}</div>
        </section>

        <section class="cartao bloco bloco--privado" id="s-interno"><h2>Uso interno</h2><p class="ajuda">Nada desta seção vai para o site ou para os portais.</p>
          <div class="grade">
            ${campo('proprietario.nome', 'Proprietário', { cls: 'c6' })}
            ${campo('proprietario.telefone', 'Telefone do proprietário', { cls: 'c3', tipo: 'tel' })}
            ${campo('proprietario.email', 'E-mail do proprietário', { cls: 'c3', tipo: 'email' })}
            ${campo('captacao.captador', 'Captado por', { cls: 'c4' })}
            ${campo('captacao.data', 'Data da captação', { cls: 'c4', tipo: 'date' })}
            ${campo('captacao.comissao', 'Comissão combinada', { cls: 'c4', ph: 'Ex.: 6%' })}
            <label class="marcar c12"><input type="checkbox" data-campo="captacao.exclusividade"> Captação com exclusividade</label>
            ${campo('proprietario.observacoes', 'Observações', { tipo: 'textarea', cls: 'c12', attrs: 'style="min-height:90px"', ph: 'Chaves, horários de visita, condições de negociação…' })}
          </div></section>

        <div class="barra-salvar">
          <span class="barra-salvar__estado" id="estado">Sem alterações</span>
          <div class="barra-salvar__acoes">
            ${existente ? `<button type="button" class="btn btn--texto btn--perigo" id="excluir">Excluir</button>` : ''}
            <button type="button" class="btn btn--contorno" id="cancelar">Cancelar</button>
            <button type="submit" class="btn btn--vinho" id="salvar">Salvar</button>
          </div>
        </div>
      </form>
    </div>
    <datalist id="bairros">${[...new Set(['Agriões', 'Alto', 'Carlos Guinle', 'Comary', 'Golfe', 'Granja Comary', 'Iucas', 'Parque do Imbuí', 'Quebra Frascos', 'Várzea', 'Vale do Paraíso', 'Pimenteiras', 'Bom Retiro', 'Taumaturgo', ...[...S.imoveis.values()].map((i) => i.bairro).filter(Boolean)])].sort().map((b) => `<option value="${esc(b)}">`).join('')}</datalist>`;

  // Preencher
  $$('[data-campo]').forEach((el) => {
    const val = obter(d, el.dataset.campo);
    if (el.type === 'checkbox') el.checked = !!val;
    else el.value = val ?? '';
  });
  $$('input[name="car"]').forEach((el) => { el.checked = (d.caracteristicas || []).includes(el.value); });
  if (existente && d.status !== 'rascunho' && !STATUS[d.status]) $('#f-status').value = 'rascunho';

  const form = $('#form');
  const marcarSujo = () => { S.form.sujo = true; $('#estado').textContent = 'Alterações não salvas'; atualizarPend(); };
  form.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.campo) {
      let val = el.type === 'checkbox' ? el.checked : el.value;
      if (NUMERICOS.has(el.dataset.campo)) val = numOuNulo(val);
      definir(d, el.dataset.campo, val);
      el.closest('.campo')?.classList.remove('campo--erro');
    }
    if (el.name === 'car') d.caracteristicas = $$('input[name="car"]:checked').map((c) => c.value);
    if (el.id === 'f-endereco-cep') { const n = el.value.replace(/\D/g, '').slice(0, 8); el.value = n.length > 5 ? n.slice(0, 5) + '-' + n.slice(5) : n; d.endereco.cep = el.value; }
    if (el.id === 'f-descricao') contar();
    marcarSujo();
  });
  const contar = () => { const n = (d.descricao || '').length; $('#contador').textContent = `${n} de 3.000 caracteres${n && n < 300 ? ' · descrições com mais de 300 caracteres convertem melhor nos portais' : ''}`; };
  contar();
  const tipoMuda = () => { const semCom = SEM_COMODOS.includes(d.tipo); ['quartos', 'suites', 'banheiros', 'vagasCobertas'].forEach((n) => { $('#f-' + n).closest('.campo').hidden = semCom; }); };
  $('#f-tipo').addEventListener('change', tipoMuda); tipoMuda();

  $$('.secoes a').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); document.getElementById(a.dataset.ir).scrollIntoView({ behavior: 'smooth' }); }));
  function atualizarPend() {
    const p = pendencias(d);
    const caixa = $('#aviso-form');
    caixa.innerHTML = p.length && d.status === 'ativo' ? `<div class="aviso aviso--alerta" style="margin-bottom:18px">${ico('alerta')}<div><p><b>Pendências para publicar:</b> ${esc(p.join(' · '))}.</p></div></div>` : '';
  }
  atualizarPend();

  // Fotos
  const pintarFotos = () => {
    const box = $('#fotos');
    box.innerHTML = d.fotos.map((f, k) => `
      <div class="foto" data-k="${k}">
        <div class="foto__img"><img src="${f._previa || blobUrl(f.marcada || f.original)}" alt="">
          ${k === 0 ? '<span class="foto__selo">CAPA</span>' : ''}${!f.marcada && !f._processando ? '<span class="foto__selo foto__selo--alerta">SEM MARCA</span>' : ''}
          ${f._processando ? `<div class="foto__progresso">${esc(f._processando)}</div>` : ''}</div>
        <div class="foto__corpo"><input type="text" value="${esc(f.legenda)}" placeholder="Legenda (ex.: piscina e jardim)" data-leg="${k}" maxlength="80" aria-label="Legenda da foto ${k + 1}">
          <div class="foto__acoes">
            <span><button type="button" class="icone" data-acao="esq" ${k === 0 ? 'disabled' : ''} aria-label="Mover para a esquerda">${ico('esq', 18)}</button><button type="button" class="icone" data-acao="dir" ${k === d.fotos.length - 1 ? 'disabled' : ''} aria-label="Mover para a direita">${ico('dir', 18)}</button><button type="button" class="icone" data-acao="capa" ${k === 0 ? 'disabled' : ''} aria-label="Usar como capa" title="Usar como capa">${ico('estrela', 18)}</button></span>
            <button type="button" class="icone" data-acao="remover" aria-label="Remover foto">${ico('lixo', 18)}</button>
          </div></div></div>`).join('');
    const semMarca = d.fotos.filter((f) => !f.marcada && !f._processando).length;
    $('#aviso-fotos').innerHTML = semMarca ? `<div class="aviso aviso--alerta" style="margin-top:14px">${ico('alerta')}<div><p>${semMarca} ${semMarca === 1 ? 'foto está' : 'fotos estão'} sem marca d’água.</p><p><button type="button" class="btn btn--contorno btn--pequeno" id="aplicar-marca" style="margin-top:6px">Aplicar marca d’água agora</button></p></div></div>` : '';
    $('#aplicar-marca')?.addEventListener('click', aplicarPendentes);
    $('[data-n="s-fotos"]').textContent = d.fotos.length ? d.fotos.length : '';
  };
  pintarFotos();
  async function aplicarPendentes() {
    if (!S.assets) return toast('Você precisa ser editor deste painel para enviar fotos.');
    const alvo = d.fotos.filter((f) => !f.marcada);
    for (const f of alvo) {
      f._processando = 'Aplicando marca…'; pintarFotos();
      try { Object.assign(f, await remarcar(f)); } catch (e) { toast(erroAsset(e)); }
      delete f._processando; pintarFotos();
    }
    marcarSujo();
  }
  async function adicionar(files) {
    if (!S.assets) return toast('Você precisa ser editor deste painel para enviar fotos.');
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
        URL.revokeObjectURL(f._previa); delete f._previa;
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

  // Salvar
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (S.form.ocupado) return toast('Aguarde as fotos terminarem de enviar.');
    const erros = [];
    const erro = (nome, msg) => { const el = $('#f-' + nome.replace(/\./g, '-')); const c = el?.closest('.campo'); if (c) { c.classList.add('campo--erro'); const s = c.querySelector('.campo__erro'); s.hidden = false; s.textContent = msg; } erros.push(el); };
    $$('.campo--erro').forEach((c) => c.classList.remove('campo--erro'));
    d.codigo = String(d.codigo || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9][A-Z0-9_-]{0,19}$/.test(d.codigo)) erro('codigo', 'Use só letras, números, hífen ou sublinhado.');
    else if (!existente && S.imoveis.has(d.codigo)) erro('codigo', 'Já existe um imóvel com esse código.');
    if (d.status === 'ativo') {
      if (!d.titulo?.trim()) erro('titulo', 'Obrigatório para publicar.');
      if (!d.bairro?.trim()) erro('bairro', 'Obrigatório para publicar.');
      if (d.negocio !== 'locacao' && !d.preco) erro('preco', 'Informe o valor de venda.');
      if (d.negocio !== 'venda' && !d.precoLocacao) erro('precoLocacao', 'Informe o aluguel.');
    }
    if (d.suites != null && d.quartos != null && d.suites > d.quartos) erro('suites', 'Mais suítes do que quartos.');
    if (d.video && !/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(d.video)) erro('video', 'Cole um link do YouTube começando com https://');
    if (erros.length) { erros[0]?.focus(); toast('Confira os campos destacados.'); return; }

    // Aviso se outra pessoa salvou enquanto você editava
    const atual = S.imoveis.get(d.codigo);
    if (existente && atual && atual.atualizadoEm !== S.form.base && !confirm('Outra pessoa salvou este imóvel enquanto você editava. Salvar mesmo assim e substituir a versão dela?')) return;

    const salvar = clone(d);
    salvar.fotos = d.fotos.filter((f) => f.original || f.marcada).map(({ original, marcada, legenda, marcaEm }) => ({ original, marcada, legenda: legenda || '', marcaEm: marcaEm || null }));
    salvar.bairro = (salvar.bairro || '').trim(); salvar.titulo = (salvar.titulo || '').trim();
    salvar.criadoEm = salvar.criadoEm || agora(); salvar.atualizadoEm = agora();
    $('#salvar').disabled = true; $('#estado').textContent = 'Salvando…';
    try {
      await S.db.doc('imoveis/' + salvar.codigo).set(salvar);
      S.imoveis.set(salvar.codigo, salvar);
    } catch (err) {
      $('#salvar').disabled = false; $('#estado').textContent = 'Não foi salvo';
      return toast(err?.code === 'quota_exceeded' ? 'O banco está cheio. Exclua imóveis antigos.' : err?.code === 'invalid_argument' ? 'Você não tem permissão para salvar neste painel.' : 'Não foi possível salvar. Tente de novo.', 5000);
    }
    // Apagar do armazenamento as fotos removidas e as versões antigas da marca
    const usadas = new Set(salvar.fotos.flatMap((f) => [f.original, f.marcada]));
    const antigas = (existente?.fotos || []).flatMap((f) => [f.original, f.marcada]);
    const sobras = [...new Set([...antigas, ...S.uploadsSessao])].filter((id) => id && !usadas.has(id));
    for (const id of sobras) { try { await S.assets.delete(id); } catch (e) { /* fica órfã; não bloqueia */ } }
    S.uploadsSessao.clear();
    S.form = null;
    toast('Imóvel salvo.');
    location.hash = '#/imovel/' + encodeURIComponent(salvar.codigo);
    if (existente) rota();
  });
  $('#cancelar').addEventListener('click', async () => {
    if (S.form.sujo && !confirm('Descartar as alterações?')) return;
    await descartarUploads(); S.form = null; location.hash = '#/imoveis';
  });
  $('#excluir')?.addEventListener('click', async () => {
    if (!confirm(`Excluir o imóvel ${existente.codigo} e as fotos dele? Isso não pode ser desfeito. Se ele foi vendido, prefira mudar o status para Vendido.`)) return;
    try {
      await S.db.doc('imoveis/' + existente.codigo).delete();
      for (const f of existente.fotos || []) for (const id of [f.original, f.marcada]) if (id) { try { await S.assets.delete(id); } catch (e) { /* segue */ } }
      await descartarUploads();
      S.form = null; toast('Imóvel excluído.'); location.hash = '#/imoveis';
    } catch (e) { toast('Não foi possível excluir.'); }
  });
}
async function descartarUploads() {
  const salvos = new Set([...S.imoveis.values()].flatMap((i) => (i.fotos || []).flatMap((f) => [f.original, f.marcada])));
  for (const id of S.uploadsSessao) if (!salvos.has(id)) { try { await S.assets?.delete(id); } catch (e) { /* segue */ } }
  S.uploadsSessao.clear();
}

// ---------------------------------------------------------------- exportação
const dominio = () => String(S.config.dominio || '').replace(/\/+$/, '');
const urlNoSite = (i) => `${dominio()}/imovel.html?codigo=${encodeURIComponent(i.codigo)}`;
const caminhoFoto = (i, k, grande) => `imoveis/${slug(i.codigo)}/${String(k + 1).padStart(2, '0')}${grande ? '-g' : ''}.jpg`;
const paragrafos = (t) => String(t || '').split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
const outrasLista = (i) => String(i.outras || '').split(',').map((s) => s.trim()).filter(Boolean);
const publicaveis = (canal) => [...S.imoveis.values()].filter((i) => i.status === 'ativo' && i.publicar?.[canal]);

function paraSite(i, k) {
  const neg = i.negocio === 'locacao' ? 'locacao' : 'venda';
  const grupos = {};
  for (const [g, itens] of Object.entries(CARACTERISTICAS)) { const sel = Object.keys(itens).filter((c) => (i.caracteristicas || []).includes(c)); if (sel.length) grupos[g] = sel; }
  if (outrasLista(i).length) grupos['Outras'] = outrasLista(i);
  const ficha = [['Tipo', i.tipo], ['Finalidade', COMERCIAIS.includes(i.tipo) ? 'Comercial' : 'Residencial']];
  if (i.area) ficha.push(['Área privativa', `${num(i.area)} m²`]);
  if (i.areaTotal) ficha.push(['Área total', `${num(i.areaTotal)} m²`]);
  if (i.anoConstrucao) ficha.push(['Ano de construção', String(i.anoConstrucao)]);
  if (i.posicaoSol) ficha.push(['Posição do sol', i.posicaoSol]);
  if (i.documentacao) ficha.push(['Documentação', i.documentacao]);
  if (i.situacao) ficha.push(['Situação financeira', i.situacao]);
  const yt = /(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/.exec(i.video || '');
  const o = {
    codigo: i.codigo, negocio: neg, tipo: i.tipo, bairro: i.bairro, titulo: i.titulo,
    preco: neg === 'locacao' ? i.precoLocacao : i.preco,
    area: i.area, areaTotal: i.areaTotal, quartos: i.quartos, suites: i.suites, banheiros: i.banheiros, vagas: i.vagas,
    condominio: i.condominio, iptu: i.iptu, anoConstrucao: i.anoConstrucao,
    emCondominio: /condom/i.test(i.tipo) || !!i.endereco?.condominioNome || !!i.condominio,
    descricao: paragrafos(i.descricao), caracteristicas: grupos, ficha,
    fotos: (i.fotos || []).map((f, n) => ({ src: caminhoFoto(i, n, false), grande: caminhoFoto(i, n, true), alt: f.legenda || `${i.tipo} no ${i.bairro}, foto ${n + 1}` })),
    selo: i.selo || (i.destaque ? 'Destaque' : undefined), video: yt ? yt[1] : undefined,
    real: true, data: 1000 - k
  };
  Object.keys(o).forEach((c) => (o[c] == null || o[c] === '') && delete o[c]);
  return o;
}
function gerarDadosSite() {
  const lista = publicaveis('site').sort((a, z) => String(z.atualizadoEm).localeCompare(String(a.atualizadoEm))).map(paraSite);
  const json = JSON.stringify(lista, null, 2).replace(/</g, '\\u003c');
  return `// Gerado pelo painel Vertente em ${new Date().toLocaleString('pt-BR')}. Não edite à mão: altere no painel e exporte de novo.\nwindow.IMOVEIS_CRM = ${json};\n`;
}
function gerarVrsync() {
  const c = S.config; const d = dominio();
  const lista = publicaveis('portais');
  const linhas = [];
  const t = (tag, val, attrs = '') => (val == null || val === '' ? '' : `<${tag}${attrs}>${xmlEsc(val)}</${tag}>`);
  for (const i of lista) {
    const trans = i.negocio === 'ambos' ? 'Sale/Rent' : i.negocio === 'locacao' ? 'For Rent' : 'For Sale';
    const feats = [...new Set((i.caracteristicas || []).map((x) => FEATURE[x]).filter(Boolean))];
    const descricao = paragrafos(i.descricao).join('\n\n') + (outrasLista(i).length ? `\n\nOutras características: ${outrasLista(i).join(', ')}.` : '');
    const iptuAnual = i.iptu ? Math.round((i.iptuPeriodo === 'mensal' ? i.iptu * 12 : i.iptu)) : null;
    const end = i.endereco || {};
    linhas.push(`    <Listing>
      ${t('ListingID', i.codigo)}
      ${t('Title', i.titulo)}
      ${t('TransactionType', trans)}
      ${t('PublicationType', i.publicar?.tipoAnuncio || 'STANDARD')}
      ${d ? t('DetailViewUrl', urlNoSite(i)) : ''}
      <Media>
${(i.fotos || []).map((f, n) => `        <Item medium="image" caption="${xmlEsc(f.legenda || '')}"${n === 0 ? ' primary="true"' : ''}>${xmlEsc(`${d}/img/${caminhoFoto(i, n, true)}`)}</Item>`).join('\n')}${/youtu/.test(i.video || '') ? `\n        <Item medium="video">${xmlEsc(i.video)}</Item>` : ''}
      </Media>
      <Details>
        ${t('UsageType', COMERCIAIS.includes(i.tipo) ? 'Commercial' : 'Residential')}
        ${t('PropertyType', TIPOS[i.tipo] || 'Residential / Home')}
        <Description><![CDATA[${descricao.replace(/]]>/g, ']]]]><![CDATA[>').replace(/\n\s*\n/g, '\u0001')}]]></Description>
        ${i.negocio !== 'locacao' && i.preco ? t('ListPrice', Math.round(i.preco), ' currency="BRL"') : ''}
        ${i.negocio !== 'venda' && i.precoLocacao ? t('RentalPrice', Math.round(i.precoLocacao), ' currency="BRL" period="Monthly"') : ''}
        ${i.condominio ? t('PropertyAdministrationFee', Math.round(i.condominio), ' currency="BRL"') : ''}
        ${iptuAnual ? t('YearlyTax', iptuAnual, ' currency="BRL"') : ''}
        ${i.area ? t('LivingArea', Math.round(i.area), ' unit="square metres"') : ''}
        ${i.areaTotal ? t('LotArea', Math.round(i.areaTotal), ' unit="square metres"') : ''}
        ${SEM_COMODOS.includes(i.tipo) ? '' : [t('Bedrooms', i.quartos), t('Bathrooms', i.banheiros), t('Suites', i.suites)].join('')}
        ${t('Garage', i.vagas, ' type="Parking Space"')}
        ${t('YearBuilt', i.anoConstrucao)}
        ${feats.length ? `<Features>${feats.map((f) => t('Feature', f)).join('')}</Features>` : ''}
      </Details>
      <Location displayAddress="${end.exibir === 'completo' ? 'All' : end.exibir === 'rua' ? 'Street' : 'Neighborhood'}">
        <Country abbreviation="BR">Brasil</Country>
        <State abbreviation="${xmlEsc((end.uf || 'RJ').toUpperCase())}">${xmlEsc((end.uf || 'RJ').toUpperCase() === 'RJ' ? 'Rio de Janeiro' : end.uf)}</State>
        ${t('City', end.cidade || 'Teresópolis')}
        ${t('Neighborhood', i.bairro)}
        ${t('Address', end.rua)}
        ${t('StreetNumber', end.numero)}
        ${t('Complement', end.complemento)}
        ${t('PostalCode', String(end.cep || '').replace(/\D/g, ''))}
      </Location>
      <ContactInfo>
        ${t('Name', c.contato || c.empresa)}
        ${t('Email', c.email)}
        ${t('Website', d)}
        ${t('Telephone', c.telefone)}
      </ContactInfo>
    </Listing>`.replace(/\n\s+\n/g, '\n').replace(/^\s+$/gm, ''));
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<ListingDataFeed xmlns="http://www.vivareal.com/schemas/1.0/VRSync" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.vivareal.com/schemas/1.0/VRSync http://xml.vivareal.com/vrsync.xsd">
  <Header>
    ${'<Provider>' + xmlEsc(c.empresa || 'Vertente Imóveis') + '</Provider>'}
    ${c.email ? '<Email>' + xmlEsc(c.email) + '</Email>' : ''}
    ${'<ContactName>' + xmlEsc(c.contato || c.empresa) + '</ContactName>'}
    <PublishDate>${new Date().toISOString().slice(0, 19)}</PublishDate>
    ${c.telefone ? '<Telephone>' + xmlEsc(c.telefone) + '</Telephone>' : ''}
  </Header>
  <Listings>
${linhas.join('\n')}
  </Listings>
</ListingDataFeed>
`.replace(/\n\s*\n/g, '\n').replace(/\u0001/g, '\n\n');
}
async function fotoParaZip(i, f, n, zip, progresso) {
  const id = f.marcada || f.original;
  const r = await fetch(blobUrl(id));
  if (!r.ok) throw new Error(`Foto ${n + 1} do imóvel ${i.codigo} não encontrada.`);
  const grande = await r.blob();
  const img = await abrirImagem(grande);
  const pequena = await paraBlob(redimensionar(img, 960), 0.82);
  zip.file('img/' + caminhoFoto(i, n, true), grande);
  zip.file('img/' + caminhoFoto(i, n, false), pequena);
  progresso();
}
const LEIA_ME = () => `PACOTE DO SITE — VERTENTE IMÓVEIS
Gerado em ${new Date().toLocaleString('pt-BR')}

O que tem aqui
- js/imoveis-dados.js ......... imóveis ativos marcados para o site
- img/imoveis/ ................. fotos com marca d'água (versão normal e grande)
- feeds/grupo-olx-vrsync.xml ... arquivo para ZAP Imóveis, VivaReal e OLX

Como atualizar o site
1. Copie as pastas js/ e img/ para a pasta do site, substituindo os arquivos.
2. Envie o site para a hospedagem.

Como ligar os portais (uma vez só)
1. Copie a pasta feeds/ para a hospedagem junto com o site.
2. O endereço do arquivo será: ${dominio()}/feeds/grupo-olx-vrsync.xml
3. No Canal Pro (Grupo OLX), na área de integração, informe esse endereço.
4. A partir daí, toda vez que você publicar o pacote novo, os portais leem as mudanças sozinhos.

Importante
- As fotos dos portais são lidas do site. Se a hospedagem estiver fora do ar, o portal não consegue baixar as fotos.
- Dados de proprietário e de captação nunca entram neste pacote.
`;
async function exportar(tipo, botao) {
  if (!S.downloads) return toast('Download indisponível nesta visualização. Abra o painel no navegador do computador.');
  if (typeof JSZip === 'undefined') return toast('Biblioteca de compactação não carregou. Recarregue a página.');
  const rotulo = botao.innerHTML; botao.disabled = true;
  try {
    const zip = new JSZip();
    const portais = publicaveis('portais');
    if (tipo === 'site') {
      const site = publicaveis('site');
      zip.file('js/imoveis-dados.js', gerarDadosSite());
      const unicos = new Map([...site, ...portais].map((i) => [i.codigo, i]));
      const total = [...unicos.values()].reduce((s, i) => s + (i.fotos || []).length, 0);
      let feitas = 0;
      const prog = () => { feitas++; botao.textContent = `Preparando fotos ${feitas}/${total}…`; };
      for (const i of unicos.values()) for (const [n, f] of (i.fotos || []).entries()) await fotoParaZip(i, f, n, zip, prog);
      zip.file('LEIA-ME.txt', LEIA_ME());
    }
    zip.file('feeds/grupo-olx-vrsync.xml', gerarVrsync());
    botao.textContent = 'Compactando…';
    const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
    const data = new Date().toISOString().slice(0, 10);
    await S.downloads.save({ filename: tipo === 'site' ? `vertente-site-${data}.zip` : `vertente-portais-${data}.zip`, data: blob });
    await S.db.doc('config/publicacao').set({ ultima: agora(), tipo, site: publicaveis('site').length, portais: portais.length });
    toast('Pacote baixado.');
  } catch (e) {
    if (e?.code === 'declined') toast('Download cancelado.');
    else toast(e?.message || 'Não foi possível gerar o pacote.', 5000);
  } finally { botao.disabled = false; botao.innerHTML = rotulo; }
}

// ---------------------------------------------------------------- tela: publicar
function telaPublicar() {
  const site = publicaveis('site'), portais = publicaveis('portais');
  const comPend = [...new Map([...site, ...portais].map((i) => [i.codigo, i])).values()].map((i) => [i, pendencias(i)]).filter(([, p]) => p.length);
  const fotos = new Set([...site, ...portais].map((i) => i.codigo)).size;
  const v = $('#vista');
  v.innerHTML = `
    <div class="topo-mobile">Vertente</div>
    <header class="cabeca"><div><h1>Publicar</h1><p>Gere o pacote com os imóveis ativos para atualizar o site e os portais.</p></div></header>
    <div class="duas-colunas">
      <div>
        <section class="cartao bloco"><h2>O que vai ser publicado</h2>
          <div class="resumo" style="grid-template-columns:repeat(2,1fr);margin:14px 0 0">
            <div class="cartao"><strong>${site.length}</strong><span>imóveis no site</span></div>
            <div class="cartao"><strong>${portais.length}</strong><span>imóveis nos portais</span></div>
          </div>
          <p class="ajuda" style="margin:14px 0 0">Entram apenas imóveis com status <b>Ativo</b> e o canal ligado. ${S.ultima ? `Última publicação: ${esc(new Date(S.ultima.ultima).toLocaleString('pt-BR'))}.` : 'Nenhuma publicação feita ainda.'}</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px">
            <button class="btn btn--vinho" id="exp-site" ${!fotos ? 'disabled' : ''}>${ico('pacote', 18)} Baixar pacote do site</button>
            <button class="btn btn--contorno" id="exp-portais" ${!portais.length ? 'disabled' : ''}>Só o arquivo dos portais</button>
          </div>
        </section>
        <section class="cartao bloco"><h2>Pendências</h2>
          ${comPend.length ? `<p class="ajuda">Esses imóveis vão ser publicados, mas o anúncio fica mais fraco ou pode ser recusado pelo portal.</p><ul class="lista-pend">${comPend.map(([i, p]) => `<li><span><b>${esc(i.codigo)}</b> · ${esc(p.join(' · '))}</span><a href="#/imovel/${encodeURIComponent(i.codigo)}">Corrigir</a></li>`).join('')}</ul>` : `<div class="aviso aviso--ok">${ico('ok')}<p>Nenhuma pendência nos imóveis ativos.</p></div>`}
        </section>
      </div>
      <section class="cartao bloco"><h2>Como funciona</h2>
        <ol class="passos" style="margin-top:16px">
          <li><div><b>Baixe o pacote</b><p>Um arquivo .zip com os dados do site, as fotos com marca d’água e o XML dos portais.</p></div></li>
          <li><div><b>Atualize o site</b><p>Copie as pastas <code>js</code> e <code>img</code> do pacote para a pasta do site e envie para a hospedagem.</p></div></li>
          <li><div><b>Ligue os portais uma vez</b><p>No Canal Pro (ZAP, VivaReal e OLX), cadastre o endereço <code>${esc(dominio())}/feeds/grupo-olx-vrsync.xml</code>. Depois disso, o portal lê as atualizações sozinho, normalmente uma vez por dia.</p></div></li>
          <li><div><b>Repita a cada mudança</b><p>Mudou preço, vendeu, captou? Altere aqui, baixe o pacote e suba de novo.</p></div></li>
        </ol>
        <div class="aviso aviso--info" style="margin-top:18px">${ico('info')}<div><p>O arquivo segue o padrão VRSync do Grupo OLX. Antes do primeiro envio, peça ao suporte do Canal Pro para validar o arquivo: é normal o portal pedir ajustes em algum campo.</p></div></div>
      </section>
    </div>`;
  $('#exp-site').addEventListener('click', (e) => exportar('site', e.currentTarget));
  $('#exp-portais').addEventListener('click', (e) => exportar('portais', e.currentTarget));
}

// ---------------------------------------------------------------- tela: configurações
function telaConfig() {
  const c = clone(S.config); c.marca = Object.assign({}, CONFIG_PADRAO.marca, c.marca);
  const v = $('#vista');
  v.innerHTML = `
    <div class="topo-mobile">Vertente</div>
    <header class="cabeca"><div><h1>Configurações</h1><p>Dados da empresa nos anúncios e marca d’água das fotos.</p></div></header>
    <div class="duas-colunas">
      <section class="cartao bloco"><h2>Empresa</h2><p class="ajuda">Vão no cabeçalho do arquivo dos portais e no contato de cada anúncio.</p>
        <div class="grade">
          <label class="campo c12"><span>Nome</span><input data-c="empresa" value="${esc(c.empresa)}"></label>
          <label class="campo c6"><span>CRECI (PJ)</span><input data-c="creci" value="${esc(c.creci)}" placeholder="Ex.: 12345-J"></label>
          <label class="campo c6"><span>Nome do contato</span><input data-c="contato" value="${esc(c.contato)}"></label>
          <label class="campo c6"><span>E-mail para leads</span><input type="email" data-c="email" value="${esc(c.email)}"></label>
          <label class="campo c6"><span>Telefone / WhatsApp</span><input type="tel" data-c="telefone" value="${esc(c.telefone)}" placeholder="(21) 99999-9999"></label>
          <label class="campo c12"><span>Endereço do site</span><input type="url" data-c="dominio" value="${esc(c.dominio)}"><small>As fotos dos portais são lidas desse endereço.</small></label>
        </div></section>
      <section class="cartao bloco"><h2>Marca d’água</h2><p class="ajuda">Discreta, sem telefone ou site: os portais costumam recusar fotos com contato escrito.</p>
        <div class="previa-marca" style="margin-bottom:16px"><canvas id="previa" width="1200" height="900" aria-label="Prévia da marca d’água"></canvas></div>
        <div class="grade">
          <div class="campo c12"><span>Usar</span><div class="opcoes">
            <label class="opcao"><input type="radio" name="mtipo" value="texto" ${c.marca.tipo !== 'logo' ? 'checked' : ''}><span>Texto</span></label>
            <label class="opcao"><input type="radio" name="mtipo" value="logo" ${c.marca.tipo === 'logo' ? 'checked' : ''}><span>Logo (PNG transparente)</span></label></div></div>
          <label class="campo c12" id="m-texto-c"><span>Texto</span><input data-m="texto" value="${esc(c.marca.texto)}" maxlength="30"></label>
          <div class="campo c12" id="m-logo-c"><span>Logo</span><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><label class="btn btn--contorno btn--pequeno">Enviar logo<input type="file" id="m-logo" accept="image/png,image/svg+xml,image/webp" hidden></label><small id="m-logo-st">${c.marca.logo ? 'Logo enviada.' : 'Use a versão branca, com fundo transparente.'}</small></div></div>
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
    $('#m-texto-c').hidden = c.marca.tipo === 'logo'; $('#m-logo-c').hidden = c.marca.tipo !== 'logo';
    $('#m-op-v').textContent = Math.round(c.marca.opacidade * 100) + '%'; $('#m-tam-v').textContent = Math.round(c.marca.tamanho * 100) + '% da largura';
    const cv = $('#previa'); if (!cv) return; const ctx = cv.getContext('2d');
    if (amostra) { const k = Math.max(cv.width / amostra.width, cv.height / amostra.height); const w = amostra.width * k, h = amostra.height * k; ctx.drawImage(amostra, (cv.width - w) / 2, (cv.height - h) / 2, w, h); }
    else { const g = ctx.createLinearGradient(0, 0, cv.width, cv.height); g.addColorStop(0, '#6f8a6a'); g.addColorStop(1, '#2f3d36'); ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height); }
    await document.fonts?.ready;
    const logo = c.marca.tipo === 'logo' ? await carregarLogo(c.marca.logo).catch(() => null) : null;
    desenharMarca(ctx, cv.width, cv.height, c.marca, logo);
  };
  if (primeira) { const img = new Image(); img.onload = () => { amostra = img; pintar(); }; img.src = blobUrl(primeira.original); }
  pintar();
  let mudouMarca = false;
  const sujo = () => { $('#estado').textContent = 'Alterações não salvas'; };
  v.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.c) c[el.dataset.c] = el.value.trim();
    if (el.dataset.m) { c.marca[el.dataset.m] = el.type === 'range' ? Number(el.value) : el.value; mudouMarca = true; pintar(); }
    if (el.name === 'mtipo') { c.marca.tipo = el.value; mudouMarca = true; pintar(); }
    sujo();
  });
  $('#m-logo').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    if (!S.assets) return toast('Você precisa ser editor para enviar a logo.');
    $('#m-logo-st').textContent = 'Enviando…';
    try { const a = await S.assets.upload(f, { type: f.type || 'image/png' }); c.marca.logo = a.id; c.marca.tipo = 'logo'; $$('input[name="mtipo"]').forEach((r) => { r.checked = r.value === 'logo'; }); mudouMarca = true; $('#m-logo-st').textContent = 'Logo enviada.'; pintar(); sujo(); }
    catch (err) { $('#m-logo-st').textContent = erroAsset(err); }
  });
  $('#salvar-config').addEventListener('click', async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try {
      if (c.dominio && !/^https:\/\//.test(c.dominio)) { toast('O endereço do site precisa começar com https://'); return; }
      await S.db.doc('config/empresa').set(c);
      S.config = c; $('#estado').textContent = 'Salvo';
      toast('Configurações salvas.');
      if (mudouMarca) {
        const qtd = [...S.imoveis.values()].reduce((s, i) => s + (i.fotos || []).length, 0);
        $('#m-aviso').innerHTML = qtd ? `<div class="aviso aviso--alerta" style="margin-top:16px">${ico('alerta')}<div><p>A nova marca vale para as próximas fotos. As ${qtd} fotos já cadastradas continuam com a marca antiga.</p><p><button class="btn btn--contorno btn--pequeno" id="remarcar-tudo" style="margin-top:6px">Reaplicar nas ${qtd} fotos</button></p></div></div>` : '';
        $('#remarcar-tudo')?.addEventListener('click', remarcarTudo);
      }
    } catch (err) { toast('Não foi possível salvar.'); }
    finally { b.disabled = false; }
  });
}
async function remarcarTudo(e) {
  const b = e.currentTarget; b.disabled = true;
  const lista = [...S.imoveis.values()].filter((i) => (i.fotos || []).length);
  const total = lista.reduce((s, i) => s + i.fotos.length, 0); let n = 0;
  for (const i of lista) {
    const novo = clone(i); const velhas = [];
    for (let k = 0; k < novo.fotos.length; k++) {
      b.textContent = `Reaplicando ${++n}/${total}…`;
      try { const r = await remarcar(novo.fotos[k]); if (novo.fotos[k].marcada) velhas.push(novo.fotos[k].marcada); novo.fotos[k] = { original: r.original, marcada: r.marcada, legenda: r.legenda || '', marcaEm: r.marcaEm }; } catch (err) { /* mantém a antiga */ }
    }
    novo.atualizadoEm = agora();
    try { await S.db.doc('imoveis/' + i.codigo).set(novo); for (const id of velhas) { try { await S.assets.delete(id); } catch (x) { /* segue */ } } } catch (err) { toast(`Não foi possível atualizar ${i.codigo}.`); }
  }
  S.uploadsSessao.clear();
  b.textContent = 'Pronto'; toast('Marca d’água reaplicada.');
}

// ---------------------------------------------------------------- início
async function iniciar() {
  montarNav();
  window.addEventListener('hashchange', rota);
  window.addEventListener('beforeunload', (e) => { if (S.form?.sujo) { e.preventDefault(); e.returnValue = ''; } });
  const v = $('#vista');
  v.innerHTML = `<div class="carregando"><div class="giro"></div><p>Carregando o cadastro…</p></div>`;
  const cl = window.claude;
  if (!cl?.use) { v.innerHTML = `<div class="cartao vazio"><h2>Abra este painel pelo Claude</h2><p>O cadastro só funciona dentro do claude.ai, com a sua conta.</p></div>`; return; }
  const [db, assets, downloads] = await Promise.all([cl.use('db'), cl.use('assets'), cl.use('downloads')]);
  S.db = db; S.assets = assets; S.downloads = downloads;
  if (!db) { v.innerHTML = `<div class="cartao vazio"><h2>Sem acesso ao cadastro</h2><p>Entre na sua conta do Claude ou peça acesso ao dono do painel.</p></div>`; return; }
  $('#papel').innerHTML = assets ? '<b>Editor</b> · pode cadastrar e enviar fotos' : '<b>Leitura</b> · peça acesso de editor';
  const limite = setTimeout(() => { if (!S.carregado) v.innerHTML = `<div class="cartao vazio"><h2>O cadastro está demorando</h2><p>Verifique a conexão. Os dados aparecem assim que o servidor responder.</p></div>`; }, 10000);
  db.doc('config/empresa').onSnapshot((s) => {
    if (s.exists) { const c = s.data(); S.config = Object.assign(clone(CONFIG_PADRAO), clone(c)); S.config.marca = Object.assign({}, CONFIG_PADRAO.marca, c.marca || {}); }
  }, () => {});
  db.doc('config/publicacao').onSnapshot((s) => { S.ultima = s.exists ? s.data() : null; }, () => {});
  db.collection('imoveis').onSnapshot((snap) => {
    S.imoveis = new Map(snap.docs.map((d) => [d.id, d.data()]));
    if (snap.metadata.fromCache && !S.carregado) return;
    const primeira = !S.carregado;
    S.carregado = true; clearTimeout(limite);
    const h = location.hash || '#/imoveis';
    // Não redesenha o formulário aberto (perderia o que está sendo digitado)
    if (primeira || (!h.startsWith('#/imovel/') && h !== '#/novo' && h !== '#/config')) rota();
  }, (e) => {
    clearTimeout(limite);
    v.innerHTML = `<div class="cartao vazio"><h2>Não foi possível abrir o cadastro</h2><p>${e?.code === 'revoked' ? 'O acesso a este painel mudou.' : 'Tente recarregar a página.'}</p></div>`;
  });
}
iniciar();
