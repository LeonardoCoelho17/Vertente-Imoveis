-- Ficha do imóvel: histórico de cadastro e alteração, e nome do captador para toda a equipe.
create table public.imovel_historico (
  id bigint generated always as identity primary key,
  codigo text not null references public.imoveis (codigo) on delete cascade,
  criado_em timestamptz not null default now(),
  autor uuid references public.equipe (user_id) on delete set null,
  tipo text not null check (tipo in ('cadastro', 'alteracao')),
  -- campo → [antes, depois] nos valores; nos demais, só que mudou. Proprietário e comissão nunca entram com conteúdo.
  campos jsonb not null default '{}'
);
create index imovel_historico_codigo on public.imovel_historico (codigo, id desc);
alter table public.imovel_historico enable row level security;
revoke all on public.imovel_historico from anon, authenticated;
grant select on public.imovel_historico to authenticated;
-- Quem enxerga o imóvel enxerga o histórico dele. Ninguém grava direto: só os gatilhos.
create policy equipe_ve_historico on public.imovel_historico for select to authenticated
  using ((select public.e_da_equipe()) and exists (select 1 from public.imoveis i where i.codigo = imovel_historico.codigo));

create function public.registrar_historico() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_campos jsonb := '{}'; v_autor uuid := (select user_id from public.equipe where user_id = auth.uid());
  v_ultimo public.imovel_historico; k text; a jsonb; b jsonb;
  v_vazios constant jsonb[] := array['null', '""', '[]', '{}', 'false']::jsonb[];
begin
  if tg_op = 'INSERT' then
    if tg_table_name = 'imoveis' then insert into public.imovel_historico (codigo, autor, tipo) values (new.codigo, v_autor, 'cadastro'); end if;
    return null;
  end if;
  if tg_table_name = 'imoveis' then
    if old.status <> new.status then v_campos := jsonb_build_object('status', jsonb_build_array(old.status, new.status)); end if;
    for k in select distinct jsonb_object_keys(old.dados || new.dados) loop
      continue when k in ('status', 'codigo', 'criadoPor');
      a := old.dados -> k; b := new.dados -> k;
      if a = any (v_vazios) then a := null; end if;
      if b = any (v_vazios) then b := null; end if;
      if a is distinct from b then
        v_campos := v_campos || jsonb_build_object(k, case when k in ('preco', 'precoLocacao', 'condominio', 'iptu') then jsonb_build_array(a, b) else 'true'::jsonb end);
      end if;
    end loop;
  else
    if old.endereco is distinct from new.endereco then v_campos := v_campos || '{"endereco":true}'; end if;
    if old.proprietario is distinct from new.proprietario then v_campos := v_campos || '{"proprietario":true}'; end if;
    if old.captacao is distinct from new.captacao then v_campos := v_campos || '{"captacao":true}'; end if;
  end if;
  if v_campos = '{}' then return null; end if;
  -- O cadastro salva a cada etapa: alterações seguidas da mesma pessoa viram uma linha só.
  select * into v_ultimo from public.imovel_historico where codigo = new.codigo order by id desc limit 1;
  if found and v_ultimo.autor is not distinct from v_autor and v_ultimo.criado_em > now() - interval '10 minutes' then
    if v_ultimo.tipo = 'cadastro' then return null; end if;
    select coalesce(jsonb_object_agg(c.key, case when jsonb_typeof(c.value) = 'array' and v_ultimo.campos ? c.key
      then jsonb_build_array(v_ultimo.campos -> c.key -> 0, c.value -> 1) else c.value end), '{}') into v_campos from jsonb_each(v_campos) c;
    update public.imovel_historico set campos = campos || v_campos where id = v_ultimo.id;
  else
    insert into public.imovel_historico (codigo, autor, tipo, campos) values (new.codigo, v_autor, 'alteracao', v_campos);
  end if;
  return null;
end $$;
create trigger imoveis_historico after insert or update on public.imoveis for each row execute function public.registrar_historico();
create trigger privado_historico after insert or update on public.imoveis_privado for each row execute function public.registrar_historico();

create function public.captadores_equipe() returns table (codigo text, captador text)
language sql stable security definer set search_path = '' as $$
  select p.codigo, p.captacao ->> 'captador' from public.imoveis_privado p join public.imoveis i using (codigo)
  where public.e_da_equipe() and i.status in ('ativo', 'reservado', 'vendido', 'alugado');
$$;
revoke execute on function public.registrar_historico(), public.captadores_equipe() from public, anon, authenticated;
grant execute on function public.captadores_equipe() to authenticated;
