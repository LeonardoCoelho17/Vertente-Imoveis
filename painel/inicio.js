// Dashboard: agenda, negócios, dinheiro, vitrine com artes para redes sociais e resultado.
// Só usa o que está cadastrado; quando falta dado, a tela diz o que falta.
import { revelar } from './animacoes.js';
export function criarInicio(ctx) {
  const { admin, semDono, S, $, $$, esc, ico, moeda, num, reais, toast, blobUrl, carregarLogo, emBranco, abrirImagem, paraBlob, urlNoSite, fone, ETAPAS, LIMITE_PARADO, NEGOCIO, SEM_COMODOS, diasParado, hojeLocal, diaBr } = ctx;
  const V = { foco: 'equipe', modo: 'mes', ref: hojeLocal().slice(0, 7), cap: 0, oculto: false };
  const DIA = 864e5;
  const mesDe = (iso) => new Date(iso).toLocaleDateString('sv-SE').slice(0, 7);
  const somaMes = (m, n) => { const [a, b] = m.split('-').map(Number); return new Date(a, b - 1 + n, 1).toLocaleDateString('sv-SE').slice(0, 7); };
  const nomeMes = (m, curto) => { const [a, b] = m.split('-').map(Number); const t = new Date(a, b - 1, 1).toLocaleDateString('pt-BR', curto ? { month: 'short' } : { month: 'long', year: 'numeric' }).replace('.', ''); return t[0].toUpperCase() + t.slice(1); };
  const noPeriodo = (iso, ref) => { const m = mesDe(iso); return V.modo === 'mes' ? m === ref : m.slice(0, 4) === ref.slice(0, 4); };
  const refAnterior = () => somaMes(V.ref, V.modo === 'mes' ? -1 : -12);
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const din = (t) => `<span class="din">${esc(t)}</span>`;
  const meus = () => V.foco === 'eu' ? S.leads.filter((x) => x.responsavel === S.eu) : S.leads;

  // Retorno vencido: a data marcada já passou ou, sem data, o atendimento está parado há tempo demais.
  function fila(leads) {
    const hoje = hojeLocal();
    return leads.filter((x) => x.situacao in LIMITE_PARADO).map((x) => {
      const d = diasParado(x);
      if (x.proximo_em) return x.proximo_em < hoje ? { x, tipo: 'atraso', texto: `Atrasado desde ${diaBr(x.proximo_em)}`, peso: (Date.parse(hoje) - Date.parse(x.proximo_em)) / DIA } : x.proximo_em === hoje ? { x, tipo: 'hoje', texto: 'Retorno marcado para hoje', peso: 0 } : null;
      return d >= LIMITE_PARADO[x.situacao] ? { x, tipo: 'atraso', texto: `${plural(d, 'dia', 'dias')} sem movimentação`, peso: d } : null;
    }).filter(Boolean).sort((a, z) => z.peso - a.peso);
  }
  // Valor do negócio: proposta aceita, senão a última não recusada, senão o preço do cadastro.
  function negocio(x) {
    const p = S.eventos.filter((e) => e.tipo === 'proposta' && String(e.lead_id) === String(x.id) && e.situacao !== 'recusada');
    const prop = p.find((e) => e.situacao === 'aceita') || p[0];
    const im = S.imoveis.get(prop?.imovel_codigo || x.imovel_codigo);
    const locacao = im ? im.negocio === 'locacao' || (im.negocio === 'ambos' && x.objetivo === 'alugar') : x.objetivo === 'alugar';
    const valor = locacao ? null : Number(prop?.valor) || im?.preco || null; const pct = Number(im?.captacao?.comissao) || null;
    return { x, im, locacao, valor, doCadastro: !prop && !!valor, comissao: !locacao && valor && pct ? Math.round(valor * pct) / 100 : null };
  }
  const fechadoEm = (x) => S.eventos.find((e) => e.tipo === 'etapa' && String(e.lead_id) === String(x.id) && e.texto.endsWith('>concluido'))?.criado_em || x.movido_em || x.criado_em;
  const soma = (l, k) => l.reduce((a, n) => a + (n[k] || 0), 0);

  function interesse() {
    const desde = Date.now() - 90 * DIA; const conta = new Map(); const mais = (c, k) => { if (!c) return; const v = conta.get(c) || { leads: 0, visitas: 0 }; v[k]++; conta.set(c, v); };
    S.leads.filter((x) => Date.parse(x.criado_em) >= desde).forEach((x) => new Set([x.imovel_codigo, ...(x.outros_imoveis || [])]).forEach((c) => mais(c, 'leads')));
    S.eventos.filter((e) => e.tipo === 'visita' && e.situacao !== 'cancelada' && Date.parse(e.criado_em) >= desde).forEach((e) => mais(e.imovel_codigo, 'visitas'));
    return [...S.imoveis.values()].filter((i) => i.status === 'ativo').map((i) => ({ i, ...(conta.get(i.codigo) || { leads: 0, visitas: 0 }) }))
      .sort((a, z) => (z.leads + z.visitas) - (a.leads + a.visitas) || !!z.i.destaque - !!a.i.destaque || String(z.i.atualizadoEm).localeCompare(String(a.i.atualizadoEm)));
  }
  const capaDe = (i) => { const f = i?.fotos?.[0]; return f ? blobUrl(f.marcada || f.pequena) : ''; };
  const precoTexto = (i) => i.negocio === 'locacao' ? (i.precoLocacao ? `${moeda(i.precoLocacao)}/mês` : '') : i.preco ? moeda(i.preco) : '';
  const resumo = (i) => [!SEM_COMODOS.includes(i.tipo) && i.quartos && plural(i.quartos, 'quarto', 'quartos'), !SEM_COMODOS.includes(i.tipo) && i.suites && plural(i.suites, 'suíte', 'suítes'), i.vagas && plural(i.vagas, 'vaga', 'vagas'), (i.area || i.areaTotal) && `${num(i.area || i.areaTotal)} m²`].filter(Boolean);

  function pintar() {
    const leads = meus(), f = fila(leads), atrasos = f.filter((y) => y.tipo === 'atraso'), hoje = f.length - atrasos.length;
    const vit = interesse(), ativos = vit.length;
    const fechados = leads.filter((x) => x.situacao === 'concluido').map((x) => ({ ...negocio(x), em: fechadoEm(x) }));
    const doPeriodo = fechados.filter((n) => noPeriodo(n.em, V.ref)), vendas = doPeriodo.filter((n) => !n.locacao), locacoes = doPeriodo.length - vendas.length;
    const semConta = vendas.filter((n) => n.comissao == null), peloCadastro = vendas.filter((n) => n.doCadastro).length;
    const mesa = leads.filter((x) => x.situacao === 'proposta').map(negocio).filter((n) => !n.locacao);
    const ano = hojeLocal().slice(0, 4), noAno = fechados.filter((n) => !n.locacao && mesDe(n.em).startsWith(ano));
    const periodo = V.modo === 'mes' ? nomeMes(V.ref) : V.ref.slice(0, 4); const atual = V.modo === 'mes' ? V.ref >= hojeLocal().slice(0, 7) : V.ref.slice(0, 4) >= ano;

    const fotos = vit.map((v) => capaDe(v.i)).filter(Boolean);
    const caps = [
      { nome: 'Agenda', titulo: atrasos.length ? 'Hora de retomar a conversa.' : hoje ? 'Tem retorno marcado para hoje.' : 'Agenda em dia.', n: atrasos.length, rotulo: atrasos.length === 1 ? 'retorno fora do prazo' : 'retornos fora do prazo',
        texto: atrasos.length ? (hoje ? `Além dos atrasados, há ${plural(hoje, 'retorno marcado', 'retornos marcados')} para hoje.` : 'Comece por quem está esperando há mais tempo.') : hoje ? `${plural(hoje, 'cliente espera', 'clientes esperam')} seu contato.` : 'Nenhum cliente esperando retorno.', botao: ['#d-agora', 'Ver a fila'] },
      { nome: 'Vitrine', titulo: ativos ? 'Sua carteira pronta para postar.' : 'A vitrine espera o primeiro imóvel.', n: ativos, rotulo: ativos === 1 ? 'imóvel ativo' : 'imóveis ativos',
        texto: ativos ? 'Escolha um imóvel e gere a arte com a foto do cadastro.' : 'Imóveis com status Ativo aparecem aqui.', botao: ['#d-vitrine', 'Ver a vitrine'] },
      { nome: 'Resultados', titulo: noAno.length ? `${plural(noAno.length, 'venda', 'vendas')} em ${ano}.` : `A primeira venda de ${ano} começa na agenda.`, n: noAno.length, rotulo: `${noAno.length === 1 ? 'venda fechada' : 'vendas fechadas'} em ${ano}`,
        texto: noAno.length ? `${moeda(soma(noAno, 'valor'))} em valor vendido.` : 'Vendas entram aqui quando o atendimento vai para Fechado.', valor: !!noAno.length, botao: ['#d-dinheiro', 'Ver valores'] }];
    const c = caps[V.cap]; const fundo = fotos.length ? fotos[V.cap % fotos.length] : '';

    const etapas = ['novo', 'atendimento', 'visita', 'proposta', 'concluido'].map((k) => {
      const l = leads.filter((x) => x.situacao === k); const v = soma(l.map(negocio), 'valor');
      return { k, n: l.length, v: k === 'novo' ? 0 : v };
    });
    const contar = (ref) => ({
      recebidos: leads.filter((x) => noPeriodo(x.criado_em, ref)).length,
      visitas: S.eventos.filter((e) => e.tipo === 'visita' && e.situacao !== 'cancelada' && leads.some((x) => String(x.id) === String(e.lead_id)) && noPeriodo(e.quando || e.criado_em, ref)).length,
      propostas: S.eventos.filter((e) => e.tipo === 'proposta' && leads.some((x) => String(x.id) === String(e.lead_id)) && noPeriodo(e.criado_em, ref)).length,
      fechados: fechados.filter((n) => noPeriodo(n.em, ref)).length
    });
    const agoraN = contar(V.ref), antesN = contar(refAnterior());
    const meses = Array.from({ length: 6 }, (_, k) => somaMes(V.ref, k - 5)).map((m) => ({ m, n: leads.filter((x) => mesDe(x.criado_em) === m).length })); const teto = Math.max(1, ...meses.map((m) => m.n));

    $('#dash').classList.toggle('dash--oculto', V.oculto);
    $('#dash').innerHTML = `
      <section class="d-hero" id="d-destaques"><div class="d-hero__texto"><span class="d-sobre">${V.cap + 1} de 3 · ${c.nome}</span><h2>${esc(c.titulo)}</h2><p>${c.valor ? din(c.texto) : esc(c.texto)}</p><button type="button" class="btn btn--vinho" data-ir="${c.botao[0]}">${c.botao[1]} ${ico('dir', 18)}</button></div>
        <div class="d-hero__foto ${fundo ? '' : 'd-hero__foto--lisa'}">${fundo ? `<img src="${fundo}" alt="">` : ''}<div><strong>${c.n}</strong><span>${esc(c.rotulo)}</span></div></div>
        <div class="d-caps">${caps.map((y, k) => `<button type="button" data-cap="${k}" aria-pressed="${k === V.cap}"><small>0${k + 1}</small> ${y.nome}</button>`).join('')}<span><button type="button" class="icone" data-cap="${(V.cap + 2) % 3}" aria-label="Anterior">${ico('esq')}</button><button type="button" class="icone" data-cap="${(V.cap + 1) % 3}" aria-label="Próximo">${ico('dir')}</button></span></div></section>

      <section class="d-sec" id="d-agora"><header><span class="d-sobre">Agora</span><h2>${f.length ? `${plural(f.length, 'cliente espera', 'clientes esperam')} o seu retorno` : 'Ninguém esperando retorno'}</h2></header>
        ${f.length ? `<div class="cartao d-fila">${f.slice(0, 6).map(({ x, tipo, texto }) => { const i = S.imoveis.get(x.imovel_codigo), g = i?.fotos?.[0]; return `<div class="d-fila__item">${g ? `<img src="${blobUrl(g.pequena || g.marcada)}" alt="" loading="lazy">` : `<span class="d-fila__sem">${ico('contato')}</span>`}<div><button type="button" data-lead="${esc(x.id)}">${esc(x.nome)}</button><span>${esc([ETAPAS[x.situacao], i ? `${i.codigo} · ${i.bairro}` : ''].filter(Boolean).join(' · '))}</span></div><span class="d-prazo d-prazo--${tipo}">${ico(tipo === 'hoje' ? 'info' : 'alerta', 15)} ${esc(texto)}</span><a class="btn btn--contorno btn--pequeno" href="https://wa.me/${esc(ctx.zapDe(x.telefone))}" target="_blank" rel="noopener" aria-label="WhatsApp de ${esc(x.nome)}">WhatsApp</a></div>`; }).join('')}</div>${f.length > 6 ? `<p class="d-nota">E mais ${f.length - 6} em <a href="#/contatos">Atendimentos</a>.</p>` : ''}` : '<p class="d-nota">Retornos marcados para hoje, atrasados ou parados aparecem aqui.</p>'}${admin() && semDono().length ? `<p class="d-nota">${plural(semDono().length, 'atendimento está', 'atendimentos estão')} sem responsável. <a href="#/distribuir">Distribuir</a></p>` : ''}</section>

      <section class="d-sec" id="d-negocios"><header><span class="d-sobre">Negócios</span><h2>${mesa.length ? plural(mesa.length, 'venda em proposta', 'vendas em proposta') : 'Seus atendimentos por etapa'}</h2></header>
        <div class="d-etapas">${etapas.map(({ k, n, v }) => `<a class="cartao d-etapa" href="#/contatos"><span>${ETAPAS[k]}</span>${ico({ novo: 'pessoa', atendimento: 'contato', visita: 'pino', proposta: 'papel', concluido: 'ok' }[k], 40)}<strong>${n}</strong><small>${v ? din(moeda(v)) : '&nbsp;'}</small></a>`).join('')}</div></section>

      <section class="d-sec" id="d-dinheiro"><header><div><span class="d-sobre">Dinheiro · ${esc(periodo)}</span><h2>${admin() ? 'Comissão das vendas fechadas' : 'Suas vendas fechadas'}</h2></div>${seletor(periodo, atual)}</header>
        <div class="d-dinheiro"><div class="cartao d-total"><span>${admin() ? 'Comissão' : 'Valor vendido'} em ${esc(periodo.toLowerCase())}</span><strong>${din(reais(soma(vendas, admin() ? 'comissao' : 'valor')))}</strong><p>${vendas.length ? `${plural(vendas.length, 'venda', 'vendas')} ${admin() ? `· ${din(reais(soma(vendas, 'valor')))} em valor vendido` : ''}` : 'Nenhuma venda fechada neste período.'}${locacoes ? ` · ${plural(locacoes, 'locação fechada', 'locações fechadas')}, fora desta conta` : ''}</p>
            ${admin() && semConta.length ? `<div class="aviso aviso--alerta">${ico('alerta')}<div><p>${plural(semConta.length, 'venda ficou', 'vendas ficaram')} fora da comissão por falta de valor ou porcentagem:</p><p>${semConta.map((n) => n.im ? `<a href="#/imovel/${encodeURIComponent(n.im.codigo)}">${esc(n.x.nome)} (${esc(n.im.codigo)})</a>` : `<button type="button" data-lead="${esc(n.x.id)}">${esc(n.x.nome)}, sem imóvel ligado</button>`).join(', ')}</p></div></div>` : ''}
            ${peloCadastro ? `<p class="d-nota">${plural(peloCadastro, 'venda usa', 'vendas usam')} o preço do cadastro, porque não há proposta registrada.</p>` : ''}</div>
          <div class="cartao d-total d-total--menor"><span>Na mesa agora</span><strong>${mesa.length ? din(reais(soma(mesa, admin() ? 'comissao' : 'valor'))) : 'Nada na mesa'}</strong><p>${!admin() ? (mesa.length ? `Valor de ${plural(mesa.length, 'proposta', 'propostas')} em andamento.` : 'A próxima proposta aparece aqui.') : mesa.length ? `Comissão possível de ${plural(mesa.length, 'proposta', 'propostas')}, somando ${din(reais(soma(mesa, 'valor')))}.${mesa.some((n) => n.comissao == null) ? ' Falta valor ou porcentagem em alguma.' : ''}` : 'A próxima proposta aparece aqui com a comissão dela.'}</p></div></div></section>

      <section class="d-sec" id="d-vitrine"><header><div><span class="d-sobre">Vitrine</span><h2>${!ativos ? 'Nenhum imóvel ativo' : vit[0].leads + vit[0].visitas ? 'Os imóveis mais procurados' : 'Imóveis prontos para postar'}</h2><p>Procura dos últimos 90 dias: atendimentos e visitas registrados aqui no painel.</p></div></header>
        ${ativos ? `<div class="d-vitrine">${vit.slice(0, 5).map((v, k) => `<article><button type="button" class="d-story" data-arte="${esc(v.i.codigo)}" aria-label="Criar arte de ${esc(v.i.titulo)}">${capaDe(v.i) ? `<img src="${capaDe(v.i)}" alt="" loading="lazy">` : ''}${v.leads + v.visitas ? `<b>${k + 1}º</b>` : ''}<div><i>${esc(NEGOCIO[v.i.negocio])}</i><strong>${esc(v.i.titulo)}</strong><span>${esc(v.i.bairro)}</span><em>${esc(precoTexto(v.i))}</em></div></button>
            <p>${plural(v.leads, 'atendimento', 'atendimentos')} · ${plural(v.visitas, 'visita', 'visitas')}</p><div class="d-story__acoes"><button type="button" class="btn btn--vinho btn--pequeno" data-arte="${esc(v.i.codigo)}">Criar arte</button><a class="btn btn--texto btn--pequeno" href="#/ver/${encodeURIComponent(v.i.codigo)}">Imóvel</a></div></article>`).join('')}</div>` : '<p class="d-nota">Quando um imóvel ficar Ativo, ele aparece aqui com a arte pronta.</p>'}</section>

      <section class="d-sec" id="d-resultado"><header><div><span class="d-sobre">Resultado · ${esc(periodo)}</span><h2>Do contato ao fechamento</h2></div>${seletor(periodo, atual)}</header>
        <div class="d-numeros">${[['recebidos', 'Atendimentos recebidos'], ['visitas', 'Visitas'], ['propostas', 'Propostas'], ['fechados', 'Fechados']].map(([k, t]) => `<div class="cartao"><span>${t}</span><strong>${agoraN[k]}</strong><small>${V.modo === 'mes' ? 'Mês anterior' : 'Ano anterior'}: ${antesN[k]}</small></div>`).join('')}</div>
        <div class="cartao d-barras"><h3>Atendimentos recebidos por mês</h3><div role="img" aria-label="${meses.map((m) => `${nomeMes(m.m)}: ${m.n}`).join('; ')}">${meses.map((m) => `<div title="${nomeMes(m.m)}: ${plural(m.n, 'atendimento', 'atendimentos')}"><b>${m.n}</b><i style="height:${Math.round(m.n / teto * 110)}px"></i><span>${nomeMes(m.m, true)}</span></div>`).join('')}</div></div></section>`;
    revelar($('#dash'), '.d-hero__foto strong, .d-etapa strong, .d-total > strong, .d-numeros strong', '.d-barras > div');
  }
  const seletor = (periodo, atual) => `<div class="d-periodo"><button type="button" class="icone" data-mes="-1" aria-label="Período anterior">${ico('esq')}</button><b>${esc(periodo)}</b><button type="button" class="icone" data-mes="1" aria-label="Próximo período" ${atual ? 'disabled' : ''}>${ico('dir')}</button><span class="alterna">${[['mes', 'Mês'], ['ano', 'Ano']].map(([k, t]) => `<button type="button" data-modo="${k}" aria-pressed="${V.modo === k}">${t}</button>`).join('')}</span></div>`;

  // ---------- Arte para redes sociais, feita no navegador com a foto do cadastro
  const FORMATOS = { story: ['Story (9:16)', 1080, 1920, 1180], post: ['Post (4:5)', 1080, 1350, 740] };
  function quebrar(x, texto, largura, max) {
    const linhas = []; let l = '';
    for (const p of texto.split(/\s+/)) { if (l && x.measureText(`${l} ${p}`).width > largura) { linhas.push(l); l = p; } else l = l ? `${l} ${p}` : p; }
    if (l) linhas.push(l);
    if (linhas.length > max) { linhas.length = max; let u = linhas[max - 1]; while (u && x.measureText(u + '…').width > largura) u = u.slice(0, -1); linhas[max - 1] = u.trimEnd() + '…'; }
    return linhas;
  }
  async function desenharArte(tela, i, foto, formato, comValor) {
    const [, W, H, F] = FORMATOS[formato], m = 72;
    await Promise.all(['600 60px Outfit', '500 34px Inter', '600 34px Inter'].map((f) => document.fonts.load(f))).catch(() => {});
    const img = await abrirImagem(await S.banco.fotos.baixar(foto.marcada));
    let logo = null; if (S.config.marca?.logo) try { logo = emBranco(await carregarLogo(S.config.marca.logo)); } catch (e) { /* sem logo, vai o nome */ }
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.textBaseline = 'alphabetic';
    x.fillStyle = '#2E020B'; x.fillRect(0, 0, W, H);
    const iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight, k = Math.max(W / iw, F / ih);
    x.save(); x.beginPath(); x.rect(0, 0, W, F); x.clip(); x.drawImage(img, (W - iw * k) / 2, (F - ih * k) / 2, iw * k, ih * k); x.restore();
    let g = x.createLinearGradient(0, 0, 0, 340); g.addColorStop(0, 'rgba(46,2,11,.75)'); g.addColorStop(1, 'rgba(46,2,11,0)'); x.fillStyle = g; x.fillRect(0, 0, W, 340);
    g = x.createLinearGradient(0, F - 260, 0, F); g.addColorStop(0, 'rgba(46,2,11,0)'); g.addColorStop(1, '#2E020B'); x.fillStyle = g; x.fillRect(0, F - 260, W, 261);
    // No story, o Instagram cobre o topo e o rodapé da tela: nada importante ali.
    const topo = formato === 'story' ? 150 : 64;
    if (logo) { const e = Math.min(300 / logo.width, 110 / logo.height); x.drawImage(logo, m, topo, logo.width * e, logo.height * e); }
    else { x.fillStyle = '#fff'; x.font = '600 46px Outfit'; x.fillText('VERTENTE', m, topo + 44); }
    let y = F - (formato === 'story' ? 40 : 60);
    const chip = NEGOCIO[i.negocio]; x.font = '600 30px Inter'; const cw = x.measureText(chip).width + 48;
    x.fillStyle = '#EAD5D9'; x.beginPath(); x.roundRect(m, y - 42, cw, 58, 29); x.fill(); x.fillStyle = '#490312'; x.fillText(chip, m + 24, y - 2);
    x.fillStyle = 'rgba(255,255,255,.8)'; x.textAlign = 'right'; x.fillText(`Cód. ${i.codigo}`, W - m, y - 2); x.textAlign = 'left';
    x.fillStyle = '#fff'; x.font = '600 60px Outfit'; y += 92; for (const l of quebrar(x, i.titulo || `${i.tipo} em ${i.bairro}`, W - 2 * m, formato === 'story' ? 3 : 2)) { x.fillText(l, m, y); y += 70; }
    x.fillStyle = 'rgba(255,255,255,.8)'; x.font = '500 34px Inter'; x.fillText(quebrar(x, `${i.bairro}, ${i.endereco?.cidade || 'Teresópolis'} - ${i.endereco?.uf || 'RJ'}`, W - 2 * m, 1)[0], m, y); y += 46;
    x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(m, y - 12, W - 2 * m, 2);
    const preco = precoTexto(i); if (comValor && preco) { x.fillStyle = '#fff'; x.font = '600 68px Outfit'; x.fillText(preco, m, y + 66); y += 92; }
    x.fillStyle = '#fff'; x.font = '500 34px Inter'; const r = resumo(i).join('  ·  '); if (r) x.fillText(r, m, y + 44);
    const tel = String(S.config.telefone || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
    const pe = [tel && fone(tel), S.config.creci && `CRECI ${String(S.config.creci).replace(/^CRECI\s*/i, '')}`].filter(Boolean).join('  ·  ');
    x.fillStyle = 'rgba(255,255,255,.85)'; x.font = '600 32px Inter'; if (pe) x.fillText(pe, m, H - (formato === 'story' ? 190 : 56));
    tela.width = W; tela.height = H; tela.getContext('2d').drawImage(c, 0, 0);
  }
  function abrirArte(codigo) {
    const i = S.imoveis.get(codigo); const fotos = (i.fotos || []).filter((f) => f.marcada); if (!fotos.length) return toast('Este imóvel ainda não tem foto com marca d’água.');
    const j = $('#janela-arte'); let k = 0, formato = 'story', valor = true, vez = 0, pronta = false;
    const legenda = [i.titulo, `${i.bairro}, ${i.endereco?.cidade || 'Teresópolis'}`, precoTexto(i), resumo(i).join(' · '), `Código ${i.codigo}`, i.publicar?.site ? urlNoSite(i) : ''].filter(Boolean).join('\n');
    j.innerHTML = `<div class="arte"><div class="arte__tela"><canvas aria-label="Prévia da arte"></canvas></div><div class="arte__lado"><header><h2>Criar arte</h2><button type="button" class="btn btn--texto btn--pequeno" data-fechar>Fechar</button></header>
      <div class="campo"><span>Formato</span><div class="alterna">${Object.entries(FORMATOS).map(([f, [t]]) => `<button type="button" data-formato="${f}" aria-pressed="${f === formato}">${t}</button>`).join('')}</div></div>
      <div class="campo"><span>Foto</span><div class="arte__fotos">${fotos.map((f, n) => `<button type="button" data-foto="${n}" aria-pressed="${n === 0}" aria-label="Foto ${n + 1}"><img src="${blobUrl(f.pequena || f.marcada)}" alt=""></button>`).join('')}</div></div>
      <label class="marcar"><input type="checkbox" id="arte-valor" checked> Mostrar o valor</label>
      <label class="campo"><span>Legenda</span><textarea id="arte-legenda" rows="6">${esc(legenda)}</textarea></label>
      <footer><button type="button" class="btn btn--vinho" data-baixar disabled>Baixar imagem</button><button type="button" class="btn btn--contorno" data-enviar disabled hidden>Compartilhar</button><button type="button" class="btn btn--contorno" data-copiar>Copiar legenda</button></footer></div></div>`;
    const tela = $('canvas', j), nome = () => `vertente-${codigo}-${formato}.jpg`;
    const botoes = (x) => { pronta = x; $('[data-baixar]', j).disabled = $('[data-enviar]', j).disabled = !x; };
    const arquivo = async () => new File([await paraBlob(tela, 0.92)], nome(), { type: 'image/jpeg' });
    const redesenhar = async () => {
      const v = ++vez; botoes(false); const t = document.createElement('canvas');
      try { await desenharArte(t, i, fotos[k], formato, valor); if (v !== vez) return; tela.width = t.width; tela.height = t.height; tela.getContext('2d').drawImage(t, 0, 0); botoes(true); }
      catch (e) { if (v === vez) toast('Não foi possível montar a arte: ' + e.message, 5000); }
    };
    try { $('[data-enviar]', j).hidden = !navigator.canShare?.({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] }); } catch (e) { /* sem compartilhar */ }
    j.onclose = () => { S.ocupado = !!$('#ficha-imovel')?.open; vez++; };
    j.onchange = (e) => { if (e.target.id === 'arte-valor') { valor = e.target.checked; redesenhar(); } };
    j.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if ('fechar' in b.dataset) return j.close();
      if (b.dataset.formato || b.dataset.foto) {
        if (b.dataset.formato) formato = b.dataset.formato; else k = Number(b.dataset.foto);
        [...b.parentElement.children].forEach((y) => y.setAttribute('aria-pressed', y === b)); return redesenhar();
      }
      try {
        if ('baixar' in b.dataset && pronta) { const u = URL.createObjectURL(await arquivo()); const a = document.createElement('a'); a.href = u; a.download = nome(); a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
        if ('enviar' in b.dataset && pronta) await navigator.share({ files: [await arquivo()], text: $('#arte-legenda').value });
        if ('copiar' in b.dataset) { await navigator.clipboard.writeText($('#arte-legenda').value); toast('Legenda copiada.'); }
      } catch (err) { if (err.name !== 'AbortError') toast('Não deu certo. Tente de novo.'); }
    };
    S.ocupado = true; j.showModal(); redesenhar();
  }

  async function telaInicio() {
    const v = $('#vista');
    v.innerHTML = `<div class="topo-mobile topo-mobile--conta">Vertente<a href="#/conta">Minha conta</a></div><header class="d-topo"><h1>Dashboard</h1><nav aria-label="Partes do dashboard">${[['destaques', 'Destaques'], ['agora', 'Agora'], ['negocios', 'Negócios'], ['dinheiro', 'Dinheiro'], ['vitrine', 'Vitrine'], ['resultado', 'Resultado']].map(([k, t]) => `<button type="button" data-ir="#d-${k}">${t}</button>`).join('')}</nav>
      <div class="d-topo__acoes">${admin() ? `<select class="pilula" id="d-foco" aria-label="De quem são os números"><option value="equipe">Toda a equipe</option><option value="eu" ${V.foco === 'eu' ? 'selected' : ''}>Só os meus</option></select>` : ''}<button type="button" class="icone" id="d-olho" aria-pressed="${V.oculto}" aria-label="Ocultar valores" title="Ocultar ou mostrar valores">${ico('olho')}</button></div></header>
      <div id="dash"></div><dialog class="janela janela--arte" id="janela-arte"></dialog>`;
    pintar();
    $('#d-foco')?.addEventListener('change', (e) => { V.foco = e.target.value; pintar(); });
    $('#d-olho').addEventListener('click', (e) => { V.oculto = !V.oculto; e.currentTarget.setAttribute('aria-pressed', V.oculto); $('#dash').classList.toggle('dash--oculto', V.oculto); });
    v.onclick = (e) => {
      const b = e.target.closest('button'); if (!b || b.closest('dialog')) return; const q = b.dataset;
      if (q.ir) $(q.ir)?.scrollIntoView({ behavior: 'smooth' });
      else if (q.cap) { V.cap = Number(q.cap); pintar(); }
      else if (q.mes || q.modo) { const id = b.closest('section').id; const y = b.getBoundingClientRect().top; if (q.modo) V.modo = q.modo; else V.ref = somaMes(V.ref, Number(q.mes) * (V.modo === 'mes' ? 1 : 12)); if (V.ref > hojeLocal().slice(0, 7)) V.ref = hojeLocal().slice(0, 7); pintar(); const n = $(`#${id} ${q.modo ? `[data-modo=${q.modo}]` : `[data-mes="${q.mes}"]`}`); scrollBy(0, n.getBoundingClientRect().top - y); n.focus({ preventScroll: true }); }
      else if (q.lead) { S.abrirLead = q.lead; location.hash = '#/contatos'; }
      else if (q.arte) abrirArte(q.arte);
    };
    const dash = $('#dash');
    try { S.eventos = await S.banco.eventosPainel(); if (dash.isConnected && !S.ocupado) pintar(); } catch (e) { toast('Propostas e visitas não carregaram: ' + e.message, 5000); }
  }
  return { telaInicio, abrirArte };
}
