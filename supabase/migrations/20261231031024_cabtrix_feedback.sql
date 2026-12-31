create table public.cabtrix_feedback (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 sender_email text not null default coalesce(auth.jwt()->>'email',''),
 kind text not null check (kind in ('feature','feedback')),
 message text not null check (char_length(btrim(message)) between 3 and 2000),
 created_at timestamptz not null default now()
);
create index cabtrix_feedback_user_id_idx on public.cabtrix_feedback(user_id);
create index cabtrix_feedback_created_at_idx on public.cabtrix_feedback(created_at desc);
alter table public.cabtrix_feedback enable row level security;
revoke all on table public.cabtrix_feedback from public, anon, authenticated;
grant insert (kind,message) on public.cabtrix_feedback to authenticated;
grant select on public.cabtrix_feedback to authenticated;
create policy "Signed in accounts submit their own feedback" on public.cabtrix_feedback for insert to authenticated with check ((select auth.uid())=user_id and sender_email=coalesce((select auth.jwt())->>'email',''));
create policy "Only workspace owner can read feedback" on public.cabtrix_feedback for select to authenticated using ((select public.can_access_delta_quotations()));
