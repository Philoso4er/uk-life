-- UK Life accounts + cloud save.
-- Run once in Supabase dashboard -> SQL Editor (project: uk-life).
-- Safe to re-run: everything is if-not-exists / create-or-replace / drop-policy-if-exists.
-- The publishable (anon) key is public by design; RLS below is the security boundary.
-- Never ship the secret/service-role key to the client.

create table if not exists public.saves (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  character_id  text not null,               -- save.id, stable for the character's life
  save          jsonb not null,              -- whole SaveState v3 JSON
  save_version  int  not null,
  revision      bigint not null default 1,   -- optimistic-concurrency counter, server-owned
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint save_is_object check (jsonb_typeof(save) = 'object'),
  constraint save_size      check (pg_column_size(save) < 262144),  -- 256 KB cap
  constraint save_version_ok check (save_version between 1 and 99),
  constraint save_id_matches check (save ->> 'id' = character_id)
);
-- one account per character identity: stops claiming someone else's character/DMs
create unique index if not exists saves_character_id_key on public.saves (character_id);

create table if not exists public.save_backups (
  id            bigint generated always as identity primary key,
  user_id       uuid not null references auth.users (id) on delete cascade,
  character_id  text not null,
  save          jsonb not null,
  save_version  int  not null,
  reason        text not null default '',
  created_at    timestamptz not null default now(),
  constraint backup_is_object check (jsonb_typeof(save) = 'object'),
  constraint backup_size      check (pg_column_size(save) < 262144)
);
create index if not exists save_backups_user_idx on public.save_backups (user_id, created_at desc);

alter table public.saves enable row level security;
alter table public.save_backups enable row level security;

revoke all on public.saves from anon, public;
revoke all on public.save_backups from anon, public;
grant select, insert, update, delete on public.saves to authenticated;
grant select, insert, delete on public.save_backups to authenticated;
grant usage, select on sequence public.save_backups_id_seq to authenticated;

drop policy if exists "own save: read"   on public.saves;
drop policy if exists "own save: insert" on public.saves;
drop policy if exists "own save: update" on public.saves;
drop policy if exists "own save: delete" on public.saves;
create policy "own save: read"   on public.saves for select using (auth.uid() = user_id);
create policy "own save: insert" on public.saves for insert with check (auth.uid() = user_id);
create policy "own save: update" on public.saves for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own save: delete" on public.saves for delete using (auth.uid() = user_id);

drop policy if exists "own backups: read"   on public.save_backups;
drop policy if exists "own backups: insert" on public.save_backups;
drop policy if exists "own backups: delete" on public.save_backups;
create policy "own backups: read"   on public.save_backups for select using (auth.uid() = user_id);
create policy "own backups: insert" on public.save_backups for insert with check (auth.uid() = user_id);
create policy "own backups: delete" on public.save_backups for delete using (auth.uid() = user_id);

-- Write path: optimistic concurrency. No row returned = revision conflict or
-- a different character in the cloud; the client refetches and asks the player.
create or replace function public.upsert_save(
  p_character_id text, p_save jsonb, p_save_version int, p_expected_revision bigint
) returns table (revision bigint, updated_at timestamptz)
language plpgsql security invoker set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  if p_save ->> 'id' is distinct from p_character_id then
    raise exception 'character mismatch';
  end if;
  return query
  insert into public.saves (user_id, character_id, save, save_version)
  values (auth.uid(), p_character_id, p_save, p_save_version)
  on conflict (user_id) do update
    set save = excluded.save,
        save_version = excluded.save_version,
        revision = public.saves.revision + 1,
        updated_at = now()
    where public.saves.revision = p_expected_revision
      and public.saves.character_id = p_character_id
  returning public.saves.revision, public.saves.updated_at;
end $$;
revoke all on function public.upsert_save(text, jsonb, int, bigint) from anon, public;
grant execute on function public.upsert_save(text, jsonb, int, bigint) to authenticated;

-- Delete account + cloud save + backups (cascade). Local device life is untouched.
create or replace function public.delete_my_account()
returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from anon, public;
grant execute on function public.delete_my_account() to authenticated;
