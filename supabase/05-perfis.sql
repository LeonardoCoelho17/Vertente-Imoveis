-- Perfis: até 2 administradores (acesso total) e corretores (uso reduzido).
-- Corretor: vê imóveis já liberados, sem proprietário, captação nem comissão, e só os atendimentos dele.
alter table public.equipe
  add column papel text not null default 'corretor' check (papel in ('admin', 'corretor')),
  add column ativo boolean not null default true;
-- Quem já usava o painel continua com acesso total.
update public.equipe set papel = 'admin';

create or replace function public.e_da_equipe() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipe where user_id = auth.uid() and ativo);
$$;
create function public.meu_papel() returns text
language sql stable security definer set search_path = '' as $$
  select papel from public.equipe where user_id = auth.uid() and ativo;
$$;
create function public.e_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipe where user_id = auth.uid() and ativo and papel = 'admin');
$$;

-- ------------------------------------------------------------ imóveis, configurações e fotos
drop policy equipe_imoveis on public.imoveis;
create policy admin_imoveis on public.imoveis for all to authenticated
  using ((select public.e_admin())) with check ((select public.e_admin()));
create policy corretor_ve_imoveis on public.imoveis for select to authenticated
  using ((select public.e_da_equipe()) and status in ('ativo', 'reservado', 'vendido', 'alugado'));

drop policy equipe_privado on public.imoveis_privado;
create policy admin_privado on public.imoveis_privado for all to authenticated
  using ((select public.e_admin())) with check ((select public.e_admin()));
-- O corretor precisa do endereço para levar o cliente; proprietário e captação não saem daqui.
create function public.enderecos_equipe() returns table (codigo text, endereco jsonb)
language sql stable security definer set search_path = '' as $$
  select p.codigo, p.endereco from public.imoveis_privado p join public.imoveis i using (codigo)
  where public.e_da_equipe() and i.status in ('ativo', 'reservado', 'vendido', 'alugado');
$$;

drop policy equipe_config on public.config;
create policy admin_config on public.config for all to authenticated
  using ((select public.e_admin())) with check ((select public.e_admin()));
create policy corretor_ve_empresa on public.config for select to authenticated
  using ((select public.e_da_equipe()) and chave = 'empresa');

drop policy equipe_fotos on storage.objects;
create policy admin_fotos on storage.objects for all to authenticated
  using (bucket_id in ('fotos', 'originais') and (select public.e_admin()))
  with check (bucket_id in ('fotos', 'originais') and (select public.e_admin()));
create policy corretor_ve_fotos on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (select public.e_da_equipe()));

-- ------------------------------------------------------------ atendimentos
drop policy equipe_leads on public.leads;
create policy admin_leads on public.leads for all to authenticated
  using ((select public.e_admin())) with check ((select public.e_admin()));
create policy corretor_ve_leads on public.leads for select to authenticated
  using ((select public.e_da_equipe()) and responsavel = (select auth.uid()));
create policy corretor_cria_leads on public.leads for insert to authenticated
  with check ((select public.e_da_equipe()) and responsavel = (select auth.uid()));
create policy corretor_muda_leads on public.leads for update to authenticated
  using ((select public.e_da_equipe()) and responsavel = (select auth.uid()))
  with check ((select public.e_da_equipe()) and responsavel = (select auth.uid()));
-- O atendimento cadastrado pelo corretor já nasce com ele.
create function public.lead_do_corretor() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if public.meu_papel() = 'corretor' then new.responsavel := auth.uid(); end if;
  return new;
end $$;
create trigger leads_corretor before insert on public.leads for each row
  when (new.origem = 'manual') execute function public.lead_do_corretor();

create function public.meu_lead(p_lead bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.e_admin() or (public.e_da_equipe() and exists (select 1 from public.leads where id = p_lead and responsavel = auth.uid()));
$$;
drop policy equipe_eventos_le on public.lead_eventos;
drop policy equipe_eventos_grava on public.lead_eventos;
drop policy equipe_eventos_muda on public.lead_eventos;
drop policy equipe_eventos_apaga on public.lead_eventos;
create policy eventos_le on public.lead_eventos for select to authenticated using (public.meu_lead(lead_id));
create policy eventos_grava on public.lead_eventos for insert to authenticated with check (tipo <> 'etapa' and public.meu_lead(lead_id));
create policy eventos_muda on public.lead_eventos for update to authenticated
  using (tipo in ('visita', 'proposta') and public.meu_lead(lead_id)) with check (public.meu_lead(lead_id));
-- O corretor só apaga o que ele mesmo registrou.
create policy eventos_apaga on public.lead_eventos for delete to authenticated
  using (tipo <> 'etapa' and public.meu_lead(lead_id) and (autor = (select auth.uid()) or (select public.e_admin())));

-- ------------------------------------------------------------ cuidar da equipe (só administrador)
create function public.lista_equipe() returns table (user_id uuid, nome text, email text, papel text, ativo boolean)
language sql stable security definer set search_path = '' as $$
  select e.user_id, e.nome, u.email::text, e.papel, e.ativo from public.equipe e join auth.users u on u.id = e.user_id
  where public.e_admin() order by e.papel, e.nome;
$$;
-- Chamada pela função "equipe" logo depois de criar o login.
create function public.incluir_na_equipe(p_id uuid, p_nome text, p_papel text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.e_admin() then raise exception 'sem_permissao' using errcode = '42501'; end if;
  if trim(coalesce(p_nome, '')) = '' then raise exception 'dados_incompletos'; end if;
  perform pg_advisory_xact_lock(7201);
  if p_papel = 'admin' and (select count(*) from public.equipe where papel = 'admin') >= 2 then raise exception 'limite_admin'; end if;
  insert into public.equipe (user_id, nome, papel) values (p_id, left(trim(p_nome), 80), p_papel);
end $$;
-- Administrador não mexe em outro administrador por aqui.
create function public.mudar_corretor(p_id uuid, p_nome text, p_ativo boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.e_admin() then raise exception 'sem_permissao' using errcode = '42501'; end if;
  if trim(coalesce(p_nome, '')) = '' then raise exception 'dados_incompletos'; end if;
  update public.equipe set nome = left(trim(p_nome), 80), ativo = p_ativo where user_id = p_id and papel = 'corretor';
  if not found then raise exception 'sem_permissao' using errcode = '42501'; end if;
end $$;

revoke execute on function public.meu_papel(), public.e_admin(), public.enderecos_equipe(), public.lead_do_corretor(), public.meu_lead(bigint),
  public.lista_equipe(), public.incluir_na_equipe(uuid, text, text), public.mudar_corretor(uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.meu_papel(), public.e_admin(), public.enderecos_equipe(), public.meu_lead(bigint),
  public.lista_equipe(), public.incluir_na_equipe(uuid, text, text), public.mudar_corretor(uuid, text, boolean) to authenticated;
