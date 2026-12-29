// Vertente Imóveis — animações do site. Só enfeitam o que as páginas já mostram.
// Carrega no <head>: a classe "anima" no <html> é o que liga os efeitos (css/animacoes.css).
// Sem JavaScript, sem este arquivo ou com "reduzir movimento", tudo aparece direto, como sempre.
(() => {
  const raiz = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window) || !raiz.animate) return;
  raiz.classList.add('anima');

  // A mesma lista está em css/animacoes.css, que esconde o que ainda não apareceu.
  const ENTRAM = '.vitrine__titulo > *, .metodo__intro > *, .titulo-secao, .card, .metodo__item, .banner, .anuncie, .imovel-galeria > *, .imovel-cabecalho, .imovel-numeros, .imovel-bloco:not(#bloco-ficha), #bloco-ficha > h2, .imovel-ficha > div, .imovel-valor, .imovel-lateral > .ajuda';
  const CONTAM = '#numeros strong, #preco';
  const observados = new WeakSet();

  // ---------- Entrada: itens do mesmo grupo em cascata, 0,08 s entre eles, no máximo 6 atrasos
  function entrar(el, ordem) {
    if (el.classList.contains('an-ok')) return;
    el.style.setProperty('--an-atraso', `${Math.min(ordem, 6) * 0.08}s`);
    el.classList.add('an-ok', 'an-entra');
    el.addEventListener('animationend', function fim(e) {
      if (e.target !== el) return;
      el.removeEventListener('animationend', fim); el.classList.remove('an-entra'); el.style.removeProperty('--an-atraso');
      if (!el.getAttribute('style')) el.removeAttribute('style');
    });
  }
  const aparecer = new IntersectionObserver((lista) => {
    const ordem = new Map();
    lista.filter((x) => x.isIntersecting).forEach(({ target }) => {
      aparecer.unobserve(target);
      // Fileira que passa para os lados: entra inteira, para nenhum card surgir vazio ao deslizar.
      const itens = target.matches('.vitrine__trilho') ? target.querySelectorAll('.card') : [target];
      itens.forEach((el) => { const n = ordem.get(el.parentElement) || 0; ordem.set(el.parentElement, n + 1); entrar(el, n); });
    });
  }, { rootMargin: '0px 0px -8% 0px' });

  // ---------- Números: de zero ao valor em 1,1 s, no formato brasileiro
  const NUMERO = /\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g;
  function contar(el) {
    const no = el.firstChild; if (el.childNodes.length !== 1 || no.nodeType !== 3 || !/[1-9]/.test(no.data)) return;
    const final = no.data, inicio = performance.now(); let pronto = false;
    const acabar = () => { if (!pronto) no.data = final; pronto = true; };
    const passo = () => {
      if (pronto) return; const p = (performance.now() - inicio) / 1100; if (p >= 1) return acabar(); const q = 1 - (1 - Math.max(0, p)) ** 3;
      no.data = final.replace(NUMERO, (m) => { const casas = m.split(',')[1]?.length || 0, v = Number(m.replace(/\./g, '').replace(',', '.')) * q; return (casas ? v : Math.floor(v)).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }); });
      requestAnimationFrame(passo);
    };
    passo(); setTimeout(acabar, 1150); // garante o valor certo mesmo com a aba escondida
  }
  const numeros = new IntersectionObserver((lista) => lista.forEach((x) => { if (x.isIntersecting) { numeros.unobserve(x.target); contar(x.target); } }), { rootMargin: '0px 0px -8% 0px' });

  // ---------- Procura itens agora e sempre que a página criar outros (vitrine, listagem, imóvel)
  const jaVistos = new Set(); // favoritar redesenha a listagem: quem já apareceu não se anima de novo
  function procurar() {
    document.querySelectorAll(ENTRAM).forEach((el) => {
      if (observados.has(el) || el.classList.contains('an-ok')) return; observados.add(el);
      if (el.closest('#lista')) { const k = el.querySelector('.card__info')?.href; if (jaVistos.has(k)) return el.classList.add('an-ok'); jaVistos.add(k); }
      const fileira = el.closest('.vitrine__trilho'); aparecer.observe(fileira || el);
    });
  }
  const olho = new MutationObserver(procurar);
  olho.observe(raiz, { childList: true, subtree: true });

  // ---------- Cabeçalho
  const rolou = () => raiz.classList.toggle('an-rolou', scrollY > 24);
  addEventListener('scroll', rolou, { passive: true });

  document.addEventListener('DOMContentLoaded', () => {
    procurar(); rolou();
    document.querySelectorAll(CONTAM).forEach((el) => numeros.observe(el));

    // ---------- Fotos e indicadores da abertura: acompanham o slider de main.js, sem comandá-lo
    const hero = document.querySelector('.hero'), pontos = hero?.querySelector('.hero__pontos'); if (!pontos?.children.length) return;
    let barra = null; const zooms = new WeakMap();
    const encher = () => {
      barra?.cancel(); const b = pontos.querySelector('[aria-selected="true"]');
      barra = b.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 6000, fill: 'both', pseudoElement: '::after' });
      barra.startTime = document.timeline.currentTime; // conta desde já, sem esperar o próximo quadro
    };
    new MutationObserver(() => {
      encher(); const img = hero.querySelector('.hero__slide.ativo img'); zooms.get(img)?.cancel();
      zooms.set(img, img.animate([{ transform: 'scale(1.07)' }, { transform: 'scale(1)' }], { duration: 8000, easing: 'ease-out' }));
    }).observe(pontos, { subtree: true, attributeFilter: ['aria-selected'] });
    hero.addEventListener('mouseenter', () => barra?.pause());
    hero.addEventListener('focusin', () => barra?.pause());
    hero.addEventListener('mouseleave', encher); // o slider também recomeça os 6 s aqui
    hero.addEventListener('click', (e) => { if (e.target.closest('.hero__ponto, .hero__seta')) encher(); });
    encher();
  });
})();
