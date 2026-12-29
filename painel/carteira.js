// Abas de Atendimentos: distribuir para a equipe (administrador) e novo contato (todos).
import { redesenhar, conhecer, destacarNovos } from './animacoes.js';
export function criarCarteira({ admin, S, $, esc, ico, toast, quando, fone, zapDe, nomeEquipe, montarNav, opcoesImovel, agora, blobUrl, ORIGEM, ETAPAS, CANAIS }) {
  const aberto = (x) => !['concluido', 'descartado'].includes(x.situacao);
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const semDono = () => S.leads.filter((x) => aberto(x) && !x.responsavel);
  // No celular, onde não há submenu, as abas aparecem no alto da página.
  const abas = (atual) => `<nav class="abas-cel" aria-label="Partes de Atendimentos">${[['#/contatos', 'Quadro'], ...(admin() ? [['#/distribuir', `Distribuir${semDono().length ? ` (${semDono().length})` : ''}`]] : []), ['#/clientes', 'Novo contato']].map(([h, t]) => `<a href="${h}" ${h === atual ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
  const pessoas = (atual) => S.equipe.filter((e) => e.ativo || e.user_id === atual).sort((a, z) => (a.papel === 'admin') - (z.papel === 'admin') || a.nome.localeCompare(z.nome));

  function telaDistribuir() {
    const v = $('#vista');
    const linha = (x) => { const i = S.imoveis.get(x.imovel_codigo), g = i?.fotos?.[0];
      return `<div class="dist__item" data-id="${esc(x.id)}">${g ? `<img src="${blobUrl(g.pequena || g.marcada)}" alt="" loading="lazy">` : `<span class="d-fila__sem">${ico('contato')}</span>`}
        <div><button type="button" class="dist__nome" data-lead>${esc(x.nome)}</button><span class="item__sub">${esc([x.dados?.canal || ORIGEM[x.origem], quando(x.criado_em), ETAPAS[x.situacao], x.imovel_codigo && `${x.imovel_codigo}${i ? ' · ' + i.bairro : ''}`].filter(Boolean).join(' · '))}</span></div>
        <select class="campo-linha" aria-label="Quem atende ${esc(x.nome)}"><option value="">Escolha quem atende</option>${pessoas(x.responsavel).map((e) => `<option value="${esc(e.user_id)}" ${e.user_id === x.responsavel ? 'selected' : ''}>${esc(e.nome || 'Sem nome')}${e.papel === 'admin' ? ' (administrador)' : ''}${e.ativo ? '' : ' (sem acesso)'}</option>`).join('')}</select>
        <button type="button" class="btn btn--vinho btn--pequeno" data-passar disabled>Passar</button></div>`; };
    const pintar = () => { redesenhar(v, '.dist__item', 'id', desenhar); conhecer('lead', S.leads.map((x) => x.id)); destacarNovos(v, '.dist__item', 'id', 'lead'); };
    const desenhar = () => {
      S.ocupado = false;
      const livres = semDono(); const abertos = new Set([...v.querySelectorAll('details[open]')].map((d) => d.dataset.pessoa));
      v.innerHTML = `<div class="topo-mobile">Vertente</div>${abas('#/distribuir')}<header class="cabeca"><div><h1>Distribuir atendimentos</h1><p>Escolha quem atende e clique em Passar. O corretor passa a ver o cliente no quadro dele.</p></div></header>
        ${S.equipe.some((e) => e.papel === 'corretor' && e.ativo) ? '' : `<div class="aviso aviso--info dist__aviso">${ico('info')}<div><p>Ainda não há corretor com acesso. <a href="#/equipe">Criar perfil de corretor</a></p></div></div>`}
        <section class="cartao bloco"><h2>${livres.length ? plural(livres.length, 'atendimento sem responsável', 'atendimentos sem responsável') : 'Nenhum atendimento sem responsável'}</h2>${livres.map(linha).join('') || '<p class="ajuda">Quando chegar um contato novo, ele aparece aqui.</p>'}</section>
        <section class="cartao bloco dist__equipe"><h2>Com a equipe</h2><p class="ajuda">Atendimentos em andamento de cada pessoa. Abra para passar para outra.</p>${S.equipe.map((e) => [e, S.leads.filter((x) => aberto(x) && x.responsavel === e.user_id)]).filter(([e, l]) => e.ativo || l.length).map(([e, l]) => `<details data-pessoa="${esc(e.user_id)}" ${abertos.has(e.user_id) ? 'open' : ''}><summary><b>${esc(e.nome || 'Sem nome')}</b>${e.ativo ? '' : ' <span class="etiqueta st-inativo">Sem acesso</span>'}<span>${plural(l.length, 'em andamento', 'em andamento')}</span></summary>${l.map(linha).join('') || '<p class="ajuda">Nenhum no momento.</p>'}</details>`).join('')}</section>`;
    };
    pintar();
    // Com uma escolha em andamento, voltar para a aba não recarrega a tela por cima.
    v.oninput = (e) => { const it = e.target.closest('[data-id]'); if (!it) return; S.ocupado = true; const x = S.leads.find((y) => String(y.id) === it.dataset.id); $('[data-passar]', it).disabled = !e.target.value || e.target.value === x.responsavel; };
    v.onclick = async (e) => {
      const it = e.target.closest('[data-id]'), b = e.target.closest('button'); if (!it || !b) return; const x = S.leads.find((y) => String(y.id) === it.dataset.id);
      if ('lead' in b.dataset) { S.abrirLead = x.id; location.hash = '#/contatos'; return; }
      const para = $('select', it).value; b.disabled = true;
      try { await S.banco.atualizarLead(x.id, { responsavel: para }); x.responsavel = para; x.movido_em = agora(); montarNav(); if (location.hash === '#/distribuir') pintar(); toast(`${x.nome} agora está com ${nomeEquipe(para)}.`); } catch (err) { toast(err.message, 5000); b.disabled = false; }
    };
  }

  function telaClientes() {
    const v = $('#vista'); let busca = '';
    v.innerHTML = `<div class="topo-mobile">Vertente</div>${abas('#/clientes')}<header class="cabeca"><div><h1>Novo contato</h1><p>Cadastre quem chegou por fora do site, inclusive da sua carteira. O contato entra no quadro, na etapa Novo.</p></div></header>
      <div class="duas-colunas"><section class="cartao bloco"><h2>Adicionar contato</h2><form id="novo-contato" class="grade">
        <label class="campo c12"><span>Nome</span><input name="nome" required maxlength="120" autocomplete="off"></label>
        <label class="campo c12"><span>WhatsApp ou telefone, com DDD</span><input name="telefone" type="tel" required placeholder="(21) 99999-9999" autocomplete="off"></label>
        <label class="campo c12"><span>E-mail <em>(opcional)</em></span><input name="email" type="email" maxlength="160" autocomplete="off"></label>
        <label class="campo c12"><span>De onde veio</span><select name="canal">${CANAIS.map((c) => `<option>${esc(c)}</option>`).join('')}</select></label>
        <label class="campo c12"><span>Imóvel de interesse <em>(opcional)</em></span><select name="imovel_codigo">${opcoesImovel('')}</select></label>
        ${admin() ? `<label class="campo c12"><span>Quem atende</span><select name="responsavel"><option value="">Decidir depois</option>${pessoas().map((e) => `<option value="${esc(e.user_id)}">${esc(e.nome || 'Sem nome')}</option>`).join('')}</select></label>` : ''}
        <label class="campo c12"><span>Anotações <em>(opcional)</em></span><textarea name="anotacoes" maxlength="4000" rows="3"></textarea></label>
        <div class="c12"><button class="btn btn--vinho">Adicionar contato</button></div></form></section>
      <section class="cartao bloco"><h2>${admin() ? 'Contatos da equipe' : 'Meus contatos'}</h2><input type="search" class="campo-linha" id="c-busca" placeholder="Nome ou telefone" aria-label="Buscar contato"><div id="c-lista"></div></section></div>`;
    const pintar = () => { redesenhar($('#c-lista'), '.eq__item', 'id', desenhar); conhecer('lead', S.leads.map((x) => x.id)); destacarNovos($('#c-lista'), '.eq__item', 'id', 'lead'); };
    const desenhar = () => {
      const b = busca.trim().toLowerCase(), dig = b.replace(/\D/g, ''); const l = S.leads.filter((x) => !b || x.nome.toLowerCase().includes(b) || (dig.length > 2 && x.telefone.includes(dig)));
      $('#c-lista').innerHTML = (l.slice(0, 60).map((x) => `<div class="eq__item" data-id="${esc(x.id)}"><div><button type="button" class="dist__nome" data-lead>${esc(x.nome)}</button><span>${esc([x.dados?.canal || ORIGEM[x.origem], ETAPAS[x.situacao], admin() && (nomeEquipe(x.responsavel) || 'Sem responsável')].filter(Boolean).join(' · '))}</span></div><a href="https://wa.me/${esc(zapDe(x.telefone))}" target="_blank" rel="noopener">${esc(fone(x.telefone))}</a></div>`).join('') || '<p class="ajuda">Nenhum contato encontrado.</p>') + (l.length > 60 ? `<p class="ajuda">Mostrando 60 de ${l.length}. Use a busca.</p>` : '');
    };
    pintar();
    $('#c-busca').addEventListener('input', (e) => { busca = e.target.value; pintar(); });
    v.onclick = (e) => { const b = e.target.closest('[data-lead]'); if (b) { S.abrirLead = b.closest('[data-id]').dataset.id; location.hash = '#/contatos'; } };
    $('#novo-contato').addEventListener('input', () => { S.ocupado = true; });
    $('#novo-contato').addEventListener('submit', async (e) => {
      e.preventDefault(); const form = e.target, f = Object.fromEntries(new FormData(form)), b = $('button', form); const telefone = f.telefone.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
      if (!f.nome.trim() || telefone.length < 10 || telefone.length > 13) return toast('Confira o nome e o telefone com DDD.');
      const igual = S.leads.find((x) => x.telefone.replace(/^55(?=\d{10,11}$)/, '') === telefone); if (igual && !confirm(`Esse telefone já está com ${igual.nome}. Cadastrar outra vez?`)) return;
      b.disabled = true;
      try {
        S.leads.unshift(await S.banco.criarLead({ origem: 'manual', consentimento_em: null, nome: f.nome.trim(), telefone, email: f.email.trim(), imovel_codigo: f.imovel_codigo, dados: { canal: f.canal }, situacao: 'novo', anotacoes: f.anotacoes.trim(), ...(f.responsavel ? { responsavel: f.responsavel } : {}) }));
        montarNav(); toast('Contato adicionado. Já está no quadro.'); if (form.isConnected) { form.reset(); S.ocupado = false; pintar(); }
      } catch (err) { toast(err.message, 5000); } finally { b.disabled = false; }
    });
  }
  return { telaDistribuir, telaClientes, abas, semDono };
}
