-- Libera um usuário no painel. Antes, crie o login em Authentication > Users.
-- Troque o e-mail e o nome. Repita para cada pessoa da equipe.
insert into public.equipe (user_id, nome)
select id, 'NOME DA PESSOA' from auth.users where email = 'email@exemplo.com';
