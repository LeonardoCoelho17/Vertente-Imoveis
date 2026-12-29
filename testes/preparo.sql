-- Imita o que o Supabase já traz pronto (só para os testes locais).
create role anon nologin; create role authenticated nologin;
create role authenticator login password 'x' noinherit; grant anon, authenticated to authenticator;
create schema auth; create schema storage;
grant usage on schema auth, storage, public to anon, authenticated;
create table auth.users (id uuid primary key default gen_random_uuid(), email text unique);
create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;
grant execute on function auth.uid() to anon, authenticated;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner_id text default (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'));
alter table storage.objects enable row level security;
grant all on storage.objects to anon, authenticated;
-- O Supabase concede tudo por padrão; a estrutura precisa retirar.
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;
