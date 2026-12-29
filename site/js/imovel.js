// Vertente Imóveis — página do imóvel (/imovel/tipo-bairro-CODIGO/ no site publicado; imovel.html?codigo= em teste)
// Monta a página a partir da lista em js/dados.js.
{
  const WHATSAPP = '55DDNUMERO'; // mesmo número de js/formularios.js

  const $ = (id) => document.getElementById(id);
  const moeda = (v, casas = 0) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: casas, maximumFractionDigits: casas });
  const num = (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

  const codigo = window.IMOVEL_CODIGO || new URLSearchParams(location.search).get('codigo');
  const versoes = IMOVEIS.filter((x) => x.codigo === codigo);
  const i = (location.hash === '#aluguel' && versoes.find((x) => x.negocio === 'locacao')) || versoes[0];

  if (!i) {
    const barra = $('barra'); if (barra) barra.remove();
    $('imovel').innerHTML = `
      <section class="container vazio-pagina">
        <h1>Imóvel não encontrado</h1>
        <p>Este imóvel pode ter sido vendido ou retirado do site. Veja outras opções ou fale com a gente.</p>
        <div class="vazio-pagina__acoes"><a href="/comprar.html" class="btn btn--vinho">Ver imóveis à venda</a><a href="/contato.html" class="btn btn--contorno">Fale conosco</a></div>
      </section>`;
  } else {
    const locacao = i.negocio === 'locacao';
    const fotos = fotosDoImovel(i);
    const local = `${i.bairro} · ${i.cidade || 'Teresópolis'}, ${i.uf || 'RJ'}`;

    document.title = `${i.titulo} | Vertente Imóveis`;

    // Trilha
    const listagem = locacao ? ['/alugar.html', 'Alugar'] : ['/comprar.html', 'Comprar'];
    $('trilha').innerHTML = `<a href="/">Início</a> <span aria-hidden="true">/</span> <a href="${listagem[0]}">${listagem[1]}</a> <span aria-hidden="true">/</span> ${escHtml(i.bairro)}`;

    // Galeria: uma foto grande e até quatro menores
    const capa = fotos.slice(0, 5);
    $('galeria').classList.toggle('imovel-galeria--pouca', fotos.length < 5);
    $('galeria').innerHTML = capa.map((f, k) => `
      <button type="button" class="imovel-galeria__item${k === 0 ? ' imovel-galeria__item--principal' : ''}" data-foto="${k}" aria-label="Abrir foto ${k + 1} de ${fotos.length}">
        <img src="${escHtml(urlFoto(k === 0 ? (f.grande || f.src) : f.src))}" alt="${escHtml(f.alt)}" ${k === 0 ? 'fetchpriority="high"' : 'loading="lazy"'}>
      </button>`).join('') +
      `<button type="button" class="imovel-galeria__todas" data-foto="0">
         <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
         Ver as ${fotos.length} fotos
       </button>`;

    // Cabeçalho
    const selos = [];
    if (i.selo) selos.push(i.selo);
    selos.push(locacao ? 'Locação' : 'Venda');
    $('selos').innerHTML = selos.map((s) => `<span class="imovel-selo">${escHtml(s)}</span>`).join('') + `<span class="imovel-codigo">Cód. ${escHtml(i.codigo)}</span>`;
    $('titulo').textContent = i.titulo;
    $('local').textContent = `${i.tipo} · ${local}`;

    // Números principais
    const icone = {
      area: '<path d="M3 21V3h18v18z"/><path d="M3 9h6V3"/>',
      total: '<path d="M4 4h16v16H4z"/><path d="M4 12h16M12 4v16" stroke-dasharray="2 3"/>',
      quarto: '<path d="M3 18v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6M3 14h18M6 10V7h5v3"/><path d="M3 18v2M21 18v2"/>',
      suite: '<path d="M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M6 12V5a2 2 0 0 1 3.5-1.3"/><path d="M7 19l-1 2M17 19l1 2"/>',
      banheiro: '<path d="M9 3h6v4H9zM12 7v3"/><path d="M5 10h14l-1.5 8a2 2 0 0 1-2 1.7h-7a2 2 0 0 1-2-1.7z"/>',
      vaga: '<path d="M5 16V11l2-5h10l2 5v5"/><path d="M3 16h18v3H3z"/><circle cx="7.5" cy="13" r=".8"/><circle cx="16.5" cy="13" r=".8"/>'
    };
    const numeros = [];
    if (i.area != null) numeros.push(['area', `${num(i.area)} m²`, i.areaTotal ? 'Área privativa' : 'Área']);
    if (i.areaTotal != null) numeros.push(['total', `${num(i.areaTotal)} m²`, 'Área total']);
    if (!semComodos(i.tipo)) {
      if (i.quartos != null) numeros.push(['quarto', i.quartos, i.quartos === 1 ? 'Quarto' : 'Quartos']);
      if (i.suites != null) numeros.push(['suite', i.suites, i.suites === 1 ? 'Suíte' : 'Suítes']);
      if (i.banheiros != null) numeros.push(['banheiro', i.banheiros, i.banheiros === 1 ? 'Banheiro' : 'Banheiros']);
      if (i.vagas != null) numeros.push(['vaga', i.vagas, i.vagas === 1 ? 'Vaga' : 'Vagas']);
    }
    $('numeros').innerHTML = numeros.map(([ic, v, r]) => `
      <li><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icone[ic]}</svg>
      <strong>${escHtml(v)}</strong><span>${r}</span></li>`).join('');

    // Descrição
    if (i.descricao && i.descricao.length) {
      $('descricao').innerHTML = i.descricao.map((p) => `<p>${escHtml(p)}</p>`).join('');
    } else {
      const partes = [];
      if (i.area != null) partes.push(`${num(i.area)} m²`);
      if (i.quartos) partes.push(plural(i.quartos, 'quarto', 'quartos'));
      if (i.suites) partes.push(plural(i.suites, 'suíte', 'suítes'));
      if (i.vagas) partes.push(plural(i.vagas, 'vaga', 'vagas'));
      $('descricao').innerHTML = `<p>${escHtml(i.tipo)} no ${escHtml(i.bairro)}, em ${escHtml(i.cidade || 'Teresópolis')}${partes.length ? ', com ' + partes.join(', ') : ''}.</p>
        ${i.real ? '' : `<p class="imovel-exemplo">Imóvel de exemplo para visualizar o layout. A descrição completa virá do cadastro no CRM.</p>`}`;
    }

    // Características
    const grupos = i.caracteristicas ? Object.entries(i.caracteristicas) : [];
    if (grupos.length) {
      $('caracteristicas').innerHTML = grupos.map(([g, itens]) => `
        <h3>${escHtml(g)}</h3>
        <ul class="imovel-lista">${itens.map((t) => `<li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>${escHtml(t)}</li>`).join('')}</ul>`).join('');
    } else {
      $('bloco-caracteristicas').hidden = true;
    }

    // Ficha
    if (i.ficha && i.ficha.length) {
      $('ficha').innerHTML = i.ficha.map(([r, v]) => `<div><dt>${escHtml(r)}</dt><dd>${escHtml(v)}</dd></div>`).join('');
    } else {
      $('bloco-ficha').hidden = true;
    }

    // Valores
    $('valor-rotulo').textContent = locacao ? 'Aluguel mensal' : 'Valor de venda';
    $('preco').textContent = i.preco != null ? moeda(i.preco) : 'Sob consulta';
    const extras = [];
    if (i.outroValor?.[1] != null) extras.push([i.outroValor[0], moeda(i.outroValor[1])]);
    const emCondominio = /condom[ií]nio|apartamento|cobertura/i.test(i.tipo) || i.emCondominio;
    if (i.condominio != null) extras.push(['Condomínio', moeda(i.condominio, 2)]);
    else if (emCondominio) extras.push(['Condomínio', 'A confirmar']);
    if (i.iptu != null) extras.push([i.iptuPeriodo ? `IPTU ${i.iptuPeriodo}` : 'IPTU', moeda(i.iptu, 2)]);
    $('extras').innerHTML = extras.map(([r, v]) => `<div><dt>${r}</dt><dd>${v}</dd></div>`).join('');
    $('extras').hidden = !extras.length;

    $('barra-rotulo').textContent = $('valor-rotulo').textContent;
    $('barra-preco').textContent = $('preco').textContent;

    // Favoritar (mesma lista das páginas Comprar e Alugar)
    let favoritos = [];
    try { favoritos = JSON.parse(localStorage.getItem('vertente-favoritos') || '[]'); } catch (e) { favoritos = []; }
    const fav = $('btn-fav');
    const pintarFav = () => {
      const on = favoritos.includes(i.codigo);
      fav.setAttribute('aria-pressed', String(on));
      fav.querySelector('span').textContent = on ? 'Salvo' : 'Salvar';
    };
    pintarFav();
    fav.addEventListener('click', () => {
      favoritos = favoritos.includes(i.codigo) ? favoritos.filter((c) => c !== i.codigo) : [...favoritos, i.codigo];
      try { localStorage.setItem('vertente-favoritos', JSON.stringify(favoritos)); } catch (e) { /* sem armazenamento */ }
      pintarFav();
    });

    // Compartilhar: menu do aparelho, ou copiar o link
    $('btn-compartilhar').addEventListener('click', async () => {
      const aviso = $('aviso-compartilhar');
      try {
        if (navigator.share) { await navigator.share({ title: i.titulo, url: location.href }); return; }
        await navigator.clipboard.writeText(location.href);
        aviso.textContent = 'Link copiado.';
      } catch (e) {
        aviso.textContent = 'Copie o endereço da página na barra do navegador.';
      }
    });


    // ---------- Abas: fotos, mapa, vídeo ----------
    const lugar = `${i.bairro}, ${i.cidade || 'Teresópolis'} - ${i.uf || 'RJ'}`;
    const loc = i.localizacao; // { lat, lng } — só quando o proprietário autoriza mostrar o endereço
    const iframe = (src, titulo) => `<iframe src="${src}" title="${escHtml(titulo)}" loading="lazy" allowfullscreen referrerpolicy="no-referrer-when-downgrade"></iframe>`;
    const avisoMidia = (icone, titulo, texto, botao) => `
      <div class="imovel-midia__aviso">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icone}</svg>
        <h3>${titulo}</h3><p>${texto}</p>${botao || ''}
      </div>`;
    const conteudoAba = {
      mapa: () => {
        const m = loc ? { q: `${loc.lat},${loc.lng}`, zoom: 16, precisao: 'exata' } : i.mapa || { q: `Bairro ${lugar}, Brasil`, zoom: 14, precisao: 'bairro' };
        const legenda = { bairro: 'Localização aproximada do bairro. O endereço exato é enviado na confirmação da visita.', rua: 'O mapa mostra a rua. O número é enviado na confirmação da visita.' }[m.precisao];
        return iframe(`https://maps.google.com/maps?q=${encodeURIComponent(m.q)}&z=${m.zoom}&hl=pt-BR&output=embed`, `Mapa: ${lugar}`) +
          (legenda ? `<p class="imovel-midia__legenda">${legenda}</p>` : '');
      },
      video: () => i.video
        ? iframe(`https://www.youtube-nocookie.com/embed/${encodeURIComponent(i.video)}?rel=0`, `Vídeo: ${i.titulo}`)
        : avisoMidia('<rect x="2" y="5" width="15" height="14" rx="2"/><path d="M17 10l5-3v10l-5-3"/>', 'Vídeo em produção',
            'Enquanto o vídeo não fica pronto, um consultor pode mostrar o imóvel para você ao vivo, por chamada de vídeo.',
            '<button type="button" class="btn btn--vinho btn--icone" data-abrir="visita" data-modo="video"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="15" height="14" rx="2"/><path d="M17 10l5-3v10l-5-3"/></svg>Agendar visita por vídeo</button>')
    };
    const abas = [...document.querySelectorAll('.imovel-aba')];
    const ativarAba = (aba, foco) => {
      abas.forEach((a) => {
        const on = a === aba;
        a.setAttribute('aria-selected', String(on));
        a.tabIndex = on ? 0 : -1;
        const painel = $(a.getAttribute('aria-controls'));
        painel.hidden = !on;
        const tipo = a.id.replace('aba-', '');
        if (on && conteudoAba[tipo] && !painel.dataset.carregado) { painel.innerHTML = conteudoAba[tipo](); painel.dataset.carregado = '1'; }
      });
      if (foco) aba.focus();
    };
    abas.forEach((a, k) => {
      a.addEventListener('click', () => ativarAba(a));
      a.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') ativarAba(abas[(k + 1) % abas.length], true);
        if (e.key === 'ArrowLeft') ativarAba(abas[(k - 1 + abas.length) % abas.length], true);
      });
    });

    // ---------- Janelas: agendar visita e WhatsApp ----------
    const capaFoto = fotos[0];
    document.querySelectorAll('[data-resumo-foto]').forEach((img) => { if (capaFoto) img.src = urlFoto(capaFoto.src); else img.remove(); });
    document.querySelectorAll('[data-resumo-titulo]').forEach((el) => { el.textContent = i.titulo; });
    document.querySelectorAll('[data-resumo-codigo]').forEach((el) => { el.textContent = `Cód. ${i.codigo} · ${i.bairro}`; });

    const modais = { visita: $('modal-visita'), whatsapp: $('modal-whatsapp') };
    const hoje = new Date(); hoje.setMinutes(hoje.getMinutes() - hoje.getTimezoneOffset());
    const campoData = $('form-visita').elements.data;
    campoData.min = hoje.toISOString().slice(0, 10);

    const abrirModal = (tipo, modo) => {
      const m = modais[tipo];
      if (tipo === 'visita') {
        $('form-visita').hidden = false; $('sucesso-visita').hidden = true;
        $('form-visita').elements.modo.value = modo === 'video' ? 'video' : 'presencial';
      }
      if (tipo === 'whatsapp') {
        const t = $('form-whatsapp').elements.mensagem;
        if (!t.value) t.value = `Olá! Tenho interesse no imóvel cód. ${i.codigo} (${i.titulo}), no ${i.bairro}.`;
      }
      m.showModal();
      document.body.style.overflow = 'hidden';
    };
    Object.values(modais).forEach((m) => {
      m.addEventListener('close', () => { document.body.style.overflow = ''; });
      m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-fechar]')) m.close(); });
    });
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-abrir]');
      if (b) { e.preventDefault(); abrirModal(b.dataset.abrir, b.dataset.modo); return; }
      if (e.target.closest('a.whatsapp')) { e.preventDefault(); abrirModal('whatsapp'); }
    });

    // Máscara de telefone
    const tel = $('form-visita').elements.telefone;
    tel.addEventListener('input', () => {
      const d = tel.value.replace(/\D/g, '').slice(0, 11);
      tel.value = d.length > 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
        : d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
        : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
    });

    const validar = (form) => {
      let primeiro = null;
      form.querySelectorAll('input, select, textarea').forEach((c) => {
        const box = c.closest('.campo');
        if (!box) return;
        const ok = c.checkValidity();
        box.classList.toggle('campo--erro', !ok);
        if (!ok && !primeiro) primeiro = c;
      });
      if (primeiro) primeiro.focus();
      return !primeiro;
    };

    $('form-visita').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      if (!validar(f)) return;
      const dados = Object.fromEntries(new FormData(f));
      const botao = f.querySelector('[type="submit"]');
      botao.disabled = true;
      const gravado = await enviarContato({ origem: 'visita', imovel: i.codigo, nome: dados.nome, telefone: dados.telefone, email: dados.email, site: dados.site, consentimento: true,
        dados: { modo: dados.modo, data: dados.data, periodo: dados.periodo } });
      botao.disabled = false;
      const data = new Date(`${dados.data}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
      $('sucesso-visita-texto').textContent = `${dados.nome.split(' ')[0]}, recebemos seu pedido de visita ${dados.modo === 'video' ? 'por vídeo' : 'presencial'} para ${data}, período: ${dados.periodo.toLowerCase()}. Um consultor da Vertente vai confirmar o horário pelo telefone ${dados.telefone}.`;
      $('sucesso-visita-titulo').textContent = gravado ? 'Pedido de visita recebido' : 'Falta um passo';
      const zap = $('sucesso-visita-whatsapp');
      zap.hidden = gravado;
      if (!gravado) {
        $('sucesso-visita-texto').textContent = 'Não conseguimos registrar o pedido pelo site. Toque no botão abaixo para enviá-lo pelo WhatsApp: a mensagem já está pronta.';
        zap.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Olá! Quero agendar uma visita ${dados.modo === 'video' ? 'por vídeo' : 'presencial'} ao imóvel cód. ${i.codigo}.\nData: ${data}\nPeríodo: ${dados.periodo}\nNome: ${dados.nome}\nTelefone: ${dados.telefone}`)}`;
      }
      f.hidden = true; $('sucesso-visita').hidden = false; $('sucesso-visita').focus();
      if (gravado) f.reset();
    });

    $('form-whatsapp').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target;
      if (!validar(f)) return;
      const { nome, mensagem } = Object.fromEntries(new FormData(f));
      const texto = `${mensagem}\n\n— ${nome}`;
      window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
      modais.whatsapp.close();
    });

    // Imóveis parecidos: mesmo negócio, valor mais próximo
    const parecidos = IMOVEIS
      .filter((x) => x.codigo !== i.codigo && x.negocio === i.negocio)
      .sort((a, b) => Math.abs((a.preco ?? 0) - (i.preco ?? 0)) - Math.abs((b.preco ?? 0) - (i.preco ?? 0)))
      .slice(0, 6);
    $('similares').innerHTML = parecidos.map((x) => {
      const d = [];
      if (x.area != null) d.push(`${num(x.area)} m²`);
      if (!semComodos(x.tipo)) {
        if (x.quartos != null) d.push(plural(x.quartos, 'quarto', 'quartos'));
        if (x.vagas != null) d.push(plural(x.vagas, 'vaga', 'vagas'));
      }
      return `<article class="card card--vitrine">
        <div class="card__foto">${htmlFotos(x)}${x.selo ? `<span class="card__selo">${escHtml(x.selo)}</span>` : ''}</div>
        <a href="${linkImovel(x)}" class="card__info">
          <p class="card__local">${escHtml(x.bairro)} · ${escHtml(x.cidade || 'Teresópolis')}</p>
          <h3 class="card__titulo">${escHtml(x.titulo)}</h3>
          <p class="card__detalhes">${d.join(' · ')}</p>
          <p class="card__preco">${x.preco != null ? moeda(x.preco) + (x.negocio === 'locacao' ? '<span>/mês</span>' : '') : 'Valor sob consulta'}</p>
        </a></article>`;
    }).join('');

    // Galeria em tela cheia
    const lb = $('lightbox');
    let atual = 0;
    let voltarPara = null;
    const mostrar = (n) => {
      atual = (n + fotos.length) % fotos.length;
      const f = fotos[atual];
      $('lb-img').src = urlFoto(f.grande || f.src);
      $('lb-img').alt = f.alt;
      $('lb-legenda').textContent = `${atual + 1} de ${fotos.length} · ${f.alt}`;
    };
    const abrir = (n, origem) => {
      voltarPara = origem;
      mostrar(n);
      lb.hidden = false;
      document.body.style.overflow = 'hidden';
      $('lb-fechar').focus();
    };
    const fechar = () => {
      lb.hidden = true;
      document.body.style.overflow = '';
      if (voltarPara) voltarPara.focus();
    };
    $('galeria').addEventListener('click', (e) => {
      const b = e.target.closest('[data-foto]');
      if (b) abrir(Number(b.dataset.foto), b);
    });
    $('lb-fechar').addEventListener('click', fechar);
    $('lb-ant').addEventListener('click', () => mostrar(atual - 1));
    $('lb-prox').addEventListener('click', () => mostrar(atual + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) fechar(); });
    document.addEventListener('keydown', (e) => {
      if (lb.hidden) return;
      if (e.key === 'Escape') fechar();
      if (e.key === 'ArrowRight') mostrar(atual + 1);
      if (e.key === 'ArrowLeft') mostrar(atual - 1);
      if (e.key === 'Tab') {
        const focaveis = [...lb.querySelectorAll('button')];
        const idx = focaveis.indexOf(document.activeElement);
        if (e.shiftKey && idx <= 0) { e.preventDefault(); focaveis[focaveis.length - 1].focus(); }
        else if (!e.shiftKey && idx === focaveis.length - 1) { e.preventDefault(); focaveis[0].focus(); }
      }
    });
    let toqueX = null;
    lb.addEventListener('touchstart', (e) => { toqueX = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', (e) => {
      if (toqueX == null) return;
      const dx = e.changedTouches[0].clientX - toqueX;
      if (Math.abs(dx) > 40) mostrar(atual + (dx < 0 ? 1 : -1));
      toqueX = null;
    });
  }
}
