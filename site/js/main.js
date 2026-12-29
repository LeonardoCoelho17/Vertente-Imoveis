// Vertente Imóveis — interações da home

// Abas da vitrine (Venda, Locação, Destaques)
const abas = document.querySelectorAll('.aba');

function ativarAba(aba) {
  abas.forEach((item) => {
    const ativa = item === aba;
    item.setAttribute('aria-selected', String(ativa));
    item.tabIndex = ativa ? 0 : -1;
    document.getElementById(item.getAttribute('aria-controls')).hidden = !ativa;
  });
}

abas.forEach((aba, i) => {
  aba.addEventListener('click', () => ativarAba(aba));
  aba.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const passo = e.key === 'ArrowRight' ? 1 : -1;
    const proxima = abas[(i + passo + abas.length) % abas.length];
    ativarAba(proxima);
    proxima.focus();
  });
});

// Menu no celular
const botaoMenu = document.querySelector('.menu-toggle');
const menu = document.getElementById('menu-principal');

botaoMenu.addEventListener('click', () => {
  const aberto = menu.classList.toggle('aberto');
  botaoMenu.setAttribute('aria-expanded', String(aberto));
  botaoMenu.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
});

// Busca da home: leva para Comprar ou Alugar com os filtros escolhidos
const busca = document.querySelector('.busca');
if (busca) {
  // As faixas de valor mudam conforme compra ou aluguel
  const max = busca.elements.max;
  const faixas = { comprar: max.innerHTML, alugar: '<option value="">Qualquer valor</option><option value="3000">R$ 3 mil</option><option value="5000">R$ 5 mil</option><option value="8000">R$ 8 mil</option><option value="12000">R$ 12 mil</option>' };
  const trocar = () => { max.innerHTML = faixas[busca.elements.negocio.value]; };
  busca.elements.negocio.addEventListener('change', trocar);
  trocar();
  busca.addEventListener('submit', (e) => {
    e.preventDefault();
    const dados = new FormData(busca);
    const destino = dados.get('negocio') === 'alugar' ? 'alugar.html' : 'comprar.html';
    dados.delete('negocio');
    const qs = new URLSearchParams([...dados].filter(([, v]) => v)).toString();
    location.href = '/' + destino + (qs ? '?' + qs : '');
  });
}

// Slider da abertura: troca as fotos a cada 6 segundos
{
  const slides = [...document.querySelectorAll('.hero__slide')];
  const pontos = document.querySelector('.hero__pontos');
  const legenda = document.getElementById('hero-legenda');
  if (slides.length > 1 && pontos) {
    let atual = 0;
    let timer = null;
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    pontos.innerHTML = slides.map((s, i) =>
      `<button type="button" class="hero__ponto" role="tab" aria-label="Foto ${i + 1} de ${slides.length}" aria-selected="${i === 0}"></button>`
    ).join('');
    const botoes = [...pontos.children];

    function mostrar(n) {
      atual = (n + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('ativo', i === atual));
      botoes.forEach((b, i) => b.setAttribute('aria-selected', String(i === atual)));
      if (legenda) legenda.textContent = slides[atual].dataset.legenda || '';
    }
    function iniciar() { if (!reduzir) { parar(); timer = setInterval(() => mostrar(atual + 1), 6000); } }
    function parar() { if (timer) clearInterval(timer); timer = null; }

    botoes.forEach((b, i) => b.addEventListener('click', () => { mostrar(i); iniciar(); }));
    document.querySelectorAll('.hero__seta').forEach((b) =>
      b.addEventListener('click', () => { mostrar(atual + Number(b.dataset.dir)); iniciar(); })
    );
    const hero = document.querySelector('.hero');
    hero.addEventListener('mouseenter', parar);
    hero.addEventListener('mouseleave', iniciar);
    hero.addEventListener('focusin', parar);
    iniciar();
  }
}
