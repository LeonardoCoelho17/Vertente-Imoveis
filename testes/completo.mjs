// Teste de ponta a ponta: banco PostgreSQL + PostgREST reais; login e arquivos imitados.
// Uso: node testes/completo.mjs  (precisa de psql, PostgREST em POSTGREST_BIN, Playwright e DB_ADMIN)
import http from 'node:http'; import crypto from 'node:crypto'; import path from 'node:path'; import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process'; import { readFileSync, existsSync, writeFileSync } from 'node:fs'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const raiz = path.resolve(import.meta.dirname, '..'); const DB = process.env.DB_ADMIN; const SHOTS = process.env.SHOTS;
const sql = (q) => execFileSync('psql', [DB, '-v', 'ON_ERROR_STOP=1', '-qAt', '-c', q], { encoding: 'utf8' }).trim();
for (const f of ['testes/preparo.sql', 'supabase/01-estrutura.sql', 'supabase/03-atendimentos.sql', 'supabase/04-ficha-atendimento.sql', 'supabase/05-perfis.sql', 'supabase/06-distribuir-e-cadastro.sql']) execFileSync('psql', [DB, '-v', 'ON_ERROR_STOP=1', '-q', '-f', path.join(raiz, f)]);
const segredo = 'segredo-de-teste-com-mais-de-32-caracteres!!';
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
const jwt = (c) => { const t = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ exp: Math.floor(Date.now() / 1000) + 3600, ...c }); return t + '.' + crypto.createHmac('sha256', segredo).update(t).digest('base64url'); };
const membro = sql("insert into auth.users(email) values('equipe@teste') returning id"); const intruso = sql("insert into auth.users(email) values('intruso@teste') returning id");
sql(`insert into equipe(user_id,nome,papel) values('${membro}','Equipe','admin')`);
const filhos = [spawn(process.env.POSTGREST_BIN, [], { env: { ...process.env, PGRST_DB_URI: DB.replace(/\/\/[^@]*@/, '//authenticator:x@'), PGRST_DB_SCHEMAS: 'public', PGRST_DB_ANON_ROLE: 'anon', PGRST_JWT_SECRET: segredo, PGRST_SERVER_PORT: '3999' }, stdio: 'ignore' })];

// A função de verdade (supabase/functions/equipe) roda aqui, com o serviço de login imitado.
let funcao; const senhas = new Map([['equipe@teste', 'senha'], ['intruso@teste', 'senha']]);
globalThis.Deno = { env: { get: (k) => ({ SUPABASE_URL: 'http://localhost:3998', SUPABASE_SERVICE_ROLE_KEY: 'chave-de-servico' })[k] }, serve: (f) => { funcao = f; } };
await import('../supabase/functions/equipe/index.js');
const arquivos = new Map(); let hooks = 0;
const corpo = async (q) => { const p = []; for await (const c of q) p.push(c); return Buffer.concat(p); };
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*, authorization, apikey, content-type, x-client-info, prefer, accept-profile, content-profile, x-upsert, cache-control, x-supabase-api-version', 'Access-Control-Allow-Methods': '*, PATCH, DELETE, PUT' };
const portal = http.createServer(async (q, r) => {
  if (q.method === 'OPTIONS') { r.writeHead(204, cors); return r.end(); }
  const b = await corpo(q); const u = new URL(q.url, 'http://x');
  const json = (s, o) => { r.writeHead(s, { ...cors, 'Content-Type': 'application/json' }); r.end(JSON.stringify(o)); };
  if (u.pathname === '/auth/v1/token') {
    const { email, password } = JSON.parse(b); const id = senhas.get(email) === password && sql(`select id from auth.users where email='${email}'`);
    if (!id) return json(400, { error: 'invalid_grant', error_description: 'Invalid' });
    return json(200, { access_token: jwt({ role: 'authenticated', sub: id }), token_type: 'bearer', expires_in: 3600, refresh_token: 'r', user: { id, email, aud: 'authenticated' } });
  }
  if (u.pathname.startsWith('/functions/v1/equipe')) { const x = await funcao(new Request('http://x/', { method: q.method, headers: q.headers, body: b })); r.writeHead(x.status, { ...cors, 'Content-Type': 'application/json' }); return r.end(await x.text()); }
  if (u.pathname.startsWith('/auth/v1/admin/users')) {
    if (q.headers.authorization !== 'Bearer chave-de-servico') return json(401, {}); const d = b.length ? JSON.parse(b) : {}; const id = u.pathname.split('/')[5];
    if (q.method === 'DELETE') { sql(`delete from auth.users where id='${id}'`); return json(200, {}); }
    if (q.method === 'PUT') { senhas.set(sql(`select email from auth.users where id='${id}'`), d.password); return json(200, {}); }
    if (sql(`select count(*) from auth.users where email='${d.email}'`) !== '0') return json(422, { code: 'email_exists' });
    senhas.set(d.email, d.password); return json(200, { id: sql(`insert into auth.users(email) values('${d.email}') returning id`) });
  }
  if (u.pathname === '/auth/v1/user' && q.method === 'PUT') { const sub = JSON.parse(Buffer.from(q.headers.authorization.split('.')[1], 'base64url')).sub; const email = sql(`select email from auth.users where id='${sub}'`); senhas.set(email, JSON.parse(b).password); return json(200, { id: sub, email, aud: 'authenticated' }); }
  if (u.pathname.startsWith('/auth/')) return json(200, {});
  if (u.pathname.startsWith('/storage/v1/object')) {
    const p = decodeURIComponent(u.pathname.replace('/storage/v1/object/', ''));
    if (q.method === 'GET') {
      const pub = p.startsWith('public/'); const k = p.replace(/^(public|authenticated)\//, '');
      if (!arquivos.has(k) || (pub && k.startsWith('originais/'))) return json(400, { message: 'not found' });
      r.writeHead(200, { ...cors, 'Content-Type': 'image/jpeg' }); return r.end(arquivos.get(k));
    }
    if (q.method === 'DELETE') { JSON.parse(b).prefixes.forEach((n) => arquivos.delete(`${p}/${n}`)); return json(200, []); }
    const ini = b.indexOf(Buffer.from([0xff, 0xd8])); // recorta o JPEG do multipart
    arquivos.set(p, ini >= 0 ? b.subarray(ini) : b); return json(200, { Key: p, Id: '1', path: p });
  }
  const h = { ...q.headers }; delete h.host; delete h['content-length']; if (h.authorization === 'Bearer chave-publica') delete h.authorization;
  const x = await fetch('http://127.0.0.1:3999' + q.url.replace('/rest/v1', ''), { method: q.method, headers: h, body: b.length ? b : undefined }).catch(() => null); if (!x) return json(502, {});
  const ct = x.headers.get('content-type'); r.writeHead(x.status, { ...cors, ...(ct ? { 'Content-Type': ct } : {}) }); r.end(Buffer.from(await x.arrayBuffer()));
}).listen(3998);
const API = 'http://localhost:3998';
const gerar = (env = {}) => execFileSync('node', ['scripts/gerar.mjs'], { cwd: raiz, encoding: 'utf8', stdio: 'pipe', env: { ...process.env, SUPABASE_URL: API, SUPABASE_ANON_KEY: 'chave-publica', ...env } });
const dist = (f) => readFileSync(path.join(raiz, 'dist', f), 'utf8');
const rest = (p, token, o = {}) => fetch(`${API}/rest/v1/${p}`, { ...o, headers: { apikey: 'chave-publica', 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) } });
const passou = (t) => console.log('ok  ' + t);
let nav;
try {
  for (let k = 0; ; k++) { try { if ((await rest('config_publica?select=*')).ok) break; } catch { /* espera */ } if (k > 40) throw new Error('PostgREST não subiu'); await new Promise((r) => setTimeout(r, 250)); }
  assert.match(await new Promise((ok) => { const c = spawn('node', ['scripts/gerar.mjs'], { cwd: raiz, env: { ...process.env, SUPABASE_URL: API, SUPABASE_ANON_KEY: 'chave-publica' } }); let t = ''; c.stdout.on('data', (d) => t += d); c.stderr.on('data', (d) => t += d); c.on('close', () => ok(t)); }), /0 imóveis no site/);
  assert.ok(!dist('index.html').includes('noindex')); passou('site real sem imóveis é gerado, sem exemplos');
  filhos.push(spawn('node', ['scripts/servir.mjs'], { cwd: raiz, env: { ...process.env, PORT: '3997' }, stdio: 'ignore' }));
  await new Promise((r) => setTimeout(r, 500));
  const SITE = 'http://localhost:3997';

  nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 1366, height: 900 } });
  const erros = []; const nova = async () => { const p = await ctx.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => erros.push(e.message)); p.on('dialog', (d) => d.accept()); return p; };
  await ctx.route('https://api.cloudflare.com/**', (r) => { hooks++; r.fulfill({ status: 200 }); });
  const foto = async (p, n) => SHOTS && p.screenshot({ path: `${SHOTS}/${n}.png` });
  const p = await nova();
  const entrar = async (e, s) => { await p.fill('[name=email]', e); await p.fill('[name=senha]', s); await p.click('#entrar button'); };
  const passo = (k) => p.click(`.passo[data-ir="${k}"]`); const marcar = (n, v) => p.locator(`[name=${n}][value="${v}"]`).check({ force: true });
  await p.goto(SITE + '/painel/'); await entrar('equipe@teste', 'errada'); await p.getByText('E-mail ou senha incorretos').waitFor();
  await entrar('intruso@teste', 'senha'); await p.getByText('Acesso ainda não liberado').waitFor(); await p.click('.sair'); passou('login: senha errada e pessoa fora da equipe são barradas');
  await p.waitForSelector('#entrar'); await foto(p, 'login'); await entrar('equipe@teste', 'senha'); await p.getByText('Agenda em dia.').waitFor({ timeout: 15000 }); await p.getByText('Nenhum imóvel ativo').waitFor(); assert.ok(!(await p.locator('#nav a[href="#/novo"]').isVisible())); await p.click('.nav__grupo > button >> nth=0'); assert.ok(p.url().endsWith('/painel/')); assert.ok(await p.locator('#nav a[href="#/novo"]').isVisible()); await p.click('#nav a[href="#/imoveis"]'); await foto(p, 'menu'); await p.click('#trazer', { timeout: 15000 });
  await p.waitForSelector('.cad', { timeout: 60000 }); await p.waitForFunction(() => document.querySelectorAll('.foto img').length === 7 && [...document.querySelectorAll('.foto img')].every((i) => i.naturalWidth));
  assert.equal(arquivos.size, 21); passou('imóvel 412651 trazido com 7 fotos em 3 versões'); await foto(p, 'form');

  await marcar('negocio', 'ambos'); await passo(3); await p.fill('#f-precoLocacao', '9000'); assert.equal(await p.inputValue('#f-precoLocacao'), '9.000'); await p.fill('#f-proprietario-nome', 'Dono Sigiloso'); await passo(1);
  await p.fill('#f-endereco-cep', '25960000'); await p.fill('#f-endereco-rua', 'Rua Secreta'); await p.fill('#f-endereco-numero', '4321');
  await passo(5); await p.selectOption('#f-status', 'ativo'); await p.locator('[data-campo="publicar.portais"]').check({ force: true });
  await passo(4); await p.click('.foto[data-k="6"] [data-acao=remover]'); await p.click('#salvar'); await p.getByText('Para aparecer no site, use Publicar').waitFor();
  await p.waitForFunction(() => document.querySelectorAll('.foto').length === 6);
  assert.equal(arquivos.size, 20); passou('edição salva; foto removida fica guardada até sair do ar');
  await p.click('.cad__titulo [data-sair]'); const card = p.locator('[data-cartao="412651"]'); await card.waitFor(); assert.match(await card.innerText(), /2\.350\.000[\s\S]*Carlos Guinle/); assert.match(await card.innerText(), /Aluguel R\$\s9\.000/);
  const src = await card.locator('img').getAttribute('src'); await card.hover(); await card.locator('[data-passa="1"]').click(); assert.notEqual(await card.locator('img').getAttribute('src'), src); await foto(p, 'grade');
  const filtro = (k, v) => p.selectOption(`[data-filtro=${k}]`, v); await filtro('negocio', 'locacao'); await filtro('preco', '3'); assert.equal(await card.count(), 1); await filtro('preco', '0'); assert.equal(await card.count(), 0); await filtro('negocio', 'venda'); await filtro('preco', '4'); assert.equal(await card.count(), 1); await filtro('tipo', 'Loja'); await p.getByText('Nada encontrado').waitFor(); await p.click('#limpar'); assert.equal(await card.count(), 1);
  await p.click('[data-vista=lista]'); await p.locator('tr[data-cod="412651"]').waitFor(); await p.reload(); await p.locator('tr[data-cod="412651"]').waitFor(); await p.click('[data-vista=grade]'); await card.locator('summary').click(); await card.getByText('Editar imóvel').click(); await p.waitForSelector('.cad'); passou('grade: cartão, fotos, filtros, lista e menu');

  await p.goto(SITE + '/painel/#/config'); await p.waitForSelector('#hook'); await p.fill('[data-c=telefone]', '(21) 98888-7777'); await p.fill('#hook', 'https://api.cloudflare.com/x'); await p.click('#salvar-config'); await p.getByText('Configurações salvas').waitFor(); await foto(p, 'config');
  await p.goto(SITE + '/painel/#/publicar'); await p.getByText('entra no ar').waitFor(); await foto(p, 'publicar'); await p.click('#publicar'); await p.getByText('Nenhum imóvel mudou').waitFor(); assert.equal(hooks, 1); passou('publicar aciona a hospedagem');

  const gerarA = () => new Promise((ok, er) => { const c = spawn('node', ['scripts/gerar.mjs'], { cwd: raiz, env: { ...process.env, SUPABASE_URL: API, SUPABASE_ANON_KEY: 'chave-publica' } }); let t = ''; c.stdout.on('data', (d) => t += d); c.stderr.on('data', (d) => t += d); c.on('close', (k) => k ? er(new Error(t)) : ok(t)); });
  const saida = await gerarA(); assert.match(saida, /1 imóveis no site, 1 nos portais/);
  const pag = dist('imovel/casa-carlos-guinle-412651/index.html'); const feed = dist('feeds/grupo-olx-vrsync.xml');
  for (const t of [pag, feed, dist('js/imoveis-dados.js'), await (await rest('imoveis_publicos?select=*')).text()]) for (const s of ['Rua Secreta', '4321', 'Sigiloso', 'originais/', 'CONFIRMAR']) assert.ok(!t.replace(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/g, '').includes(s), 'vazou ' + s); // nome sorteado de foto não conta
  assert.match(feed, /<PostalCode>25960000/); assert.match(feed, /Sale\/Rent/); writeFileSync('/tmp/feed.xml', feed); execFileSync('python3', ['-I', '-c', 'import xml.dom.minidom;xml.dom.minidom.parse("/tmp/feed.xml")']);
  assert.match(pag, /<title>Casa com piscina/); assert.match(pag, /rel="canonical"/); assert.match(dist('sitemap.xml'), /412651/); assert.ok(!dist('contato.html').includes('55DDNUMERO') && !dist('js/imovel.js').includes('55DDNUMERO'));
  passou('site, sitemap e arquivo dos portais sem rua, número, proprietário nem foto original');
  sql(`update imoveis_privado set endereco = endereco || '{"exibir":"rua"}'`);
  const rua = await (await rest('imoveis_publicos?select=dados')).text(); assert.ok(rua.includes('Rua Secreta') && !rua.replace(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/g, '').includes('4321')); sql(`update imoveis_privado set endereco = endereco || '{"exibir":"bairro"}'`); passou('opção "rua, sem o número" respeitada');

  const s = await nova();
  for (const [u, preco] of [['/comprar', '2.350.000'], ['/alugar', '9.000']]) { await s.goto(SITE + u); assert.equal(await s.locator('.card').count(), 1); assert.ok((await s.locator('.card__preco').innerText()).includes(preco)); }
  await s.click('.card__info'); await s.waitForFunction(() => document.querySelector('#preco')?.textContent.includes('9.000')); passou('imóvel de venda e locação aparece em Comprar e em Alugar');
  await s.waitForFunction(() => document.querySelector('#galeria img')?.naturalWidth > 0); await foto(s, 'imovel');
  await s.goto(SITE + '/imovel/casa-comary-412651/'); await s.waitForURL('**/imovel/casa-carlos-guinle-412651/'); passou('endereço antigo do imóvel leva ao novo');
  await s.click('.imovel-valor [data-abrir=visita]');
  const visita = async () => { await s.fill('#form-visita [name=nome]', 'Ana <b>Teste</b>'); await s.fill('#form-visita [name=telefone]', '21999990000'); await s.fill('#form-visita [name=data]', new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10)); await s.check('#form-visita [name=lgpd]'); await s.click('#form-visita [type=submit]'); };
  await visita(); await s.getByText('Pedido de visita recebido').waitFor(); assert.equal(sql("select origem||imovel_codigo from leads"), 'visita412651');
  await s.click('#sucesso-visita [data-fechar]'); await ctx.route('**/rpc/registrar_lead', (r) => r.abort()); await s.click('.imovel-valor [data-abrir=visita]'); await visita(); await s.getByText('Falta um passo').waitFor();
  assert.match(await s.getAttribute('#sucesso-visita-whatsapp', 'href'), /wa\.me\/5521988887777/); await ctx.unroute('**/rpc/registrar_lead'); passou('visita gravada; sem conexão, oferece WhatsApp em vez de confirmar');
  await s.goto(SITE + '/contato'); await s.fill('[name=nome]', 'Beto'); await s.fill('[name=telefone]', '21988880000'); await s.selectOption('[name=assunto]', 'comprar'); await s.fill('[name=mensagem]', 'Procuro casa'); await s.check('[name=lgpd]'); await s.click('.form-enviar'); await s.getByText('Mensagem recebida').waitFor();
  await s.goto(SITE + '/anuncie'); await s.fill('[name=nome]', 'Caio'); await s.fill('[name=telefone]', '21977770000'); await s.selectOption('[name=tipo]', 'Casa'); await s.fill('[name=bairro]', 'Alto'); await s.check('[name=lgpd]'); await s.click('.form-enviar'); await s.getByText('Mensagem recebida').waitFor(); assert.equal(sql('select count(*) from leads'), '3'); passou('Fale conosco e Anuncie gravados');
  await p.bringToFront(); await p.goto(SITE + '/painel/#/contatos'); await p.click('#atualizar'); await p.getByText('Ana <b>Teste</b>').first().waitFor(); assert.equal(await p.locator('.kcard').count(), 3); await foto(p, 'contatos');
  const ana = p.locator('.kcard', { hasText: 'Ana' }).first(); await ana.dragTo(p.locator('[data-etapa=visita] .coluna__lista')); await p.locator('[data-etapa=visita] .kcard').waitFor(); assert.equal(sql("select count(*) from leads where situacao='visita' and movido_em > criado_em"), '1');
  await p.locator('.kcard', { hasText: 'Caio' }).locator('[data-mover]').selectOption('descartado'); await p.waitForFunction(() => document.querySelectorAll('.kcard').length === 2); await p.check('#l-perdidos'); await p.locator('[data-etapa=descartado] .kcard').waitFor();
  await p.locator('[data-etapa=visita] [data-abrir]').click(); await p.fill('#janela-lead [data-notas]', 'Ligar <i>sexta</i>'); await p.click('[data-salvar-notas]'); await p.locator('.kcard__nota', { hasText: 'Ligar <i>sexta</i>' }).waitFor(); assert.equal(sql("select anotacoes from leads where situacao='visita'"), 'Ligar <i>sexta</i>');
  const j = p.locator('#janela-lead'); const salva = async (q, v) => { for (let k = 0; k < 40 && sql(q) !== v; k++) await new Promise((r) => setTimeout(r, 100)); assert.equal(sql(q), v); };
  await j.locator('[data-campo-lead=termometro]').selectOption('quente'); await salva("select termometro from leads where situacao='visita'", 'quente');
  await j.locator('[data-campo-lead=responsavel]').selectOption(membro); await salva("select e.nome from leads l join equipe e on e.user_id=l.responsavel", 'Equipe');
  await j.locator('[data-acao=followup]').click(); await j.locator('[name=texto]').fill('Gostou da <b>vista</b>'); await j.locator('[name=proximo]').fill('2099-01-05'); await j.locator('form .btn--vinho').click(); await salva("select proximo_em||situacao from leads where termometro='quente'", '2099-01-05visita');
  await j.locator('[data-acao=visita]').click(); await j.locator('[name=quando]').fill('2099-01-10T15:30'); await j.locator('form .btn--vinho').click(); await salva("select situacao||imovel_codigo from lead_eventos where tipo='visita'", 'agendada412651');
  await j.locator('[data-acao=proposta]').click(); await j.locator('[name=valor]').fill('2.100.000'); await j.locator('form .btn--vinho').click(); await salva("select valor||' '||l.situacao from lead_eventos e join leads l on l.id=e.lead_id where tipo='proposta'", '2100000 proposta');
  await j.locator('[data-aba=propostas]').click(); await j.locator('[data-ev-sit]').selectOption('aceita'); await salva("select situacao from lead_eventos where tipo='proposta'", 'aceita');
  await j.locator('[data-aba=historico]').click(); await j.getByText('Gostou da <b>vista</b>').waitFor(); await j.getByText('Visita → Proposta').waitFor(); assert.equal(sql(`select count(*) from lead_eventos where autor is distinct from '${membro}'`), '0'); await foto(p, 'ficha');
  await j.locator('[data-acao=editar]').click(); await j.locator('[name=nome]').fill('Ana Nova'); await j.locator('form .btn--vinho').click(); await salva("select nome from leads where termometro='quente'", 'Ana Nova');
  await j.locator('[data-ir=visita]').click(); await salva("select situacao from leads where termometro='quente'", 'visita'); await j.locator('[data-acao=perda]').click(); await j.locator('form .btn--perigo').click(); await salva("select situacao||(proximo_em is null) from leads where termometro='quente'", 'descartadotrue');
  await j.locator('[data-ir=atendimento]').click(); await salva("select situacao from leads where termometro='quente'", 'atendimento'); await j.locator('[data-fechar]').click(); await p.waitForFunction(() => !document.querySelector('#janela-lead').open); passou('ficha: campos, follow-up, visita, proposta, histórico, edição, perda e reabertura');
  await p.click('#novo-lead'); await p.fill('#janela-lead [name=nome]', 'Davi'); await p.fill('#janela-lead [name=telefone]', '(21) 96666-0000'); await p.selectOption('#janela-lead [name=imovel_codigo]', '412651'); await p.click('#janela-lead footer .btn--vinho'); await p.locator('[data-etapa=atendimento] .kcard', { hasText: 'Davi' }).waitFor();
  assert.equal(sql("select telefone||imovel_codigo||(consentimento_em is null) from leads where origem='manual'"), '21966660000412651true'); await foto(p, 'kanban'); passou('kanban: arrastar, mudar pela lista, anotar e cadastrar');
  // Dashboard: venda de 2.100.000 aceita com 6% = 126.000; Davi com retorno vencido.
  sql("update imoveis_privado set captacao = captacao || '{\"comissao\":6}' where codigo='412651'"); sql("update leads set situacao='concluido' where nome='Ana Nova'"); sql("update leads set proximo_em=current_date-3 where nome='Davi'");
  await p.goto(SITE + '/painel/#/inicio'); await p.reload(); const dv = (re) => p.waitForFunction((r) => new RegExp(r).test(document.querySelector('#d-dinheiro .d-total')?.innerText || ''), re);
  await dv('126\\.000,00[\\s\\S]*1 venda · R\\$\\s2\\.100\\.000,00'); assert.match(await p.innerText('#d-agora'), /Davi[\s\S]*Atrasado desde/); assert.ok(!(await p.innerText('#d-agora')).includes('Ana')); assert.match(await p.innerText('.d-hero__foto'), /^1\s+retorno fora do prazo/); assert.match(await p.innerText('#d-vitrine'), /412651|Carlos Guinle/);
  await p.click('#d-dinheiro [data-mes="-1"]'); await dv('Nenhuma venda fechada'); await p.click('#d-dinheiro [data-modo=ano]'); await p.selectOption('#d-foco', 'eu'); await p.click('#d-dinheiro [data-mes="1"]').catch(() => {}); assert.ok(!(await p.innerText('#d-agora')).includes('Davi')); await p.selectOption('#d-foco', 'equipe');
  await p.locator('.d-story').first().click(); await p.locator('[data-baixar]:enabled').waitFor(); await foto(p, 'arte'); const [arte] = await Promise.all([p.waitForEvent('download'), p.click('[data-baixar]')]); assert.equal(arte.suggestedFilename(), 'vertente-412651-story.jpg'); assert.ok(readFileSync(await arte.path()).length > 5000);
  assert.ok(!(await p.inputValue('#arte-legenda')).includes('Secreta')); assert.ok((await p.inputValue('#arte-legenda')).includes(SITE + '/imovel/casa-carlos-guinle-412651/')); await p.click('#janela-arte [data-fechar]'); await p.locator('#d-agora [data-lead]').click(); await p.locator('#janela-lead h2', { hasText: 'Davi' }).waitFor(); await p.click('#janela-lead [data-fechar]'); passou('dashboard: agenda, comissão, período, foco, arte para story e atalho para o cliente');
  await ctx.route('https://viacep.com.br/**', (r) => { const n = r.request().url().split('/ws/')[1].slice(0, 8); r.fulfill({ json: { 25900001: { logradouro: 'Rua Um', bairro: 'Alto', localidade: 'Teresópolis', uf: 'RJ' }, 25900002: { logradouro: 'Rua Dois', bairro: 'Várzea', localidade: 'Outra', uf: 'SP' }, 25900003: { logradouro: '', bairro: '', localidade: 'Teresópolis', uf: 'RJ' } }[n] || { erro: 'true' } }); });
  await p.goto(SITE + '/painel/#/novo'); await p.waitForSelector('.cad');
  await passo(3); await p.getByText('operação para continuar').waitFor(); assert.match(await p.innerText('#cad-n'), /1 de 6/); assert.equal(await p.locator('#b-tipo').isVisible(), false);
  await marcar('categoria', 'rural'); await marcar('categoria', 'comercial'); assert.equal(await p.locator('#b-negocio').isVisible(), false); await marcar('tipo', 'Loja'); await marcar('categoria', 'residencial'); await marcar('tipo', 'Casa'); await marcar('negocio', 'venda');
  assert.equal(await p.inputValue('#f-codigo'), 'VT001'); await foto(p, 'inicio'); await passo(1);
  const cep = async (n, texto) => { await p.fill('#f-endereco-cep', n); await p.getByText(texto).waitFor(); return Promise.all(['endereco-rua', 'bairro', 'endereco-cidade', 'endereco-uf'].map((c) => p.inputValue('#f-' + c))); };
  assert.deepEqual(await cep('25900001', 'Endereço encontrado'), ['Rua Um', 'Alto', 'Teresópolis', 'RJ']);
  const mapa = async (re) => { await p.waitForFunction((r) => new RegExp(r).test(decodeURIComponent(document.querySelector('#mapa iframe').src)), re); };
  await mapa('q=Rua Um, Alto, Teresópolis - RJ, 25900-001, Brasil&z=16'); await p.fill('#f-endereco-numero', '10'); await mapa('Rua Um, 10, Alto.*z=17');
  await passo(3); assert.equal(await p.locator('#f-precoLocacao').isVisible(), false); await p.locator('#f-preco').pressSequentially('2.350.000'); assert.equal(await p.inputValue('#f-preco'), '2.350.000'); await p.fill('#f-captacao-comissao', '5,5'); assert.match(await p.innerText('#comissao-valor'), /^R\$\s129\.250,00$/); await p.fill('#f-captacao-comissao', '150'); assert.equal(await p.innerText('#comissao-valor'), '—'); await p.fill('#f-captacao-comissao', '6'); assert.match(await p.innerText('#comissao-valor'), /141\.000,00/); assert.match(await p.innerText('.previa__comissao'), /141\.000,00/); await p.fill('#f-preco', '1000000,50'); assert.equal(await p.inputValue('#f-preco'), '1.000.000,50'); assert.match(await p.innerText('#comissao-valor'), /60\.000,03/); await p.fill('#f-preco', '2350000'); await foto(p, 'comissao'); await passo(1);
  await p.fill('#f-bairro', 'Meu bairro'); assert.deepEqual(await cep('25900002', 'Endereço encontrado'), ['Rua Dois', 'Meu bairro', 'Outra', 'SP']);
  await cep('25900003', 'CEP geral'); await cep('99999999', 'CEP não encontrado'); await foto(p, 'cep');
  await cep('25900001', 'Endereço encontrado'); sql("insert into imoveis(codigo,status,negocio) values('VT001','rascunho','venda')"); await p.click('#proximo'); await p.getByText('Troquei para VT002').waitFor(); await p.click('#proximo'); await p.waitForURL(/imovel\/VT002/); await p.getByText('Etapa 3 de 6').waitFor(); await p.fill('#f-quartos', '1'); await p.fill('#f-suites', '3'); await p.click('#proximo'); await p.getByText('Mais suítes do que quartos').waitFor(); await p.fill('#f-suites', '1'); await p.click('#proximo'); await p.getByText('Etapa 4 de 6').waitFor(); assert.equal(sql("select dados->>'preco' from imoveis where codigo='VT002'"), '2350000'); assert.match(await p.innerText('#comissao-valor'), /141\.000,00/);
  assert.equal(sql("select endereco->>'cep' from imoveis_privado where codigo='VT002'"), '25900-001'); assert.equal(sql("select dados ? 'endereco' from imoveis where codigo='VT002'"), 'f'); assert.equal(sql("select captacao->>'comissao' from imoveis_privado where codigo='VT002'"), '6'); assert.equal(sql("select count(*) from imoveis where dados::text ~ 'comissao'"), '0'); sql("delete from imoveis where codigo like 'VT%'"); passou('cadastro em etapas: código, CEP, mapa, comissão e rascunho salvo ao avançar');

  const tk = jwt({ role: 'authenticated', sub: intruso }), eq = jwt({ role: 'authenticated', sub: membro });
  for (const t of ['imoveis', 'imoveis_privado', 'leads', 'lead_eventos', 'config', 'equipe']) { assert.ok((await rest(t, null)).status >= 401, t); assert.deepEqual(await (await rest(t, tk)).json(), [], t); }
  for (const [t, c] of [['leads', { nome: 'x', telefone: '1', origem: 'visita' }], ['lead_eventos', { lead_id: 1, tipo: 'followup' }], ['imoveis', { codigo: 'X1' }], ['equipe', { user_id: intruso }]]) for (const k of [null, tk]) assert.ok((await rest(t, k, { method: 'POST', body: JSON.stringify(c) })).status >= 400);
  assert.ok((await rest('imoveis_publicos?codigo=eq.412651', null, { method: 'DELETE' })).status >= 400);
  assert.ok((await rest('rpc/salvar_imovel', tk, { method: 'POST', body: JSON.stringify({ p_imovel: { codigo: '412651' }, p_forcar: true }) })).status >= 400);
  const lead = (x) => rest('rpc/registrar_lead', null, { method: 'POST', body: JSON.stringify({ p: { origem: 'visita', nome: 'R', telefone: '21900000000', consentimento: true, ...x } }) });
  assert.ok(!(await lead({ consentimento: false })).ok); assert.ok((await lead({ site: 'robo' })).ok); assert.equal(sql("select count(*) from leads where nome='R'"), '0');
  for (let k = 0; k < 5; k++) assert.ok((await lead({})).ok); assert.ok(!(await lead({})).ok); passou('visitante e estranho não leem nem gravam; robô e excesso são barrados');
  const conf = await rest('rpc/salvar_imovel', eq, { method: 'POST', body: JSON.stringify({ p_imovel: { codigo: '412651', status: 'ativo', negocio: 'venda' }, p_base: '2020-01-01' }) }); assert.match(await conf.text(), /conflito/); passou('duas pessoas editando: a segunda é avisada');
  const objs = (c, u) => sql(`begin; set local role ${c}; set local request.jwt.claims='{"sub":"${u}"}'; insert into storage.objects(bucket_id,name) values('fotos','a'); rollback`);
  objs('authenticated', membro); for (const [c, u] of [['authenticated', intruso], ['anon', intruso]]) assert.throws(() => execFileSync('psql', [DB, '-v', 'ON_ERROR_STOP=1', '-qc', `begin; set local role ${c}; set local request.jwt.claims='{"sub":"${u}"}'; insert into storage.objects(bucket_id,name) values('fotos','a')`], { stdio: 'pipe' })); passou('só a equipe envia fotos');
  // ---------- Perfis
  await p.goto(SITE + '/painel/#/equipe'); await p.locator('.eq__item').first().waitFor();
  const criar = async (nome, email, papel) => { await p.fill('#eq-novo [name=nome]', nome); await p.fill('#eq-novo [name=email]', email); await p.fill('#eq-novo [name=senha]', 'Senha-' + nome); await p.selectOption('#eq-novo [name=papel]', papel); await p.click('#eq-novo button'); await p.locator('#janela-senha pre').waitFor(); const t = await p.innerText('#janela-senha pre'); await p.click('#janela-senha [data-fechar]'); return t.match(/Senha: (.+)/)[1]; };
  const s1 = await criar('Corretor Um', 'um@teste.com', 'corretor'); assert.equal(s1, 'Senha-Corretor Um'); assert.equal(senhas.get('um@teste.com'), s1); await criar('Segundo Admin', 'dois@teste.com', 'admin'); await p.waitForFunction(() => document.querySelectorAll('.eq__item').length === 3 && !document.querySelector('#eq-novo [value=admin]')); await foto(p, 'equipe');
  const fn = (corpo, tok) => fetch(API + '/functions/v1/equipe', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: JSON.stringify(corpo) }).then(async (x) => [x.status, (await x.json()).erro]);
  const cid = sql("select id from auth.users where email='um@teste.com'"), ck = jwt({ role: 'authenticated', sub: cid }), novo = { acao: 'criar', nome: 'Z', email: 'z@teste.com', senha: 'senha-boa-1', papel: 'corretor' }; assert.deepEqual(await fn({ ...novo, senha: 'curta' }, eq), [400, 'senha_curta']);
  assert.deepEqual(await fn({ ...novo, papel: 'admin' }, eq), [400, 'limite_admin']); assert.equal(sql("select count(*) from auth.users where email='z@teste.com'"), '0');
  assert.deepEqual(await fn({ ...novo, email: 'um@teste.com' }, eq), [400, 'email_em_uso']); assert.deepEqual(await fn(novo, ck), [403, 'sem_permissao']); assert.deepEqual(await fn(novo, tk), [403, 'sem_permissao']); assert.equal((await fn(novo))[0], 401); assert.equal((await fn(novo, 'chave-de-servico'))[0], 401);
  assert.deepEqual(await fn({ acao: 'senha', id: membro }, eq), [403, 'sem_permissao']); assert.deepEqual(await fn({ acao: 'senha', id: cid }, ck), [403, 'sem_permissao']); passou('perfis: administrador cria corretor e segundo administrador; terceiro, corretor e estranho são recusados');

  // Corretor direto no banco, sem passar pela tela
  const cr = (t, o) => rest(t, ck, o); const ler = async (t) => (await cr(t)).json(); const mudar = (t, metodo, o) => cr(t, { method: metodo, headers: {}, body: o && JSON.stringify(o) });
  sql("insert into imoveis(codigo,status,dados) values('RASC1','rascunho','{}'); insert into imoveis_privado(codigo,endereco) values('RASC1','{\"rua\":\"Rua Oculta\"}')");
  const dela = sql(`update leads set responsavel='${cid}' where nome='Ana Nova' returning id`).split('\n')[0], outra = sql("select id from leads where nome='Davi' limit 1");
  assert.deepEqual(await ler('imoveis_privado'), []); assert.deepEqual((await ler('imoveis')).map((x) => x.codigo), ['412651']); assert.deepEqual((await ler('config')).map((x) => x.chave).filter((x) => x !== 'empresa'), []);
  const ends = JSON.stringify(await (await cr('rpc/enderecos_equipe', { method: 'POST', body: '{}' })).json()); assert.ok(ends.includes('Rua Secreta') && !/Oculta|Sigiloso|comissao/.test(ends)); assert.deepEqual(await (await cr('rpc/lista_equipe', { method: 'POST', body: '{}' })).json(), []);
  assert.deepEqual((await ler('leads')).map((x) => String(x.id)), [dela]); assert.ok((await ler('lead_eventos')).every((x) => String(x.lead_id) === dela));
  assert.equal((await mudar(`leads?id=eq.${dela}`, 'PATCH', { termometro: 'frio' })).status, 204); assert.ok((await mudar(`leads?id=eq.${dela}`, 'PATCH', { responsavel: membro })).status >= 400);
  await mudar(`leads?id=eq.${outra}`, 'PATCH', { termometro: 'frio' }); assert.notEqual(sql(`select termometro from leads where id=${outra}`), 'frio'); await mudar(`leads?id=eq.${dela}`, 'DELETE'); assert.equal(sql(`select count(*) from leads where id=${dela}`), '1');
  assert.ok((await mudar('lead_eventos', 'POST', { lead_id: Number(outra), tipo: 'followup' })).status >= 400); assert.ok((await mudar('lead_eventos', 'POST', { lead_id: Number(dela), tipo: 'followup', texto: 'x' })).ok);
  const alheios = sql(`select count(*) from lead_eventos where autor is distinct from '${cid}'`); await mudar('lead_eventos?id=gt.0', 'DELETE'); assert.equal(sql(`select count(*) from lead_eventos where autor is distinct from '${cid}'`), alheios);
  await mudar('imoveis?codigo=eq.412651', 'PATCH', { status: 'inativo' }); await mudar('imoveis?codigo=eq.412651', 'DELETE'); assert.equal(sql("select status from imoveis where codigo='412651'"), 'ativo');
  assert.ok((await mudar('rpc/salvar_imovel', 'POST', { p_imovel: { codigo: 'X9', status: 'ativo', negocio: 'venda' } })).status >= 400); assert.ok((await mudar('lead_eventos', 'POST', { lead_id: Number(dela), tipo: 'passagem', texto: 'x' })).status >= 400); assert.ok((await mudar('config', 'POST', { chave: 'x', valor: {} })).status >= 400); assert.ok((await mudar(`equipe?user_id=eq.${cid}`, 'PATCH', { papel: 'admin' })).status >= 400);
  for (const [f, a] of [['incluir_na_equipe', { p_id: intruso, p_nome: 'x', p_papel: 'corretor' }], ['mudar_corretor', { p_id: cid, p_nome: 'x', p_ativo: true }]]) assert.ok((await mudar('rpc/' + f, 'POST', a)).status >= 400);
  const como = (u, q) => sql(`begin; insert into storage.objects(bucket_id,name,owner_id) values('originais','o','outro'),('fotos','f','outro'); set local role authenticated; set local request.jwt.claims='{"sub":"${u}"}'; ${q}; rollback`);
  assert.equal(como(cid, "insert into storage.objects(bucket_id,name) values('originais','meu'); delete from storage.objects where name in ('o','f'); select string_agg(name, ',' order by name) from storage.objects"), 'f,meu'); assert.throws(() => como(cid, "insert into storage.objects(bucket_id,name,owner_id) values('fotos','x','outro')"));
  // Imóvel do corretor: só rascunho, só dele, sem liberar nem pegar código alheio
  const salvarC = (o, base = null, forcar = false) => mudar('rpc/salvar_imovel', 'POST', { p_imovel: { codigo: 'COR1', status: 'rascunho', negocio: 'venda', captacao: { comissao: 5 }, proprietario: { nome: 'Dono Meu' }, ...o }, p_base: base, p_forcar: forcar });
  assert.ok((await salvarC({})).ok); assert.equal(sql("select criado_por from imoveis where codigo='COR1'"), cid); assert.equal((await ler('imoveis_privado'))[0].proprietario.nome, 'Dono Meu'); assert.ok((await salvarC({ status: 'ativo' }, null, true)).status >= 400); assert.match(await (await salvarC({ codigo: 'RASC1' })).text(), /conflito/); assert.ok((await salvarC({ codigo: 'RASC1' }, null, true)).status >= 400); assert.ok((await salvarC({ codigo: '412651' }, null, true)).status >= 400);
  sql("update imoveis set status='ativo' where codigo='COR1'"); assert.ok((await salvarC({}, null, true)).status >= 400); await mudar('imoveis?codigo=eq.COR1', 'DELETE'); assert.equal(sql("select status from imoveis where codigo='COR1'"), 'ativo'); sql("delete from imoveis where codigo='COR1'");
  assert.equal(sql(`begin; insert into storage.objects(bucket_id,name) values('originais','o'),('fotos','f'); set local role authenticated; set local request.jwt.claims='{"sub":"${cid}"}'; select string_agg(name, ',') from storage.objects; rollback`), 'f'); sql("delete from imoveis where codigo='RASC1'"); passou('corretor no banco: só os atendimentos dele; sem proprietário e comissão alheios, liberação, fotos de outros ou configurações');

  // Corretor na tela
  const cx = await nav.newContext({ viewport: { width: 1366, height: 900 } }); const c = await cx.newPage(); c.setDefaultTimeout(15000); c.on('pageerror', (e) => erros.push('corretor: ' + e.message)); const login = async (s) => { await c.fill('[name=email]', 'um@teste.com'); await c.fill('[name=senha]', s); await c.click('#entrar button'); };
  await c.goto(SITE + '/painel/'); await login(s1); await c.getByText('Suas vendas fechadas').waitFor(); assert.deepEqual((await c.locator('#nav a span').allTextContents()).filter((x) => !/^\d*$/.test(x)), ['Dashboard', 'Todos os imóveis', 'Imóveis', 'Novo imóvel', 'Quadro', 'Atendimentos', 'Novo contato'].filter((x) => x)); assert.ok(!/comissão/i.test(await c.innerText('#vista'))); assert.equal(await c.locator('#d-foco').count(), 0); await foto(c, 'corretor-inicio');
  await c.goto(SITE + '/painel/#/config'); await c.waitForURL('**/#/inicio'); await c.goto(SITE + '/painel/#/imovel/412651'); await c.getByText('Uso interno, para as visitas').waitFor(); const ficha = await c.innerText('#vista'); assert.ok(ficha.includes('Rua Secreta') && !/Sigiloso|comissão|Captado/i.test(ficha)); await foto(c, 'corretor-imovel');
  await c.click('[data-arte]'); await c.locator('[data-baixar]:enabled').waitFor(); await c.click('#janela-arte [data-fechar]');
  await c.goto(SITE + '/painel/#/contatos'); await c.click('#novo-lead'); await c.fill('#janela-lead [name=nome]', 'Cliente Do Corretor'); await c.fill('#janela-lead [name=telefone]', '21955554444'); await c.click('#janela-lead form .btn--vinho'); await c.getByText('Atendimento cadastrado').waitFor(); assert.equal(sql("select responsavel from leads where nome='Cliente Do Corretor'"), cid);
  // Administrador distribui; corretor recebe, move no quadro, cadastra contato da carteira e imóvel
  await p.goto(SITE + '/painel/#/distribuir'); const it = p.locator('.dist__item', { hasText: 'Davi' }).first(); await it.locator('select').selectOption(cid); await foto(p, 'distribuir'); await it.locator('[data-passar]').click(); await p.getByText('Davi agora está com Corretor Um').waitFor(); assert.equal(sql(`select texto from lead_eventos where lead_id=${outra} and tipo='passagem'`), 'Corretor Um');
  await c.click('#atualizar'); const cd = c.locator('.kcard', { hasText: 'Davi' }); await cd.waitFor(); await cd.locator('[data-mover]').selectOption('proposta'); await c.getByText('Davi: Proposta').waitFor(); assert.equal(sql(`select situacao from leads where id=${outra}`), 'proposta'); await cd.locator('[data-abrir]').click(); await c.click('#janela-lead [data-aba=historico]'); await c.getByText('Passado para Corretor Um').waitFor(); await c.click('#janela-lead [data-fechar]');
  await c.goto(SITE + '/painel/#/clientes'); await c.fill('#novo-contato [name=nome]', 'Da Carteira'); await c.fill('#novo-contato [name=telefone]', '21944443333'); assert.equal(await c.locator('#novo-contato [name=responsavel]').count(), 0); await c.click('#novo-contato button'); await c.getByText('Contato adicionado').waitFor(); assert.equal(sql("select situacao||(dados->>'canal')||(responsavel='" + cid + "') from leads where nome='Da Carteira'"), 'novoCarteira própriatrue'); await foto(c, 'novo-contato');
  await c.goto(SITE + '/painel/#/novo'); await c.locator('.cad').waitFor(); await c.locator('[name=categoria]').first().check({ force: true }); await c.locator('#tipos input').first().check({ force: true }); await c.locator('[name=negocio][value=venda]').check({ force: true }); await c.click('.passo[data-ir="5"]'); await c.getByText('O imóvel fica como rascunho até').waitFor(); assert.ok(!(await c.locator('#f-status').isVisible())); await c.fill('#f-titulo', 'Casa do corretor'); await foto(c, 'corretor-cadastro'); await c.click('#salvar'); await c.getByText('Um administrador vai conferir e liberar').waitFor(); const cod = sql("select codigo from imoveis where dados->>'titulo'='Casa do corretor'"); assert.equal(sql(`select status||criado_por from imoveis where codigo='${cod}'`), 'rascunho' + cid); assert.equal(sql(`select captacao->>'captador' from imoveis_privado where codigo='${cod}'`), 'Corretor Um');
  await p.goto(SITE + '/painel/#/imoveis'); await p.reload(); await p.locator('#liberar a', { hasText: cod + ', por Corretor Um' }).click(); await p.click('.passo[data-ir="5"]'); await p.locator('#f-status').waitFor(); await p.goto(SITE + '/painel/#/imoveis'); await foto(p, 'liberar'); sql(`delete from imoveis where codigo='${cod}'`); passou('distribuir: administrador passa, corretor recebe, move, cadastra contato e imóvel para conferência'); await p.goto(SITE + '/painel/#/equipe'); await p.locator('.eq__item').first().waitFor();
  await c.goto(SITE + '/painel/#/conta'); await c.fill('[name=a]', 'senha-nova-1'); await c.fill('[name=b]', 'senha-nova-1'); await c.click('#trocar-senha button'); await c.getByText('Senha trocada').waitFor(); assert.equal(senhas.get('um@teste.com'), 'senha-nova-1');
  await p.locator('.eq__item', { hasText: 'Corretor Um' }).locator('[data-senha]').click(); await p.locator('#janela-senha pre').waitFor(); assert.ok((await p.innerText('#janela-senha pre')).includes(senhas.get('um@teste.com')) && senhas.get('um@teste.com') !== 'senha-nova-1'); await p.click('#janela-senha [data-fechar]');
  await p.locator('.eq__item', { hasText: 'Corretor Um' }).locator('[data-ativo]').click(); await p.getByText('Sem acesso').waitFor(); await c.reload(); await c.getByText('Acesso ainda não liberado').waitFor(); assert.deepEqual(await ler('leads'), []); await cx.close(); passou('corretor na tela: menu curto, imóvel só para consulta, atendimento próprio, senha e corte de acesso');
  sql("update imoveis set status='vendido'"); assert.match(await gerarA(), /0 imóveis no site, 0/); assert.ok(!existsSync(path.join(raiz, 'dist/imovel'))); passou('vendido sai do site e dos portais');
  assert.deepEqual(erros, []); passou('nenhum erro de página');
} finally { await nav?.close(); filhos.forEach((f) => f.kill()); portal.close(); portal.closeAllConnections(); }
