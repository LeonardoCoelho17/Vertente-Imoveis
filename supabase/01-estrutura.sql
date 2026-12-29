-- Vertente Imóveis — estrutura do banco (Supabase / PostgreSQL)
-- Rodar uma vez no SQL Editor de um projeto novo.
--
-- Regra central: visitante do site não lê nenhuma tabela. Ele só enxerga
--   * a view imoveis_publicos (imóveis ativos, sem dado de proprietário, com endereço mascarado)
--   * a view config_publica (contatos da empresa)
-- e só escreve pela função registrar_lead.

create table public.equipe (
  user_id uuid primary key references auth.users (id) on delete cascade,
  nome text not null default '',
  criado_em timestamptz not null default now()
);

create table public.imoveis (
  codigo text primary key check (codigo ~ '^[A-Z0-9][A-Z0-9_-]{0,19}$'),
  status text not null default 'rascunho'
    check (status in ('rascunho', 'ativo', 'reservado', 'vendido', 'alugado', 'inativo')),
  negocio text not null default 'venda' check (negocio in ('venda', 'locacao', 'ambos')),
  no_site boolean not null default true,
  nos_portais boolean not null default false,
  dados jsonb not null default '{}',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default clock_timestamp()
);

-- Endereço completo, proprietário e captação ficam em tabela separada.
create table public.imoveis_privado (
  codigo text primary key references public.imoveis (codigo) on delete cascade,
  endereco jsonb not null default '{}',
  proprietario jsonb not null default '{}',
  captacao jsonb not null default '{}'
);

create table public.leads (
  id bigint generated always as identity primary key,
  criado_em timestamptz not null default now(),
  origem text not null check (origem in ('visita', 'contato', 'anuncie')),
  nome text not null,
  telefone text not null,
  email text not null default '',
  imovel_codigo text not null default '',
  dados jsonb not null default '{}',
  consentimento_em timestamptz not null default now(),
  situacao text not null default 'novo' check (situacao in ('novo', 'atendimento', 'concluido', 'descartado')),
  anotacoes text not null default ''
);
create index leads_recentes on public.leads (criado_em desc);
create index leads_telefone on public.leads (telefone, criado_em);

create table public.config (
  chave text primary key,
  valor jsonb not null default '{}'
);

-- ------------------------------------------------------------ permissões
-- Ter login não basta: a pessoa precisa estar na tabela equipe.
create function public.e_da_equipe() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipe where user_id = auth.uid());
$$;

alter table public.equipe enable row level security;
alter table public.imoveis enable row level security;
alter table public.imoveis_privado enable row level security;
alter table public.leads enable row level security;
alter table public.config enable row level security;

revoke all on public.equipe, public.imoveis, public.imoveis_privado, public.leads, public.config from anon, authenticated;
grant select on public.equipe to authenticated;
grant select, insert, update, delete on public.imoveis, public.imoveis_privado, public.config to authenticated;
grant select, delete on public.leads to authenticated;
grant update (situacao, anotacoes) on public.leads to authenticated;

create policy equipe_ve_equipe on public.equipe for select to authenticated using ((select public.e_da_equipe()));
create policy equipe_imoveis on public.imoveis for all to authenticated
  using ((select public.e_da_equipe())) with check ((select public.e_da_equipe()));
create policy equipe_privado on public.imoveis_privado for all to authenticated
  using ((select public.e_da_equipe())) with check ((select public.e_da_equipe()));
create policy equipe_leads on public.leads for all to authenticated
  using ((select public.e_da_equipe())) with check ((select public.e_da_equipe()));
create policy equipe_config on public.config for all to authenticated
  using ((select public.e_da_equipe())) with check ((select public.e_da_equipe()));

-- ------------------------------------------------------------ salvar imóvel
-- Grava as duas tabelas juntas e recusa se outra pessoa salvou antes (p_base diferente).
create function public.salvar_imovel(p_imovel jsonb, p_base timestamptz default null, p_forcar boolean default false)
returns timestamptz language plpgsql security invoker set search_path = '' as $$
declare
  v_codigo text := p_imovel ->> 'codigo';
  v_atual timestamptz;
  v_novo timestamptz := clock_timestamp();
begin
  if not public.e_da_equipe() then raise exception 'sem_permissao' using errcode = '42501'; end if;
  select atualizado_em into v_atual from public.imoveis where codigo = v_codigo for update;
  if not p_forcar and v_atual is distinct from p_base then
    raise exception 'conflito' using errcode = 'P0001';
  end if;
  insert into public.imoveis (codigo, status, negocio, no_site, nos_portais, dados, atualizado_em)
  values (v_codigo, p_imovel ->> 'status', p_imovel ->> 'negocio',
    coalesce((p_imovel #>> '{publicar,site}')::boolean, false),
    coalesce((p_imovel #>> '{publicar,portais}')::boolean, false),
    p_imovel - array['endereco', 'proprietario', 'captacao', 'criadoEm', 'atualizadoEm'], v_novo)
  on conflict (codigo) do update set status = excluded.status, negocio = excluded.negocio,
    no_site = excluded.no_site, nos_portais = excluded.nos_portais,
    dados = excluded.dados, atualizado_em = excluded.atualizado_em;
  insert into public.imoveis_privado (codigo, endereco, proprietario, captacao)
  values (v_codigo, coalesce(p_imovel -> 'endereco', '{}'), coalesce(p_imovel -> 'proprietario', '{}'), coalesce(p_imovel -> 'captacao', '{}'))
  on conflict (codigo) do update set endereco = excluded.endereco,
    proprietario = excluded.proprietario, captacao = excluded.captacao;
  return v_novo;
end $$;

-- ------------------------------------------------------------ o que o público enxerga
-- Lista fechada de campos: um campo novo no cadastro NÃO aparece aqui sozinho.
create view public.imoveis_publicos as
select
  i.codigo, i.status, i.negocio, i.no_site, i.nos_portais, i.atualizado_em,
  (select coalesce(jsonb_object_agg(d.key, d.value), '{}') from jsonb_each(i.dados) d
    where d.key in ('tipo', 'titulo', 'descricao', 'bairro', 'preco', 'precoLocacao', 'condominio', 'iptu', 'iptuPeriodo',
      'area', 'areaTotal', 'quartos', 'suites', 'banheiros', 'vagas', 'vagasCobertas', 'anoConstrucao', 'posicaoSol',
      'documentacao', 'situacao', 'caracteristicas', 'outras', 'video', 'selo', 'destaque'))
  || jsonb_build_object(
    'tipoAnuncio', i.dados #>> '{publicar,tipoAnuncio}',
    'emCondominio', coalesce(p.endereco ->> 'condominioNome', '') <> '',
    -- só fotos com marca d'água; o caminho do original não sai
    'fotos', (select coalesce(jsonb_agg(jsonb_build_object('grande', f.value ->> 'marcada', 'pequena', f.value ->> 'pequena',
        'legenda', f.value ->> 'legenda') order by f.ordinality), '[]')
      from jsonb_array_elements(coalesce(i.dados -> 'fotos', '[]')) with ordinality f
      where coalesce(f.value ->> 'marcada', '') <> ''),
    'endereco', jsonb_strip_nulls(jsonb_build_object(
      'exibir', coalesce(p.endereco ->> 'exibir', 'bairro'),
      'cidade', p.endereco ->> 'cidade', 'uf', p.endereco ->> 'uf',
      'cep', case when i.nos_portais then p.endereco ->> 'cep' end,
      'rua', case when p.endereco ->> 'exibir' in ('rua', 'completo') then p.endereco ->> 'rua' end,
      'numero', case when p.endereco ->> 'exibir' = 'completo' then p.endereco ->> 'numero' end,
      'complemento', case when p.endereco ->> 'exibir' = 'completo' then p.endereco ->> 'complemento' end))
  ) as dados
from public.imoveis i left join public.imoveis_privado p using (codigo)
where i.status = 'ativo' and (i.no_site or i.nos_portais);

create view public.config_publica as
select (select coalesce(jsonb_object_agg(c.key, c.value), '{}') from jsonb_each(valor) c
  where c.key in ('empresa', 'creci', 'email', 'telefone', 'dominio', 'contato', 'endereco', 'horario')) as valor
from public.config where chave = 'empresa';

revoke all on public.imoveis_publicos, public.config_publica from anon, authenticated;
grant select on public.imoveis_publicos, public.config_publica to anon, authenticated;

-- ------------------------------------------------------------ contatos vindos do site
create function public.registrar_lead(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_nome text := left(trim(coalesce(p ->> 'nome', '')), 120);
  v_tel text := left(regexp_replace(coalesce(p ->> 'telefone', ''), '\D', '', 'g'), 13);
begin
  if coalesce(p ->> 'site', '') <> '' then return; end if; -- campo-armadilha preenchido: robô
  if v_nome = '' or length(v_tel) < 10 then raise exception 'dados_incompletos'; end if;
  if coalesce(p ->> 'consentimento', '') <> 'true' then raise exception 'sem_consentimento'; end if;
  if pg_column_size(p) > 12000 then raise exception 'grande_demais'; end if;
  if (select count(*) from public.leads where telefone = v_tel and criado_em > now() - interval '10 minutes') >= 5 then
    raise exception 'muitos_envios';
  end if;
  insert into public.leads (origem, nome, telefone, email, imovel_codigo, dados)
  values (p ->> 'origem', v_nome, v_tel, left(coalesce(p ->> 'email', ''), 160), left(coalesce(p ->> 'imovel', ''), 20),
    case when jsonb_typeof(p -> 'dados') = 'object' then p -> 'dados' else '{}' end);
end $$;

revoke execute on function public.e_da_equipe(), public.salvar_imovel(jsonb, timestamptz, boolean), public.registrar_lead(jsonb) from public, anon, authenticated;
grant execute on function public.e_da_equipe(), public.salvar_imovel(jsonb, timestamptz, boolean) to authenticated;
grant execute on function public.registrar_lead(jsonb) to anon, authenticated;

-- ------------------------------------------------------------ fotos
-- fotos: com marca d'água, públicas. originais: sem marca, só a equipe.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('fotos', 'fotos', true, 6291456, array['image/jpeg', 'image/png', 'image/webp']),
  ('originais', 'originais', false, 6291456, array['image/jpeg']);
create policy equipe_fotos on storage.objects for all to authenticated
  using (bucket_id in ('fotos', 'originais') and (select public.e_da_equipe()))
  with check (bucket_id in ('fotos', 'originais') and (select public.e_da_equipe()));
