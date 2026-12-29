# Como colocar no ar

O código está pronto para ligar. Faltam as contas, que são criadas por vocês. Confiram na hora se o plano escolhido é o gratuito.

## 1. Banco (Supabase)
> **Situação em 29/12/2026:** projeto `vertente` criado (São Paulo, plano gratuito) e todos os passos feitos. **Não rode de novo os arquivos numerados de `supabase/`.** Para incluir mais alguém, use **Equipe**, no painel.
>
> `SUPABASE_URL` = `https://rbhlhngoczgakuosktjd.supabase.co`
>
> `SUPABASE_ANON_KEY` = `sb_publishable_xgqTtXA3B15NieeAus3m1w_88tVBuaD` (chave pública)
>
> O Supabase mostra alertas "Security Definer" para `imoveis_publicos`, `config_publica`, `registrar_lead` e `e_da_equipe`. São intencionais: é por eles que o site lê só o que é público e envia contatos.

1. Crie um projeto novo (região São Paulo).
2. Em **SQL Editor**, cole e rode `supabase/01-estrutura.sql` , `supabase/03-atendimentos.sql`, `supabase/04-ficha-atendimento.sql` e, depois do passo 5, `supabase/05-perfis.sql`, `supabase/06-distribuir-e-cadastro.sql` e `supabase/07-ficha-imovel.sql`. Publique também a função `supabase/functions/equipe` (sem verificação automática de JWT: ela mesma confere quem pede).
3. Em **Authentication**, desligue o cadastro aberto de novos usuários.
4. Em **Authentication > Users**, crie o login do primeiro administrador. Os outros são criados em **Equipe**, no painel.
5. No **SQL Editor**, rode `supabase/02-primeiro-usuario.sql`, trocando o e-mail e o nome. Sem isso a pessoa entra, mas não vê nada.
6. Anote o endereço do projeto e a chave **pública** (anon ou publishable). Nunca use a chave `service_role` ou `secret`.

## 2. Hospedagem (Cloudflare Workers)
1. O projeto `vertente-imoveis` está ligado a este repositório: cada envio ao ramo `main` publica o site.
2. A configuração está em `wrangler.jsonc`, e o banco usado, em `banco-publico.json` (só dados públicos). Não é preciso cadastrar variáveis.
3. Em **Settings > Builds > Deploy Hooks**, crie um link para o ramo `main`. Ele vai nas Configurações do painel. **Não coloque esse link no repositório.**
4. Só no fim, aponte o domínio vertenteimoveis.com.br.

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
