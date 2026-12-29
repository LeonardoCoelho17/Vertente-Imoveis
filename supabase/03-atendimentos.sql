-- Atendimentos em kanban: novas etapas, cadastro pela equipe e data da última movimentação.
alter table public.leads drop constraint leads_situacao_check, drop constraint leads_origem_check;
alter table public.leads alter column consentimento_em drop not null;
alter table public.leads
  add constraint leads_situacao_check check (situacao in ('novo', 'atendimento', 'visita', 'proposta', 'concluido', 'descartado')),
  add constraint leads_origem_check check (origem in ('visita', 'contato', 'anuncie', 'manual')),
  -- Quem a equipe cadastra não aceitou nada no site: não registrar um consentimento que não existiu.
  add constraint leads_consentimento_check check ((origem = 'manual') = (consentimento_em is null)),
  add column movido_em timestamptz not null default now();
update public.leads set movido_em = criado_em;

create function public.marcar_movimento() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.movido_em := now();
  return new;
end $$;
revoke execute on function public.marcar_movimento() from public, anon, authenticated;
create trigger leads_movimento before update on public.leads for each row
  when (old.situacao is distinct from new.situacao or old.anotacoes is distinct from new.anotacoes)
  execute function public.marcar_movimento();

grant insert (origem, nome, telefone, email, imovel_codigo, dados, situacao, anotacoes, consentimento_em) on public.leads to authenticated;
grant update (imovel_codigo) on public.leads to authenticated;
