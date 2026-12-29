// Animações do painel: só enfeitam o que a tela já desenhou. Mexem apenas em opacity e transform,
// nunca seguram um clique e não rodam para quem pediu menos movimento no aparelho.
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const SUAVE = 'cubic-bezier(.22, 1, .36, 1)';
const naTela = (r) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;

// ---------- Troca de tela
let atual = null, abertura = 0, vistos = new Map(), olho = null;
export function abrirTela(chave, v) {
  if (chave === atual) return; // recarregar a mesma tela não é troca
  atual = chave; abertura++; vistos = new Map(); olho?.disconnect(); olho = null;
  if (!calmo()) v.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
}

// ---------- Números e barras: uma vez por abertura da tela, quando aparecem
const NUMERO = /\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g;
function contarUm(el, inicio) {
  const nos = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (/[1-9]/.test(w.currentNode.data)) nos.push([w.currentNode, w.currentNode.data]);
  if (!nos.length) return;
  let fim = false; const acabar = () => { if (!fim) nos.forEach(([n, t]) => { n.data = t; }); fim = true; };
  const passo = () => {
    if (fim || !el.isConnected) return; const p = (performance.now() - inicio) / 900; if (p >= 1) return acabar(); const q = 1 - (1 - Math.max(0, p)) ** 3;
    nos.forEach(([n, t]) => { n.data = t.replace(NUMERO, (m) => { const casas = m.split(',')[1]?.length || 0, x = Number(m.replace(/\./g, '').replace(',', '.')) * q; return (casas ? x : Math.floor(x)).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }); }); });
    requestAnimationFrame(passo);
  };
  passo(); setTimeout(acabar, Math.max(0, inicio + 950 - performance.now())); // vale mesmo com a aba escondida
}
export function revelar(raiz, numeros, barras) {
  if (calmo()) return; olho?.disconnect(); const espera = new Map();
  olho = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting && espera.has(x.target)) { olho.unobserve(x.target); espera.get(x.target)(); espera.delete(x.target); } }));
  const quandoAparecer = (el, chave, fn) => {
    const ja = vistos.get(chave); if (ja != null) return fn(ja);
    const comecar = () => { const t = performance.now(); vistos.set(chave, t); fn(t); };
    if (naTela(el.getBoundingClientRect())) comecar(); else { espera.set(el, comecar); olho.observe(el); }
  };
  raiz.querySelectorAll(numeros).forEach((el, k) => quandoAparecer(el, 'n' + k, (t) => { if (performance.now() - t < 900) contarUm(el, t); }));
  if (barras) raiz.querySelectorAll(barras).forEach((el, k) => {
    if (performance.now() - (vistos.get('b' + k) ?? Infinity) >= 800) return;
    const l = [...el.querySelectorAll('i')].map((i) => { const a = i.animate([{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 800, easing: SUAVE }); a.pause(); return a; });
    quandoAparecer(el, 'b' + k, (t) => l.forEach((a) => { a.currentTime = performance.now() - t; a.play(); }));
  });
}

// ---------- Listas: compara antes e depois de redesenhar. A chave é um data-atributo do item.
const pintado = new WeakMap();
const entrar = (el) => el.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: SUAVE });
export function redesenhar(box, sel, chave, pintar) {
  const primeira = pintado.get(box) !== abertura; pintado.set(box, abertura);
  if (primeira || calmo()) return void pintar();
  const velhos = [...box.querySelectorAll(sel)], existiam = new Set(velhos.map((el) => el.dataset[chave])), antes = new Map();
  velhos.forEach((el) => { const r = el.getBoundingClientRect(); if (naTela(r)) antes.set(el.dataset[chave], { el, r }); });
  pintar();
  const novos = [...box.querySelectorAll(sel)]; if (velhos[0] && novos[0] && velhos[0].tagName !== novos[0].tagName) return; // trocou grade por lista
  const mudar = novos.map((el) => [el, el.dataset[chave], el.getBoundingClientRect()]).filter(([, , r]) => naTela(r));
  mudar.forEach(([el, k, r]) => {
    const a = antes.get(k); antes.delete(k);
    if (a && a.el.closest('[data-etapa]')?.dataset.etapa !== el.closest('[data-etapa]')?.dataset.etapa) entrar(el); // mudou de coluna
    else if (a) { const x = a.r.left - r.left, y = a.r.top - r.top; if (Math.abs(x) + Math.abs(y) > 1) el.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], { duration: 240, easing: SUAVE }); } else if (!existiam.has(k)) entrar(el);
  });
  const ficaram = new Set(novos.filter((el) => el.getBoundingClientRect().height).map((el) => el.dataset[chave]));
  antes.forEach(({ el, r }, k) => {
    if (ficaram.has(k) || el.isConnected || el.tagName === 'TR') return;
    // O item já saiu da lista: isto é só a imagem dele se apagando, sem clique nem leitura.
    [el, ...el.querySelectorAll('*')].forEach((x) => { x.removeAttribute('id'); Object.keys(x.dataset).forEach((d) => delete x.dataset[d]); });
    el.inert = true; el.setAttribute('aria-hidden', 'true'); el.classList.add('saindo'); Object.assign(el.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); document.body.append(el);
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-out', fill: 'forwards' }); setTimeout(() => el.remove(), 170);
  });
}

// ---------- Contato ou imóvel novo: fundo vinho claro que some em 2 s, na primeira vez que aparece
const conhecidos = {}, novidades = new Map();
export function conhecer(tipo, ids) {
  const c = conhecidos[tipo], l = [...ids].map(String); if (!c) { conhecidos[tipo] = new Set(l); return; }
  l.forEach((id) => { if (!c.has(id)) { c.add(id); novidades.set(tipo + id, null); } });
}
export function destacarNovos(box, sel, chave, tipo) {
  if (!novidades.size) return;
  box.querySelectorAll(sel).forEach((el) => {
    const id = tipo + el.dataset[chave]; if (!novidades.has(id)) return; if (calmo()) return void novidades.delete(id);
    if (!naTela(el.getBoundingClientRect())) return;
    const t = novidades.get(id) ?? performance.now(), passou = performance.now() - t; if (passou >= 2000) return void novidades.delete(id);
    if (novidades.get(id) == null) { novidades.set(id, t); entrar(el); }
    el.style.setProperty('--ja', `-${Math.round(passou)}ms`); el.classList.add('item-novo');
    setTimeout(() => { el.classList.remove('item-novo'); el.style.removeProperty('--ja'); novidades.delete(id); }, 2000 - passou);
  });
}

// ---------- Botão Salvar
const botoes = new WeakMap();
function rotulo(b, html) {
  const x = botoes.get(b) || { html: b.innerHTML }; clearTimeout(x.t); botoes.set(b, x); b.innerHTML = `<span>${html}</span>`;
  if (!calmo()) b.firstChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 }); return x;
}
export function salvando(b) { if (b) rotulo(b, 'Salvando…'); }
export function voltarBotao(b) { const x = b && botoes.get(b); if (!x) return; clearTimeout(x.t); b.innerHTML = x.html; botoes.delete(b); }
// O botão continua clicável enquanto mostra "Salvo".
export function salvo(b) { if (b) rotulo(b, '✓ Salvo').t = setTimeout(() => voltarBotao(b), 2000); }

// ---------- Foto: da prévia para a versão com marca d'água, só depois que ela carregou
export function trocarFoto(caixa, f, acabou) {
  const img = caixa.querySelector('.foto__final'), aviso = caixa.querySelector('.foto__progresso');
  const fim = () => { if (!f._antes) return; const url = f._antes; delete f._antes; delete f._troca; acabou(); URL.revokeObjectURL(url); };
  const ir = () => {
    if (!f._antes || !img.isConnected) return; if (calmo()) return fim(); const t = f._troca ??= performance.now();
    [[img, [{ opacity: 0 }, { opacity: 1 }]], [aviso, [{ opacity: 1 }, { opacity: 1, offset: .5 }, { opacity: 0 }]]].forEach(([el, q]) => { const a = el.animate(q, { duration: 700, easing: 'ease-out', fill: 'both' }); a.currentTime = performance.now() - t; });
    setTimeout(fim, Math.max(0, t + 700 - performance.now()));
  };
  if (img.complete) ir(); else { img.onload = ir; img.onerror = fim; }
}
