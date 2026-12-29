// Cria logins e troca senhas da equipe. Só administrador ativo do painel é atendido.
// A chave de serviço existe apenas aqui dentro, no Supabase: nunca vai para o navegador nem para o repositório.
const URL_BASE = Deno.env.get('SUPABASE_URL');
const CHAVE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info, x-supabase-api-version', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const responder = (status, corpo) => new Response(JSON.stringify(corpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const pedir = async (caminho, autorizacao, metodo, corpo) => {
  const r = await fetch(URL_BASE + caminho, { method: metodo, headers: { apikey: CHAVE, Authorization: autorizacao, 'Content-Type': 'application/json' }, body: corpo ? JSON.stringify(corpo) : undefined });
  return { ok: r.ok, status: r.status, dados: await r.json().catch(() => null) };
};
const novaSenha = () => {
  const letras = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = '';
  while (s.length < 12) { const n = crypto.getRandomValues(new Uint8Array(1))[0]; if (n < 248) s += letras[n % 31]; }
  return `Vt-${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return responder(405, { erro: 'metodo' });
  try {
    // As consultas ao banco usam o login de quem pediu; a chave de serviço só mexe em logins.
    const quem = req.headers.get('authorization') || '';
    if (!/^Bearer \S+$/.test(quem) || quem === `Bearer ${CHAVE}`) return responder(401, { erro: 'sessao' });
    const papel = await pedir('/rest/v1/rpc/meu_papel', quem, 'POST', {});
    if (!papel.ok) return responder(401, { erro: 'sessao' });
    if (papel.dados !== 'admin') return responder(403, { erro: 'sem_permissao' });

    const p = await req.json().catch(() => ({})); const servico = `Bearer ${CHAVE}`;
    if (p.acao === 'criar') {
      const nome = String(p.nome || '').trim(), email = String(p.email || '').trim().toLowerCase();
      if (!nome || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !['admin', 'corretor'].includes(p.papel)) return responder(400, { erro: 'dados_incompletos' });
      // Quem cria escolhe a senha; ela segue exatamente como foi digitada.
      const senha = String(p.senha || ''); if (senha.length < 8 || senha.length > 72) return responder(400, { erro: 'senha_curta' });
      const u = await pedir('/auth/v1/admin/users', servico, 'POST', { email, password: senha, email_confirm: true });
      if (!u.ok) return responder(400, { erro: /weak_password/.test(JSON.stringify(u.dados)) ? 'senha_fraca' : u.status === 422 ? 'email_em_uso' : 'falha' });
      const inc = await pedir('/rest/v1/rpc/incluir_na_equipe', quem, 'POST', { p_id: u.dados.id, p_nome: nome, p_papel: p.papel });
      if (!inc.ok) { await pedir(`/auth/v1/admin/users/${u.dados.id}`, servico, 'DELETE'); return responder(400, { erro: /limite_admin/.test(JSON.stringify(inc.dados)) ? 'limite_admin' : 'falha' }); }
      return responder(200, { email, senha });
    }
    if (p.acao === 'senha') {
      const lista = await pedir('/rest/v1/rpc/lista_equipe', quem, 'POST', {});
      const alvo = lista.ok && lista.dados.find((x) => x.user_id === p.id && x.papel === 'corretor');
      if (!alvo) return responder(403, { erro: 'sem_permissao' });
      const senha = novaSenha();
      const u = await pedir(`/auth/v1/admin/users/${alvo.user_id}`, servico, 'PUT', { password: senha });
      return u.ok ? responder(200, { email: alvo.email, senha }) : responder(400, { erro: 'falha' });
    }
    return responder(400, { erro: 'acao' });
  } catch (e) { return responder(500, { erro: 'falha' }); }
});
