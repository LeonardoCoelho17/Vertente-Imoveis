// Conversa com o Supabase. Mesma interface de banco-teste.js.
const LOTE = 1000;
const ERROS_EQUIPE = { sessao: 'Sua sessão terminou. Entre de novo.', sem_permissao: 'Só um administrador pode fazer isso.', dados_incompletos: 'Confira o nome e o e-mail.', email_em_uso: 'Já existe um login com esse e-mail.', limite_admin: 'Já existem 2 administradores.', senha_curta: 'A senha precisa ter pelo menos 8 caracteres.', senha_fraca: 'Essa senha é fraca ou muito usada. Escolha outra.' };
export async function criarBanco({ url, chave }) {
  let papel = null;
  const sb = window.supabase.createClient(url, chave);
  const ok = ({ data, error }) => { if (error) throw traduzir(error); return data; };
  const traduzir = (e) => {
    const t = `${e.message || ''} ${e.code || ''} ${e.statusCode || ''}`;
    let msg = 'Não foi possível concluir. Verifique a conexão e tente de novo.';
    let code = 'falha';
    if (/conflito/.test(t)) { code = 'conflito'; msg = 'Outra pessoa salvou antes.'; }
    else if (/sem_permissao|42501|row-level security|403/.test(t)) { code = 'permissao'; msg = 'Seu usuário não tem permissão. Peça para ser incluído na equipe.'; }
    else if (/JWT|401/.test(t)) { code = 'sessao'; msg = 'Sua sessão terminou. Entre de novo.'; }
    else if (/maximum allowed size|413/.test(t)) msg = 'Arquivo grande demais.';
    else if (/mime type|415/.test(t)) msg = 'Formato de imagem não aceito.';
    else if (/quota|exceeded/i.test(t)) msg = 'O espaço gratuito acabou. Apague fotos de imóveis antigos.';
    return Object.assign(new Error(msg), { code, causa: e });
  };
  const partes = (id) => { const k = id.indexOf('/'); return [id.slice(0, k), id.slice(k + 1)]; };
  const todas = async (consulta) => {
    const linhas = [];
    for (let de = 0; ; de += LOTE) {
      const l = ok(await consulta().range(de, de + LOTE - 1));
      linhas.push(...l);
      if (l.length < LOTE) return linhas;
    }
  };

  return {
    modo: 'supabase',
    async sessao() {
      const { data } = await sb.auth.getSession();
      if (!data.session) return null;
      papel = ok(await sb.rpc('meu_papel'));
      return { id: data.session.user.id, email: data.session.user.email, daEquipe: !!papel, papel };
    },
    async entrar(email, senha) {
      const { error } = await sb.auth.signInWithPassword({ email, password: senha });
      if (error) throw new Error(error.status === 400 ? 'E-mail ou senha incorretos.' : 'Não foi possível entrar. Tente de novo.');
    },
    async sair() { await sb.auth.signOut({ scope: 'local' }); },

    async carregar() {
      const [linhas, conf, ends, codigos, caps] = await Promise.all([
        todas(() => sb.from('imoveis').select('codigo,status,dados,criado_em,atualizado_em,criado_por,imoveis_privado(endereco,proprietario,captacao)').order('codigo')),
        sb.from('config').select('chave,valor').then(ok),
        // O corretor não lê a tabela reservada: recebe só o endereço.
        papel === 'admin' ? [] : todas(() => sb.rpc('enderecos_equipe').order('codigo')),
        papel === 'admin' ? [] : sb.rpc('codigos_em_uso').then(ok),
        papel === 'admin' ? [] : todas(() => sb.rpc('captadores_equipe').order('codigo'))
      ]);
      const endereco = new Map(ends.map((e) => [e.codigo, { endereco: e.endereco, captacao: { captador: caps.find((c) => c.codigo === e.codigo)?.captador || '' } }]));
      const config = Object.fromEntries(conf.map((c) => [c.chave, c.valor]));
      const imoveis = linhas.map((l) => ({ ...l.dados, ...(l.imoveis_privado || endereco.get(l.codigo) || {}), codigo: l.codigo, status: l.status, criadoEm: l.criado_em, atualizadoEm: l.atualizado_em, criadoPor: l.criado_por }));
      return { imoveis, config, codigos };
    },
    async historico(codigo) { return ok(await sb.from('imovel_historico').select('criado_em,autor,tipo,campos').eq('codigo', codigo).order('id', { ascending: false }).limit(100)); },
    async salvarImovel(imovel, base, forcar = false) { return ok(await sb.rpc('salvar_imovel', { p_imovel: imovel, p_base: base, p_forcar: forcar })); },
    async excluirImovel(codigo) { ok(await sb.from('imoveis').delete().eq('codigo', codigo)); },
    async salvarConfig(chave, valor) { ok(await sb.from('config').upsert({ chave, valor })); },

    async leads() { return ok(await sb.from('leads').select('*').order('criado_em', { ascending: false }).limit(500)); },
    async atualizarLead(id, campos) { ok(await sb.from('leads').update(campos).eq('id', id)); },
    async criarLead(lead) { return ok(await sb.from('leads').insert(lead).select().single()); },
    async equipe() { return ok(await sb.from('equipe').select('user_id,nome,papel,ativo').order('nome')); },
    async listaEquipe() { return ok(await sb.rpc('lista_equipe')); },
    async mudarCorretor(id, nome, ativo) { ok(await sb.rpc('mudar_corretor', { p_id: id, p_nome: nome, p_ativo: ativo })); },
    async acaoEquipe(corpo) {
      const { data, error } = await sb.functions.invoke('equipe', { body: corpo }); if (!error) return data;
      const r = await error.context?.json?.().catch(() => null); throw new Error(ERROS_EQUIPE[r?.erro] || 'Não foi possível concluir. Tente de novo.');
    },
    criarPerfil({ nome, email, senha, papel: p }) { return this.acaoEquipe({ acao: 'criar', nome, email, senha, papel: p }); },
    novaSenha(id) { return this.acaoEquipe({ acao: 'senha', id }); },
    async trocarSenha(senha) {
      const { error } = await sb.auth.updateUser({ password: senha }); if (!error) return;
      throw new Error({ same_password: 'Escolha uma senha diferente da atual.', weak_password: 'Senha fraca. Use letras, números e pelo menos 8 caracteres.', reauthentication_needed: 'Saia, entre de novo e troque a senha em seguida.' }[error.code] || 'Não foi possível trocar a senha. Tente de novo.');
    },
    async eventos(lead) { return ok(await sb.from('lead_eventos').select('*').eq('lead_id', lead).order('criado_em', { ascending: false }).order('id', { ascending: false }).limit(300)); },
    // Para o dashboard: visitas, propostas e fechamentos de todos os atendimentos, do mais novo ao mais antigo.
    async eventosPainel() {
      const ler = async (filtro) => { const tudo = []; for (let n = 0; n < 5; n++) { const l = ok(await filtro(sb.from('lead_eventos').select('id,lead_id,criado_em,tipo,texto,quando,valor,situacao,imovel_codigo')).order('id', { ascending: false }).range(n * 1000, n * 1000 + 999)); tudo.push(...l); if (l.length < 1000) break; } return tudo; };
      return (await Promise.all([ler((q) => q.in('tipo', ['visita', 'proposta'])), ler((q) => q.eq('tipo', 'etapa').like('texto', '%>concluido'))])).flat();
    },
    async criarEvento(ev) { ok(await sb.from('lead_eventos').insert(ev)); },
    async atualizarEvento(id, campos) { ok(await sb.from('lead_eventos').update(campos).eq('id', id)); },
    async excluirEvento(id) { ok(await sb.from('lead_eventos').delete().eq('id', id)); },
    async excluirLead(id) { ok(await sb.from('leads').delete().eq('id', id)); },

    fotos: {
      async upload(blob, pasta) {
        const ext = { 'image/png': 'png', 'image/webp': 'webp' }[blob.type] || 'jpg';
        const nome = `${crypto.randomUUID()}.${ext}`;
        ok(await sb.storage.from(pasta).upload(nome, blob, { contentType: blob.type, cacheControl: '31536000' }));
        return `${pasta}/${nome}`;
      },
      async delete(id) { const [p, n] = partes(id); ok(await sb.storage.from(p).remove([n])); },
      async baixar(id) { const [p, n] = partes(id); return ok(await sb.storage.from(p).download(n)); },
      url: (id) => id?.startsWith('fotos/') ? `${url}/storage/v1/object/public/${id}` : ''
    }
  };
}
