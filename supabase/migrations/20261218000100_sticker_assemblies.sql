-- Immutable workshop-only snapshots. The QR UUID is a bearer credential,
-- never a public listing key. Only the exact requested assembly is returned.
create table public.dj_sticker_assemblies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  drawing_id text not null,
  assembly_ref text not null check (assembly_ref ~ '^[A-Z]+$'),
  project text not null,
  snapshot jsonb not null check (snapshot->>'version' = '1' and snapshot->>'assembly' = assembly_ref),
  created_at timestamptz not null default now()
);
create index dj_sticker_assemblies_owner_idx on public.dj_sticker_assemblies(owner_id, created_at desc);
alter table public.dj_sticker_assemblies enable row level security;
revoke all on public.dj_sticker_assemblies from anon, authenticated;
grant select, insert, delete on public.dj_sticker_assemblies to authenticated;
create policy "owner creates sticker snapshot" on public.dj_sticker_assemblies for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "owner reads sticker snapshot" on public.dj_sticker_assemblies for select to authenticated using ((select auth.uid()) = owner_id);
create policy "owner revokes sticker snapshot" on public.dj_sticker_assemblies for delete to authenticated using ((select auth.uid()) = owner_id);
-- No anonymous access to the table and no endpoint for listing active UUIDs.
create function public.dj_read_sticker_assembly(sticker_token uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$ select snapshot from public.dj_sticker_assemblies where id = sticker_token; $$;
revoke all on function public.dj_read_sticker_assembly(uuid) from public;
grant execute on function public.dj_read_sticker_assembly(uuid) to anon, authenticated;
