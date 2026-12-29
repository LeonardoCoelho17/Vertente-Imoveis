// Telas ligadas a perfis: equipe (administrador) e troca de senha.
import { redesenhar, salvando, salvo, voltarBotao } from './animacoes.js';
export function criarEquipe({ S, $, esc, ico, toast, sair }) {
  const PAPEL = { admin: 'Administrador', corretor: 'Corretor' };
  function mostrarSenha(r, titulo) {
    const j = $('#janela-senha'); const texto = `Painel Vertente: ${location.origin}/painel/\nE-mail: ${r.email}\nSenha: ${r.senha}\nPara trocar a senha, use "Minha conta".`;
    j.innerHTML = `<div class="eq__janela"><h2>${titulo}</h2><p>Copie e entregue só para essa pessoa. A senha não aparece de novo.</p><pre>${esc(texto)}</pre><div class="ficha__linha"><button type="button" class="btn btn--vinho" data-copiar>Copiar</button><button type="button" class="btn btn--texto" data-fechar>Fechar</button></div></div>`;
    j.onclick = async (e) => {
      if (e.target.closest('[data-fechar]')) j.close();
      if (e.target.closest('[data-copiar]')) try { await navigator.clipboard.writeText(texto); toast('Copiado.'); } catch (err) { toast('Selecione o texto e copie.'); }
    };
    j.onclose = () => { S.ocupado = false; j.innerHTML = ''; }; S.ocupado = true; j.showModal();
  }
  async function telaEquipe() {
    const v = $('#vista'); let lista = [];
    v.innerHTML = `<div class="topo-mobile">Vertente</div><header class="cabeca"><div><h1>Equipe</h1><p>Quem entra no painel e o que cada um pode fazer.</p></div></header>
      <div class="duas-colunas"><section class="cartao bloco"><h2>Pessoas</h2><div id="eq-lista"><p class="ajuda">Carregando…</p></div></section>
      <div><section class="cartao bloco"><h2>Novo perfil</h2><form id="eq-novo" class="grade">
        <label class="campo c12"><span>Nome</span><input name="nome" maxlength="80" required></label>
        <label class="campo c12"><span>E-mail</span><input type="email" name="email" autocomplete="off" required></label>
        <label class="campo c12"><span>Senha</span><input name="senha" minlength="8" maxlength="72" autocomplete="off" autocapitalize="none" spellcheck="false" required><small>Pelo menos 8 caracteres. A pessoa pode trocar depois.</small></label>
        <label class="campo c12"><span>Perfil</span><select name="papel"><option value="corretor">Corretor</option></select></label>
        <div class="c12"><button class="btn btn--vinho">Criar perfil</button></div></form></section>
      <section class="cartao bloco eq__regras"><h2>O que cada perfil faz</h2><p><b>Administrador</b> (até 2 pessoas): acesso total ao painel e à equipe.</p><p><b>Corretor</b>: consulta os imóveis liberados, com endereço, cria artes, cadastra contatos e move no quadro os atendimentos dele. Também cadastra imóvel, que fica como rascunho até um administrador liberar. Só vê proprietário e comissão dos imóveis que ele mesmo cadastrou. Não publica, não apaga imóveis e não mexe nas configurações.</p></section></div></div>
      <dialog class="janela" id="janela-senha"></dialog>`;
    const pintar = () => redesenhar($('#eq-lista'), '.eq__item', 'id', desenhar);
    const desenhar = () => {
      $('#eq-lista').innerHTML = lista.map((x) => `<div class="eq__item" data-id="${esc(x.user_id)}"><div><b>${esc(x.nome || 'Sem nome')}</b><span>${esc(x.email)}</span></div><span class="etiqueta ${x.ativo ? 'st-ativo' : 'st-inativo'}">${x.ativo ? PAPEL[x.papel] : 'Sem acesso'}</span>
        ${x.papel === 'corretor' ? `<div class="eq__acoes">${x.ativo ? '<button type="button" class="btn btn--texto btn--pequeno" data-senha>Nova senha</button>' : ''}<button type="button" class="btn btn--texto btn--pequeno" data-ativo>${x.ativo ? 'Retirar acesso' : 'Devolver acesso'}</button></div>` : ''}</div>`).join('');
      const vaga = lista.filter((x) => x.papel === 'admin').length < 2; const s = $('#eq-novo select'), op = $('[value=admin]', s);
      if (vaga && !op) s.insertAdjacentHTML('beforeend', '<option value="admin">Administrador (acesso total)</option>'); if (!vaga) op?.remove();
    };
    const recarregar = async () => { [lista, S.equipe] = await Promise.all([S.banco.listaEquipe(), S.banco.equipe()]); if ($('#eq-lista')) pintar(); };
    try { await recarregar(); } catch (e) { if ($('#eq-lista')) $('#eq-lista').innerHTML = `<p class="campo__erro">${esc(e.message)}</p>`; }
    $('#eq-novo')?.addEventListener('input', () => { S.ocupado = true; });
    $('#eq-novo')?.addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target, b = $('button', f), d = Object.fromEntries(new FormData(f));
      if (d.papel === 'admin' && !confirm(`${d.nome} vai ter acesso total: proprietários, comissões, configurações e equipe. Criar mesmo assim?`)) return;
      b.disabled = true;
      try { const r = await S.banco.criarPerfil(d); f.reset(); mostrarSenha(r, 'Perfil criado'); await recarregar(); } catch (err) { toast(err.message, 5000); } finally { b.disabled = false; }
    });
    v.onclick = async (e) => {
      const b = e.target.closest('[data-senha],[data-ativo]'); if (!b) return; const x = lista.find((y) => y.user_id === b.closest('[data-id]').dataset.id);
      if (!confirm('senha' in b.dataset ? `Gerar uma senha nova para ${x.nome}? A atual deixa de valer.` : x.ativo ? `Retirar o acesso de ${x.nome}? Os atendimentos continuam guardados, com você.` : `Devolver o acesso de ${x.nome}?`)) return;
      b.disabled = true;
      try { if ('senha' in b.dataset) mostrarSenha(await S.banco.novaSenha(x.user_id), 'Senha nova'); else { await S.banco.mudarCorretor(x.user_id, x.nome, !x.ativo); await recarregar(); toast('Salvo.'); } }
      catch (err) { toast(err.message, 5000); } finally { b.disabled = false; }
    };
  }
  function telaConta() {
    const v = $('#vista');
    v.innerHTML = `<div class="topo-mobile">Vertente</div><header class="cabeca"><div><h1>Minha conta</h1><p>Troque a senha do seu acesso ao painel.</p></div><button type="button" class="btn btn--contorno" id="conta-sair">${ico('sair', 18)} Sair do painel</button></header>
      <form class="cartao bloco eq__senha" id="trocar-senha"><label class="campo"><span>Senha nova</span><input type="password" name="a" minlength="8" autocomplete="new-password" required><small>Pelo menos 8 caracteres.</small></label><label class="campo"><span>Repita a senha nova</span><input type="password" name="b" minlength="8" autocomplete="new-password" required></label><button class="btn btn--vinho">Salvar senha</button></form>`;
    $('#conta-sair').addEventListener('click', sair);
    $('#trocar-senha').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target, b = $('button', f); if (f.a.value !== f.b.value) return toast('As duas senhas estão diferentes.');
      b.disabled = true; salvando(b); try { await S.banco.trocarSenha(f.a.value); f.reset(); toast('Senha trocada.'); salvo(b); } catch (err) { toast(err.message, 5000); voltarBotao(b); } finally { b.disabled = false; }
    });
  }
  return { telaEquipe, telaConta };
}
