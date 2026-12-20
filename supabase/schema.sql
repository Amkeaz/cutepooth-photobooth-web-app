-- cutepooth — Supabase Free Tier Schema (E2EE Couple Sessions)
-- Jalankan script ini sekali di Supabase Dashboard -> SQL Editor.

create table if not exists public.couple_sessions (
  short_code text primary key
    check (char_length(short_code) between 6 and 24 and short_code ~ '^[a-z0-9_-]+$'),
  kind text not null
    check (kind in ('invite', 'result')),
  encrypted_payload text not null
    check (char_length(encrypted_payload) <= 3200000),
  delete_token_hash text not null
    check (char_length(delete_token_hash) = 64),
  single_use boolean not null default false,
  expires_at timestamptz not null default (now() + interval '24 hours'),
  created_at timestamptz not null default now()
);

create index if not exists idx_couple_sessions_expires_at
  on public.couple_sessions (expires_at);

-- Aktifkan RLS dan jangan beri kebijakan SELECT/UPDATE/DELETE langsung untuk anon.
-- Semua akses berjalan lewat RPC terukur agar short_code & delete_token_hash tidak bisa di-list.
alter table public.couple_sessions enable row level security;

create or replace function public.create_couple_session(
  p_short_code text,
  p_kind text,
  p_encrypted_payload text,
  p_delete_token_hash text,
  p_single_use boolean default false
)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expires_at timestamptz := now() + interval '24 hours';
begin
  -- Bersihkan sesi yang sudah kedaluwarsa secara oportunistik
  delete from public.couple_sessions
  where expires_at <= now();

  insert into public.couple_sessions (
    short_code,
    kind,
    encrypted_payload,
    delete_token_hash,
    single_use,
    expires_at
  )
  values (
    p_short_code,
    p_kind,
    p_encrypted_payload,
    p_delete_token_hash,
    coalesce(p_single_use, false),
    v_expires_at
  );

  return v_expires_at;
end;
$$;

create or replace function public.get_couple_session(
  p_short_code text
)
returns table (
  short_code text,
  kind text,
  encrypted_payload text,
  single_use boolean,
  expires_at timestamptz
)
language sql
security definer
set search_path = ''
as $$
  select
    cs.short_code,
    cs.kind,
    cs.encrypted_payload,
    cs.single_use,
    cs.expires_at
  from public.couple_sessions cs
  where cs.short_code = p_short_code
    and cs.expires_at > now()
  limit 1;
$$;

create or replace function public.delete_couple_session(
  p_short_code text,
  p_delete_token_hash text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted integer := 0;
begin
  delete from public.couple_sessions
  where short_code = p_short_code
    and delete_token_hash = p_delete_token_hash;

  get diagnostics v_deleted = row_count;
  return v_deleted > 0;
end;
$$;

create or replace function public.consume_couple_session(
  p_short_code text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted integer := 0;
begin
  delete from public.couple_sessions
  where short_code = p_short_code
    and single_use = true;

  get diagnostics v_deleted = row_count;
  return v_deleted > 0;
end;
$$;

revoke all on function public.create_couple_session(text, text, text, text, boolean) from public;
revoke all on function public.get_couple_session(text) from public;
revoke all on function public.delete_couple_session(text, text) from public;
revoke all on function public.consume_couple_session(text) from public;

grant execute on function public.create_couple_session(text, text, text, text, boolean) to anon, authenticated;
grant execute on function public.get_couple_session(text) to anon, authenticated;
grant execute on function public.delete_couple_session(text, text) to anon, authenticated;
grant execute on function public.consume_couple_session(text) to anon, authenticated;

-- Opsional: jika ekstensi pg_cron diaktifkan di Supabase Dashboard, jadwalkan pembersihan tiap jam:
-- select cron.schedule('cutepooth-cleanup', '0 * * * *', $$
--   delete from public.couple_sessions where expires_at <= now();
-- $$);
