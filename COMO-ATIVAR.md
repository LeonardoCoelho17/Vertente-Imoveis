# Como colocar no ar

O código está pronto para ligar. Faltam as contas, que são criadas por vocês. Confiram na hora se o plano escolhido é o gratuito.

## 1. Banco (Supabase)
> **Situação em 29/12/2026:** projeto `vertente` criado (São Paulo, plano gratuito) e todos os passos feitos. **Não rode `01-estrutura.sql` de novo.** Para incluir mais alguém, repita os passos 4 e 5.
>
> `SUPABASE_URL` = `https://rbhlhngoczgakuosktjd.supabase.co`
>
> `SUPABASE_ANON_KEY` = `sb_publishable_xgqTtXA3B15NieeAus3m1w_88tVBuaD` (chave pública)
>
> O Supabase mostra alertas "Security Definer" para `imoveis_publicos`, `config_publica`, `registrar_lead` e `e_da_equipe`. São intencionais: é por eles que o site lê só o que é público e envia contatos.

1. Crie um projeto novo (região São Paulo).
2. Em **SQL Editor**, cole e rode `supabase/01-estrutura.sql`.
3. Em **Authentication**, desligue o cadastro aberto de novos usuários.
4. Em **Authentication > Users**, crie um login para cada pessoa.
5. No **SQL Editor**, rode `supabase/02-primeiro-usuario.sql`, trocando o e-mail e o nome. Sem isso a pessoa entra, mas não vê nada.
6. Anote o endereço do projeto e a chave **pública** (anon ou publishable). Nunca use a chave `service_role` ou `secret`.

## 2. Hospedagem (Cloudflare Pages)
1. Coloque este projeto num repositório **privado** do GitHub.
2. Na Cloudflare, crie um projeto Pages ligado a ele. Comando: `npm run build`. Pasta: `dist`.
3. Em variáveis de ambiente, preencha `SUPABASE_URL` e `SUPABASE_ANON_KEY`. Sem elas o site sai em modo de teste, com imóveis de exemplo.
4. Crie um **Deploy hook** e copie o link.
5. Só no fim, aponte o domínio vertenteimoveis.com.br.

## 3. Painel (`/painel/`)
1. Em **Configurações**, preencha contatos, CRECI e o link de publicação.
2. Clique em **Trazer o imóvel 412651**, confirme bairro e IPTU e mude o status para Ativo.
3. Clique em **Publicar**.

## Antes de divulgar
- Revisar a Política de privacidade (`site/privacidade.html`), que é uma minuta com campos entre colchetes.
- Trocar a logo pela original em `site/img/`.
- Criar as páginas "Lançamentos" e "Sobre", ou tirar os links do menu.
- Pedir ao Canal Pro para validar `/feeds/grupo-olx-vrsync.xml`.

## Para quem for mexer no código
- `npm install` e `npm run dev`: abre em http://localhost:8080, em modo de teste.
- `site/`: páginas. `painel/`: painel. `comum/`: regras usadas pelos dois. `scripts/gerar.mjs`: monta `dist/`.
- `painel-prototipo/`: referência original, não é usada.
- `testes/completo.mjs`: teste de ponta a ponta com PostgreSQL e PostgREST locais; login e arquivos são imitados.
