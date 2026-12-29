// Vertente Imóveis — listagem de imóveis (Comprar e Alugar)
//
// A lista IMOVEIS vem de js/dados.js.

{


const POR_PAGINA = 9;
const negocio = document.body.dataset.negocio; // 'venda' ou 'locacao'
const base = IMOVEIS.filter((i) => i.negocio === negocio);

const $ = (id) => document.getElementById(id);
const grade = $('lista');
const contagem = $('contagem');
const paginacao = $('paginacao');
const form = $('filtros');

let pagina = 1;

// Favoritos guardados só neste navegador
let favoritos = [];
try { favoritos = JSON.parse(localStorage.getItem('vertente-favoritos') || '[]'); } catch (e) { favoritos = []; }
function salvarFavoritos() {
  try { localStorage.setItem('vertente-favoritos', JSON.stringify(favoritos)); } catch (e) { /* sem armazenamento */ }
}

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const moeda = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

// Preenche a lista de bairros com os que existem nesta página
const bairros = [...new Set(base.map((i) => i.bairro).filter((b) => !b.startsWith('[')))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
$('f-bairro').insertAdjacentHTML('beforeend', bairros.map((b) => `<option>${esc(b)}</option>`).join(''));

// Lê filtros vindos da busca da home (?tipo=...&bairro=...)
const params = new URLSearchParams(location.search);
['tipo', 'bairro', 'quartos', 'min', 'max'].forEach((k) => {
  const campo = form.elements[k];
  const v = params.get(k);
  if (!campo || !v) return;
  // Aceita "comary" para "Comary"
  const opcao = [...campo.options || []].find((o) => o.value.localeCompare(v.trim(), 'pt-BR', { sensitivity: 'base' }) === 0);
  if (opcao) opcao.selected = true; else if (!campo.options) campo.value = v;
});

function filtrar() {
  const f = form.elements;
  const tipo = f.tipo.value;
  const bairro = f.bairro.value;
  const quartos = Number(f.quartos.value || 0);
  const min = Number(f.min.value || 0);
  const max = Number(f.max.value || 0);
  const codigo = f.codigo.value.trim().toUpperCase();

  let lista = base.filter((i) =>
    (!tipo || i.tipo === tipo) &&
    (!bairro || i.bairro === bairro) &&
    (!quartos || (i.quartos ?? 0) >= quartos) &&
    (!min || (i.preco != null && i.preco >= min)) &&
    (!max || (i.preco != null && i.preco <= max)) &&
    (!codigo || i.codigo.includes(codigo))
  );

  const ordem = $('ordenar').value;
  const p = (x, alto) => x.preco ?? (alto ? Infinity : -Infinity);
  if (ordem === 'menor') lista.sort((a, b) => p(a, true) - p(b, true));
  else if (ordem === 'maior') lista.sort((a, b) => p(b, false) - p(a, false));
  else lista.sort((a, b) => b.data - a.data);
  return lista;
}

function card(i) {
  const fav = favoritos.includes(i.codigo);
  const sufixo = negocio === 'locacao' ? '<span>/mês</span>' : '';
  const itens = [];
  if (i.area != null) itens.push(`${i.area.toLocaleString('pt-BR')} m²`);
  if (!semComodos(i.tipo)) {
    if (i.quartos != null) itens.push(plural(i.quartos, 'quarto', 'quartos'));
    if (i.suites != null) itens.push(plural(i.suites, 'suíte', 'suítes'));
    if (i.vagas != null) itens.push(plural(i.vagas, 'vaga', 'vagas'));
  }
  const detalhes = itens.length ? itens.map((t) => `<li>${t}</li>`).join('') : '<li>Detalhes sob consulta</li>';
  return `
    <article class="card card--lista">
      <div class="card__foto">
        ${htmlFotos(i)}
        ${i.selo ? `<span class="card__selo">${esc(i.selo)}</span>` : ''}
        <button type="button" class="card__fav" data-fav="${esc(i.codigo)}" aria-pressed="${fav}" aria-label="${fav ? 'Remover dos favoritos' : 'Salvar nos favoritos'}">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>
        </button>
      </div>
      <a href="${linkImovel(i)}" class="card__info">
        <div class="card__linha"><p class="card__local">${esc(i.bairro)} · ${esc(i.cidade || 'Teresópolis')}</p><span class="card__codigo">Cód. ${esc(i.codigo)}</span></div>
        <h2 class="card__titulo">${esc(i.titulo)}</h2>
        <p class="card__tipo">${esc(i.tipo)}</p>
        <p class="card__preco">${i.preco != null ? moeda(i.preco) + sufixo : 'Valor sob consulta'}</p>
        <ul class="card__dados">${detalhes}</ul>
      </a>
    </article>`;
}

function render() {
  const lista = filtrar();
  const total = lista.length;
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  if (pagina > paginas) pagina = paginas;

  contagem.textContent = total === 1 ? '1 imóvel encontrado' : `${total} imóveis encontrados`;

  if (!total) {
    grade.innerHTML = `
      <div class="vazio">
        <h2>Nenhum imóvel com esses filtros</h2>
        <p>Tente ampliar a faixa de valor ou escolher outro bairro. Se preferir, fale com a gente: buscamos imóveis que ainda não estão anunciados.</p>
        <button type="button" class="btn btn--contorno" id="limpar-vazio">Limpar filtros</button>
      </div>`;
    $('limpar-vazio').addEventListener('click', limpar);
    paginacao.innerHTML = '';
    return;
  }

  const inicio = (pagina - 1) * POR_PAGINA;
  grade.innerHTML = lista.slice(inicio, inicio + POR_PAGINA).map(card).join('');

  if (paginas > 1) {
    let botoes = `<button type="button" class="pag" data-pag="${pagina - 1}" ${pagina === 1 ? 'disabled' : ''} aria-label="Página anterior">‹</button>`;
    for (let p = 1; p <= paginas; p++) {
      botoes += `<button type="button" class="pag" data-pag="${p}" ${p === pagina ? 'aria-current="page"' : ''}>${p}</button>`;
    }
    botoes += `<button type="button" class="pag" data-pag="${pagina + 1}" ${pagina === paginas ? 'disabled' : ''} aria-label="Próxima página">›</button>`;
    paginacao.innerHTML = botoes;
  } else {
    paginacao.innerHTML = '';
  }
}

function limpar() {
  form.reset();
  $('ordenar').value = 'recentes';
  pagina = 1;
  render();
}

form.addEventListener('input', () => { pagina = 1; render(); });
form.addEventListener('submit', (e) => { e.preventDefault(); pagina = 1; render(); });
$('ordenar').addEventListener('change', () => { pagina = 1; render(); });
$('limpar').addEventListener('click', limpar);

grade.addEventListener('click', (e) => {
  const botao = e.target.closest('[data-fav]');
  if (!botao) return;
  const cod = botao.dataset.fav;
  favoritos = favoritos.includes(cod) ? favoritos.filter((c) => c !== cod) : [...favoritos, cod];
  salvarFavoritos();
  render();
});

paginacao.addEventListener('click', (e) => {
  const botao = e.target.closest('[data-pag]');
  if (!botao || botao.disabled) return;
  pagina = Number(botao.dataset.pag);
  render();
  $('resultado').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

// Mais filtros no celular
const toggleFiltros = $('toggle-filtros');
toggleFiltros.addEventListener('click', () => {
  const aberto = form.classList.toggle('aberto');
  toggleFiltros.setAttribute('aria-expanded', String(aberto));
});

render();
}
