-- Corretor cadastra imóvel (sempre rascunho; administrador libera), passagem de atendimento registrada e contato de carteira.
alter table public.imoveis add column criado_por uuid default auth.uid() references public.equipe (user_id) on delete set null;

-- Imóvel do próprio corretor. Para alterar, só enquanto é rascunho.
create function public.meu_imovel(p_codigo text, p_alterar boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.e_da_equipe() and exists (select 1 from public.imoveis
    where codigo = p_codigo and criado_por = auth.uid() and (not p_alterar or status = 'rascunho'));
$$;
create policy corretor_ve_proprios on public.imoveis for select to authenticated
  using ((select public.e_da_equipe()) and criado_por = (select auth.uid()));
create policy corretor_cadastra on public.imoveis for insert to authenticated
  with check ((select public.e_da_equipe()) and criado_por = (select auth.uid()) and status = 'rascunho');
create policy corretor_altera on public.imoveis for update to authenticated
  using ((select public.e_da_equipe()) and criado_por = (select auth.uid()) and status = 'rascunho')
  with check ((select public.e_da_equipe()) and criado_por = (select auth.uid()) and status = 'rascunho');
create policy corretor_privado_ve on public.imoveis_privado for select to authenticated using (public.meu_imovel(codigo, false));
create policy corretor_privado_cria on public.imoveis_privado for insert to authenticated with check (public.meu_imovel(codigo, true));
create policy corretor_privado_altera on public.imoveis_privado for update to authenticated
  using (public.meu_imovel(codigo, true)) with check (public.meu_imovel(codigo, true));

-- Só os códigos, para o corretor não repetir o de um imóvel que ele não enxerga.
create function public.codigos_em_uso() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(codigo), '{}') from public.imoveis where public.e_da_equipe();
$$;

create or replace function public.salvar_imovel(p_imovel jsonb, p_base timestamptz default null, p_forcar boolean default false)
returns timestamptz language plpgsql security invoker set search_path = '' as $$
declare
  v_codigo text := p_imovel ->> 'codigo';
  v_atual timestamptz;
  v_novo timestamptz := clock_timestamp();
begin
  if not public.e_da_equipe() then raise exception 'sem_permissao' using errcode = '42501'; end if;
  select atualizado_em into v_atual from public.imoveis where codigo = v_codigo for update;
  if not p_forcar and (v_atual is distinct from p_base or (v_atual is null and v_codigo = any (public.codigos_em_uso()))) then
    raise exception 'conflito' using errcode = 'P0001';
  end if;
  insert into public.imoveis (codigo, status, negocio, no_site, nos_portais, dados, atualizado_em)
  values (v_codigo, p_imovel ->> 'status', p_imovel ->> 'negocio',
    coalesce((p_imovel #>> '{publicar,site}')::boolean, false),
    coalesce((p_imovel #>> '{publicar,portais}')::boolean, false),
    p_imovel - array['endereco', 'proprietario', 'captacao', 'criadoEm', 'atualizadoEm', 'criadoPor'], v_novo)
  on conflict (codigo) do update set status = excluded.status, negocio = excluded.negocio,
    no_site = excluded.no_site, nos_portais = excluded.nos_portais,
    dados = excluded.dados, atualizado_em = excluded.atualizado_em;
  insert into public.imoveis_privado (codigo, endereco, proprietario, captacao)
  values (v_codigo, coalesce(p_imovel -> 'endereco', '{}'), coalesce(p_imovel -> 'proprietario', '{}'), coalesce(p_imovel -> 'captacao', '{}'))
  on conflict (codigo) do update set endereco = excluded.endereco,
    proprietario = excluded.proprietario, captacao = excluded.captacao;
  return v_novo;
end $$;

-- Fotos: o corretor envia, e só alcança as que ele mesmo enviou.
create policy corretor_envia_fotos on storage.objects for insert to authenticated
  with check (bucket_id in ('fotos', 'originais') and owner_id = (select auth.uid())::text and (select public.e_da_equipe()));
create policy corretor_ve_originais on storage.objects for select to authenticated
  using (bucket_id = 'originais' and owner_id = (select auth.uid())::text and (select public.e_da_equipe()));
create policy corretor_apaga_fotos on storage.objects for delete to authenticated
  using (bucket_id in ('fotos', 'originais') and owner_id = (select auth.uid())::text and (select public.e_da_equipe()));

-- ------------------------------------------------------------ passar atendimento
grant insert (responsavel) on public.leads to authenticated;
alter table public.lead_eventos drop constraint lead_eventos_tipo_check;
alter table public.lead_eventos add constraint lead_eventos_tipo_check check (tipo in ('etapa', 'followup', 'visita', 'proposta', 'perda', 'passagem'));
drop policy eventos_grava on public.lead_eventos;
create policy eventos_grava on public.lead_eventos for insert to authenticated with check (tipo not in ('etapa', 'passagem') and public.meu_lead(lead_id));
drop policy eventos_apaga on public.lead_eventos;
create policy eventos_apaga on public.lead_eventos for delete to authenticated
  using (tipo not in ('etapa', 'passagem') and public.meu_lead(lead_id) and (autor = (select auth.uid()) or (select public.e_admin())));
-- Fica no histórico quem recebeu, e a contagem de dias parados recomeça.
create function public.historico_passagem() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.lead_eventos (lead_id, tipo, texto, autor)
  select new.id, 'passagem', e.nome, (select user_id from public.equipe where user_id = auth.uid()) from public.equipe e where e.user_id = new.responsavel;
  return null;
end $$;
create trigger leads_passagem after update on public.leads for each row
  when (new.responsavel is not null and old.responsavel is distinct from new.responsavel) execute function public.historico_passagem();

revoke execute on function public.meu_imovel(text, boolean), public.codigos_em_uso(), public.historico_passagem() from public, anon, authenticated;
grant execute on function public.meu_imovel(text, boolean), public.codigos_em_uso() to authenticated;
