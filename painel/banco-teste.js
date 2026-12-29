// Modo de teste: guarda tudo só neste navegador (IndexedDB). Usado enquanto o banco real não existe.
export async function criarBanco() {
  const db = await new Promise((ok, erro) => {
    const r = indexedDB.open('vertente-teste', 2);
    r.onupgradeneeded = () => ['imoveis', 'config', 'leads', 'fotos', 'eventos'].forEach((n) => { if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n); });
    r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error);
  });
  const pedir = (loja, modo, acao) => new Promise((ok, erro) => {
    const t = db.transaction(loja, modo); const r = acao(t.objectStore(loja));
    t.oncomplete = () => ok(r.result); t.onerror = () => erro(t.error);
  });
  const ler = (l, k) => pedir(l, 'readonly', (s) => s.get(k));
  const todos = (l) => pedir(l, 'readonly', (s) => s.getAll());
  const chaves = (l) => pedir(l, 'readonly', (s) => s.getAllKeys());
  const gravar = (l, k, v) => pedir(l, 'readwrite', (s) => s.put(v, k));
  const apagar = (l, k) => pedir(l, 'readwrite', (s) => s.delete(k));

  const urls = new Map();
  const ks = await chaves('fotos'); const bs = await todos('fotos');
  ks.forEach((k, i) => urls.set(k, URL.createObjectURL(bs[i])));

  return {
    modo: 'teste',
    async sessao() { return { id: 'teste', email: 'teste', daEquipe: true, papel: localStorage.getItem('vertente-papel') || 'admin' }; },
    async entrar() {}, async sair() {},
    async carregar() {
      const nomes = await chaves('config'); const valores = await todos('config');
      return { imoveis: await todos('imoveis'), config: Object.fromEntries(nomes.map((n, i) => [n, valores[i]])) };
    },
    async salvarImovel(imovel, base, forcar = false) {
      const atual = await ler('imoveis', imovel.codigo);
      if (!forcar && (atual?.atualizadoEm || null) !== (base || null)) throw Object.assign(new Error('Outra pessoa salvou antes.'), { code: 'conflito' });
      const em = new Date().toISOString();
      await gravar('imoveis', imovel.codigo, { ...imovel, criadoEm: atual?.criadoEm || em, atualizadoEm: em });
      return em;
    },
    async historico() { return []; },
    excluirImovel: (c) => apagar('imoveis', c),
    salvarConfig: (c, v) => gravar('config', c, v),
    async leads() { return (await todos('leads')).sort((a, z) => z.criado_em.localeCompare(a.criado_em)); },
    async equipe() { return [{ user_id: 'teste', nome: 'Pessoa de teste', papel: 'admin', ativo: true }, { user_id: 't2', nome: 'Corretor de exemplo', papel: 'corretor', ativo: true }]; },
    async listaEquipe() { return [{ user_id: 'teste', nome: 'Pessoa de teste', email: 'teste@exemplo.com', papel: 'admin', ativo: true }, { user_id: 't2', nome: 'Corretor de exemplo', email: 'corretor@exemplo.com', papel: 'corretor', ativo: true }]; },
    async criarPerfil() { throw new Error('No modo de teste não dá para criar perfis.'); }, async novaSenha() { return this.criarPerfil(); }, async mudarCorretor() { return this.criarPerfil(); }, async trocarSenha() { return this.criarPerfil(); },
    async eventos(lead) { return (await todos('eventos')).filter((e) => e.lead_id === lead).sort((a, z) => z.criado_em.localeCompare(a.criado_em)); },
    async eventosPainel() { return (await todos('eventos')).filter((e) => ['visita', 'proposta'].includes(e.tipo) || (e.tipo === 'etapa' && e.texto.endsWith('>concluido'))).sort((a, z) => z.criado_em.localeCompare(a.criado_em)); },
    async criarEvento(ev) { const id = crypto.randomUUID(); await gravar('eventos', id, { texto: '', canal: '', imovel_codigo: '', quando: null, valor: null, situacao: '', ...ev, id, autor: 'teste', criado_em: new Date().toISOString() }); },
    async atualizarEvento(id, campos) { await gravar('eventos', id, { ...(await ler('eventos', id)), ...campos }); },
    excluirEvento: (id) => apagar('eventos', id),
    async atualizarLead(id, campos) { const antes = await ler('leads', id); if (campos.responsavel && campos.responsavel !== antes.responsavel) await this.criarEvento({ lead_id: id, tipo: 'passagem', texto: (await this.equipe()).find((e) => e.user_id === campos.responsavel)?.nome || '' }); if (campos.situacao && campos.situacao !== antes.situacao) await this.criarEvento({ lead_id: id, tipo: 'etapa', texto: `${antes.situacao}>${campos.situacao}` }); await gravar('leads', id, { ...(await ler('leads', id)), ...campos, movido_em: new Date().toISOString() }); },
    async criarLead(lead) { const em = new Date().toISOString(); const l = { ...lead, id: crypto.randomUUID(), criado_em: em, movido_em: em }; await gravar('leads', l.id, l); return l; },
    excluirLead: (id) => apagar('leads', id),
    fotos: {
      async upload(blob, pasta) { const id = `${pasta}/${crypto.randomUUID()}`; await gravar('fotos', id, blob); urls.set(id, URL.createObjectURL(blob)); return id; },
      async delete(id) { await apagar('fotos', id); URL.revokeObjectURL(urls.get(id)); urls.delete(id); },
      async baixar(id) { const b = await ler('fotos', id); if (!b) throw new Error('Foto não encontrada.'); return b; },
      url: (id) => urls.get(id) || ''
    }
  };
}
