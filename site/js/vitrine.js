// Vertente Imóveis — Seleção Vertente (home)
// Cada aba mostra uma fileira de imóveis que passa para os lados.
{
  const moeda = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const recentes = (a, b) => (b.real ? 1 : 0) - (a.real ? 1 : 0) || b.data - a.data;

  const abas = {
    'painel-venda': IMOVEIS.filter((i) => i.negocio === 'venda').sort(recentes).slice(0, 8),
    'painel-locacao': IMOVEIS.filter((i) => i.negocio === 'locacao').sort(recentes).slice(0, 8),
    'painel-destaques': IMOVEIS.filter((i, k) => (window.IMOVEIS_REAIS ? i.destaque : i.real || i.selo) && IMOVEIS.findIndex((x) => x.codigo === i.codigo) === k).sort(recentes).slice(0, 8)
  };

  function card(i) {
    const mes = i.negocio === 'locacao' ? '<span>/mês</span>' : '';
    const dados = [];
    if (i.area != null) dados.push(`${i.area.toLocaleString('pt-BR')} m²`);
    if (!semComodos(i.tipo)) {
      if (i.quartos != null) dados.push(plural(i.quartos, 'quarto', 'quartos'));
      if (i.suites != null) dados.push(plural(i.suites, 'suíte', 'suítes'));
      if (i.vagas != null) dados.push(plural(i.vagas, 'vaga', 'vagas'));
    }
    return `
      <article class="card card--vitrine">
        <div class="card__foto">
          ${htmlFotos(i)}
          ${i.selo ? `<span class="card__selo">${escHtml(i.selo)}</span>` : ''}
        </div>
        <a href="${linkImovel(i)}" class="card__info">
          <p class="card__local">${escHtml(i.bairro)} · ${escHtml(i.cidade || 'Teresópolis')}</p>
          <h3 class="card__titulo">${escHtml(i.titulo)}</h3>
          <p class="card__detalhes">${dados.length ? dados.join(' · ') : 'Detalhes sob consulta'}</p>
          <p class="card__preco">${i.preco != null ? moeda(i.preco) + mes : 'Valor sob consulta'}</p>
        </a>
      </article>`;
  }

  Object.entries(abas).forEach(([id, lista]) => {
    const painel = document.getElementById(id);
    if (painel) painel.innerHTML = lista.map(card).join('') || '<div class="vazio"><h2>Novos imóveis em breve</h2><p>Estamos preparando esta seleção. Fale com a gente e conte o que procura.</p><a href="/contato.html" class="btn btn--contorno">Fale conosco</a></div>';
  });

  // Setas da fileira: rolam o painel visível
  document.querySelectorAll('.vitrine__seta').forEach((b) => {
    b.addEventListener('click', () => {
      const painel = document.querySelector('.vitrine__trilho:not([hidden])');
      const passo = (painel.querySelector('.card')?.offsetWidth || 0) + 28;
      const fim = painel.scrollLeft + painel.clientWidth >= painel.scrollWidth - 4;
      const inicio = painel.scrollLeft <= 4;
      const dir = Number(b.dataset.rolar);
      if (dir > 0 && fim) painel.scrollTo({ left: 0, behavior: 'smooth' });
      else if (dir < 0 && inicio) painel.scrollTo({ left: painel.scrollWidth, behavior: 'smooth' });
      else painel.scrollBy({ left: dir * passo, behavior: 'smooth' });
    });
  });
}
