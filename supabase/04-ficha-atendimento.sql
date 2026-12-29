-- Ficha do atendimento: responsável, objetivo, termômetro, próximo passo e histórico.
alter table public.leads
  add column objetivo text not null default '' check (objetivo in ('', 'comprar', 'alugar', 'investir', 'vender')),
  add column termometro text not null default '' check (termometro in ('', 'frio', 'morno', 'quente')),
  add column responsavel uuid references public.equipe (user_id) on delete set null,
  add column outros_imoveis text[] not null default '{}',
  add column proximo_em date;
grant update (nome, telefone, email, objetivo, termometro, responsavel, outros_imoveis, proximo_em) on public.leads to authenticated;

create table public.lead_eventos (
  id bigint generated always as identity primary key,
  lead_id bigint not null references public.leads (id) on delete cascade,
  criado_em timestamptz not null default now(),
  autor uuid default auth.uid() references public.equipe (user_id) on delete set null,
  tipo text not null check (tipo in ('etapa', 'followup', 'visita', 'proposta', 'perda')),
  texto text not null default '' check (length(texto) <= 4000),
  canal text not null default '',
  imovel_codigo text not null default '',
  quando timestamptz,
  valor numeric check (valor is null or valor > 0),
  situacao text not null default '' check (situacao in ('', 'agendada', 'realizada', 'cancelada', 'enviada', 'aceita', 'recusada'))
);
create index lead_eventos_lead on public.lead_eventos (lead_id, criado_em desc);
alter table public.lead_eventos enable row level security;
revoke all on public.lead_eventos from anon, authenticated;
grant select, delete on public.lead_eventos to authenticated;
-- autor e data são sempre os do banco: ninguém registra em nome de outra pessoa.
grant insert (lead_id, tipo, texto, canal, imovel_codigo, quando, valor, situacao) on public.lead_eventos to authenticated;
grant update (situacao) on public.lead_eventos to authenticated;
create policy equipe_eventos_le on public.lead_eventos for select to authenticated using ((select public.e_da_equipe()));
create policy equipe_eventos_grava on public.lead_eventos for insert to authenticated with check ((select public.e_da_equipe()) and tipo <> 'etapa');
create policy equipe_eventos_muda on public.lead_eventos for update to authenticated
  using ((select public.e_da_equipe()) and tipo in ('visita', 'proposta')) with check ((select public.e_da_equipe()));
create policy equipe_eventos_apaga on public.lead_eventos for delete to authenticated using ((select public.e_da_equipe()) and tipo <> 'etapa');

-- Mudança de etapa entra sozinha no histórico; qualquer registro conta como movimentação.
create function public.historico_lead() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'leads' then
    insert into public.lead_eventos (lead_id, tipo, texto, autor)
    values (new.id, 'etapa', old.situacao || '>' || new.situacao, (select user_id from public.equipe where user_id = auth.uid()));
  else
    update public.leads set movido_em = now() where id = new.lead_id;
  end if;
  return null;
end $$;
revoke execute on function public.historico_lead() from public, anon, authenticated;
create trigger leads_etapa after update on public.leads for each row
  when (old.situacao is distinct from new.situacao) execute function public.historico_lead();
create trigger eventos_movimento after insert on public.lead_eventos for each row execute function public.historico_lead();
