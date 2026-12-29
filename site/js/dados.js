// Vertente Imóveis — dados dos imóveis e slider de fotos dos cards
//
// Lista usada pela home (Seleção Vertente) e pelas páginas Comprar e Alugar.
// Os imóveis com real: true são da Vertente; os demais são EXEMPLOS de layout.
// Na integração com o CRM, esta lista passa a vir do feed (XML ou API).
// Cada imóvel pode ter "fotos" (lista de { src, alt }); sem ela, usa "foto".

// Imóveis de exemplo: usados só no modo de teste; o site publicado traz os imóveis do banco (js/imoveis-dados.js).
const IMOVEIS_EXEMPLO = [
  // ---- Imóveis reais (complete os dados marcados com null) ----
  { codigo: '412651', negocio: 'venda', tipo: 'Casa', bairro: 'Carlos Guinle', titulo: 'Casa com piscina, jardim e vista para as montanhas', preco: 2350000, area: 341.96, areaTotal: 753, quartos: 7, suites: 3, banheiros: 5, vagas: 6, iptu: 906.37, anoConstrucao: 2000,
    descricao: [
      'Casa de 341,96 m² em um terreno de 753 m² no Carlos Guinle, com jardim gramado, piscina e vista aberta para as montanhas da serra.',
      'São 7 quartos, sendo 3 suítes, e 5 banheiros. A suíte principal tem teto de madeira e porta em arco que se abre para a varanda, de frente para o verde.',
      'A área de lazer reúne piscina, jardim, espaço gourmet com churrasqueira, churrasqueira também na varanda e espaço fitness. São 6 vagas de garagem, 3 cobertas e 3 descobertas.',
      'Imóvel escriturado e quitado, com sol da manhã.'
    ],
    caracteristicas: {
      'Lazer': ['Piscina', 'Jardim', 'Gramado', 'Espaço gourmet', 'Churrasqueira', 'Churrasqueira na varanda', 'Espaço fitness', 'Área de lazer'],
      'O imóvel': ['Sol da manhã', 'Varanda', '3 vagas cobertas', '3 vagas descobertas']
    },
    ficha: [['Tipo', 'Casa'], ['Finalidade', 'Residencial'], ['Área privativa', '341,96 m²'], ['Área total', '753 m²'], ['Ano de construção', '2000'], ['Posição do sol', 'Manhã'], ['Documentação', 'Escriturada'], ['Situação financeira', 'Quitado']], fotos: [{ src: 'casa-serra-piscina-jardim.jpg', grande: 'casa-serra-piscina-jardim-g.jpg', alt: 'Piscina e jardim com a serra ao fundo' },{ src: 'casa-serra-piscina-montanha.jpg', grande: 'casa-serra-piscina-montanha-g.jpg', alt: 'Jardim com piscina e vista para a montanha' },{ src: 'casa-serra-suite-varanda.jpg', grande: 'casa-serra-suite-varanda-g.jpg', alt: 'Suíte com porta em arco para a varanda' },{ src: 'casa-serra-suite.jpg', grande: 'casa-serra-suite-g.jpg', alt: 'Suíte com teto de madeira e cômoda' },{ src: 'casa-serra-area-gourmet.jpg', grande: 'casa-serra-area-gourmet-g.jpg', alt: 'Área gourmet com churrasqueira e sala integrada' },{ src: 'casa-serra-churrasqueira.jpg', grande: 'casa-serra-churrasqueira-g.jpg', alt: 'Churrasqueira com bancada em granito' },{ src: 'casa-serra-banheiro.jpg', grande: 'casa-serra-banheiro-g.jpg', alt: 'Banheiro com bancada de granito e pastilhas' }], real: true, data: 99 },

  // ---- Venda (exemplos) ----
  { codigo: 'V101', negocio: 'venda', tipo: 'Casa em condomínio', bairro: 'Comary', titulo: 'Casa em condomínio com vista para a serra', preco: 2450000, condominio: 1450, area: 420, quartos: 4, suites: 4, vagas: 4, selo: 'Exclusivo', foto: 'imovel-casa-moderna.svg', data: 20 },
  { codigo: 'V102', negocio: 'venda', tipo: 'Apartamento', bairro: 'Alto', titulo: 'Apartamento amplo próximo à Feirinha do Alto', preco: 890000, condominio: 780, area: 128, quartos: 3, suites: 1, vagas: 2, foto: 'imovel-apartamento.svg', data: 18 },
  { codigo: 'V103', negocio: 'venda', tipo: 'Casa', bairro: 'Quebra Frascos', titulo: 'Casa de montanha cercada de verde', preco: 1650000, area: 310, quartos: 4, suites: 3, vagas: 3, foto: 'imovel-casa-montanha.svg', data: 17 },
  { codigo: 'V104', negocio: 'venda', tipo: 'Casa em condomínio', bairro: 'Golfe', titulo: 'Casa térrea em condomínio com segurança', preco: 1380000, condominio: 1100, area: 260, quartos: 3, suites: 3, vagas: 3, selo: 'Novo', foto: 'imovel-casa-moderna.svg', data: 25 },
  { codigo: 'V105', negocio: 'venda', tipo: 'Apartamento', bairro: 'Agriões', titulo: 'Cobertura com terraço e vista livre', preco: 1190000, condominio: 950, area: 165, quartos: 3, suites: 2, vagas: 2, foto: 'imovel-apartamento.svg', data: 14 },
  { codigo: 'V106', negocio: 'venda', tipo: 'Casa', bairro: 'Carlos Guinle', titulo: 'Casa clássica em rua tranquila', preco: 3200000, area: 540, quartos: 5, suites: 5, vagas: 5, selo: 'Exclusivo', foto: 'imovel-casa-montanha.svg', data: 12 },
  { codigo: 'V107', negocio: 'venda', tipo: 'Casa em condomínio', bairro: 'Parque do Imbuí', titulo: 'Casa em condomínio com área de lazer completa', preco: 1750000, condominio: 1250, area: 300, quartos: 4, suites: 2, vagas: 3, foto: 'imovel-casa-moderna.svg', data: 10 },
  { codigo: 'V108', negocio: 'venda', tipo: 'Apartamento', bairro: 'Várzea', titulo: 'Apartamento perto do centro e do comércio', preco: 620000, condominio: 520, area: 92, quartos: 2, suites: 1, vagas: 1, foto: 'imovel-apartamento.svg', data: 9 },
  { codigo: 'V109', negocio: 'venda', tipo: 'Terreno', bairro: 'Iucas', titulo: 'Terreno plano em condomínio', preco: 480000, condominio: 380, area: 1200, quartos: 0, suites: 0, vagas: 0, foto: 'imovel-casa-montanha.svg', data: 8 },
  { codigo: 'V110', negocio: 'venda', tipo: 'Casa', bairro: 'Comary', titulo: 'Casa com jardim e lareira', preco: 1980000, area: 350, quartos: 4, suites: 3, vagas: 4, foto: 'imovel-casa-montanha.svg', data: 6 },
  { codigo: 'V111', negocio: 'venda', tipo: 'Apartamento', bairro: 'Alto', titulo: 'Apartamento com varanda gourmet', preco: 760000, condominio: 690, area: 105, quartos: 3, suites: 1, vagas: 1, foto: 'imovel-apartamento.svg', data: 5 },
  { codigo: 'V112', negocio: 'venda', tipo: 'Casa em condomínio', bairro: 'Golfe', titulo: 'Casa contemporânea com pé-direito duplo', preco: 2850000, condominio: 1600, area: 460, quartos: 4, suites: 4, vagas: 4, foto: 'imovel-casa-moderna.svg', data: 3 },

  // ---- Locação ----
  { codigo: 'L201', negocio: 'locacao', tipo: 'Apartamento', bairro: 'Alto', titulo: 'Apartamento mobiliado próximo à Feirinha', preco: 3800, condominio: 650, area: 95, quartos: 2, suites: 1, vagas: 1, foto: 'imovel-apartamento.svg', data: 20 },
  { codigo: 'L202', negocio: 'locacao', tipo: 'Casa em condomínio', bairro: 'Comary', titulo: 'Casa em condomínio para temporada longa', preco: 9500, condominio: 1350, area: 280, quartos: 4, suites: 3, vagas: 3, selo: 'Exclusivo', foto: 'imovel-casa-moderna.svg', data: 19 },
  { codigo: 'L203', negocio: 'locacao', tipo: 'Casa', bairro: 'Quebra Frascos', titulo: 'Casa de montanha com lareira', preco: 7200, area: 220, quartos: 3, suites: 2, vagas: 2, foto: 'imovel-casa-montanha.svg', data: 16 },
  { codigo: 'L204', negocio: 'locacao', tipo: 'Apartamento', bairro: 'Várzea', titulo: 'Apartamento prático no centro', preco: 2400, condominio: 480, area: 70, quartos: 2, suites: 1, vagas: 1, foto: 'imovel-apartamento.svg', data: 15 },
  { codigo: 'L205', negocio: 'locacao', tipo: 'Casa em condomínio', bairro: 'Golfe', titulo: 'Casa térrea com jardim', preco: 8800, condominio: 1150, area: 250, quartos: 3, suites: 3, vagas: 3, selo: 'Novo', foto: 'imovel-casa-moderna.svg', data: 22 },
  { codigo: 'L206', negocio: 'locacao', tipo: 'Apartamento', bairro: 'Agriões', titulo: 'Apartamento com vista para o Dedo de Deus', preco: 4600, condominio: 820, area: 118, quartos: 3, suites: 1, vagas: 2, foto: 'imovel-apartamento.svg', data: 11 },
  { codigo: 'L207', negocio: 'locacao', tipo: 'Casa', bairro: 'Carlos Guinle', titulo: 'Casa ampla em rua arborizada', preco: 11500, area: 400, quartos: 5, suites: 4, vagas: 4, foto: 'imovel-casa-montanha.svg', data: 7 },
  { codigo: 'L208', negocio: 'locacao', tipo: 'Casa em condomínio', bairro: 'Parque do Imbuí', titulo: 'Casa em condomínio com piscina', preco: 6900, condominio: 1050, area: 210, quartos: 3, suites: 2, vagas: 2, foto: 'imovel-casa-moderna.svg', data: 4 },
  { codigo: 'L209', negocio: 'locacao', tipo: 'Apartamento', bairro: 'Alto', titulo: 'Apartamento com varanda e duas vagas', preco: 3500, condominio: 600, area: 88, quartos: 2, suites: 1, vagas: 2, foto: 'imovel-apartamento.svg', data: 2 }
];
// Site publicado (IMOVEIS_REAIS) nunca mostra exemplos, mesmo sem nenhum imóvel ativo.
const IMOVEIS = (window.IMOVEIS_REAIS ? window.IMOVEIS_CRM : IMOVEIS_EXEMPLO).flatMap((i) => i.negocio !== 'ambos' ? [i] : [
  // Venda e locação: aparece nas duas listas, com o valor de cada uma
  { ...i, negocio: 'venda', outroValor: ['Aluguel mensal', i.precoLocacao] },
  { ...i, negocio: 'locacao', preco: i.precoLocacao, outroValor: ['Valor de venda', i.preco] }
]);
const urlFoto = (src) => /^https?:/.test(src) ? src : `/img/${src}`;
const linkImovel = (i) => (i.url || `/imovel.html?codigo=${encodeURIComponent(i.codigo)}`) + (i.outroValor && i.negocio === 'locacao' ? '#aluguel' : '');
const semComodos = (tipo) => /^Terreno/.test(tipo);

// Ilustrações usadas nos exemplos, para o slider ter mais de uma imagem
const ILUSTRACOES = ['imovel-casa-moderna.svg', 'imovel-apartamento.svg', 'imovel-casa-montanha.svg'];

function fotosDoImovel(i) {
  if (i.fotos && i.fotos.length) return i.fotos;
  const inicio = Math.max(0, ILUSTRACOES.indexOf(i.foto));
  return ILUSTRACOES.map((_, k) => ({
    src: ILUSTRACOES[(inicio + k) % ILUSTRACOES.length],
    alt: `Ilustração ${k + 1} de ${ILUSTRACOES.length} — ${i.titulo}`
  }));
}

const escHtml = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// HTML do slider de fotos de um card
function htmlFotos(i) {
  const fotos = fotosDoImovel(i);
  const imgs = fotos.map((f, k) =>
    `<img src="${escHtml(urlFoto(f.src))}" alt="${escHtml(f.alt)}" loading="${k === 0 ? 'eager' : 'lazy'}" draggable="false">`
  ).join('');
  if (fotos.length < 2) return `<div class="fotos"><div class="fotos__trilho">${imgs}</div></div>`;
  const pontos = fotos.map((_, k) => `<span${k === 0 ? ' class="ativo"' : ''}></span>`).join('');
  const seta = (d, rotulo, path) =>
    `<button type="button" class="fotos__seta fotos__seta--${d > 0 ? 'prox' : 'ant'}" data-passo="${d}" aria-label="${rotulo}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="${path}"/></svg></button>`;
  return `<div class="fotos">
      <div class="fotos__trilho" tabindex="0" aria-label="Fotos: ${escHtml(i.titulo)}">${imgs}</div>
      ${seta(-1, 'Foto anterior', 'M15 6l-6 6 6 6')}${seta(1, 'Próxima foto', 'M9 6l6 6-6 6')}
      <div class="fotos__pontos" aria-hidden="true">${pontos}</div>
      <span class="fotos__contador" aria-hidden="true">1/${fotos.length}</span>
    </div>`;
}

// Setas e marcadores dos sliders de fotos (vale para todos os cards da página)
document.addEventListener('click', (e) => {
  const seta = e.target.closest('.fotos__seta');
  if (!seta) return;
  e.preventDefault();
  e.stopPropagation();
  const trilho = seta.parentElement.querySelector('.fotos__trilho');
  const total = trilho.children.length;
  const atual = Math.round(trilho.scrollLeft / trilho.clientWidth);
  const destino = (atual + Number(seta.dataset.passo) + total) % total;
  trilho.scrollTo({ left: destino * trilho.clientWidth, behavior: 'smooth' });
});

document.addEventListener('scroll', (e) => {
  const trilho = e.target;
  if (!(trilho instanceof Element) || !trilho.classList.contains('fotos__trilho')) return;
  const atual = Math.round(trilho.scrollLeft / trilho.clientWidth);
  const caixa = trilho.parentElement;
  caixa.querySelectorAll('.fotos__pontos span').forEach((p, k) => p.classList.toggle('ativo', k === atual));
  const cont = caixa.querySelector('.fotos__contador');
  if (cont) cont.textContent = `${atual + 1}/${trilho.children.length}`;
}, true);

document.addEventListener('keydown', (e) => {
  const trilho = e.target;
  if (!(trilho instanceof Element) || !trilho.classList.contains('fotos__trilho')) return;
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
  e.preventDefault();
  trilho.parentElement.querySelector(e.key === 'ArrowRight' ? '.fotos__seta--prox' : '.fotos__seta--ant')?.click();
});
