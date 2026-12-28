create table public.ideas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) > 0),
  category text not null default '',
  volume text not null default '-',
  keyword text not null default '',
  region text not null default 'id' check (region in ('id', 'us')),
  time_range text not null default '1d' check (time_range in ('1d', '7d', '30d')),
  created_at timestamptz not null default now()
);

alter table public.ideas enable row level security;

create policy "Users can read their own ideas"
  on public.ideas
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own ideas"
  on public.ideas
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own ideas"
  on public.ideas
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

alter publication supabase_realtime add table public.ideas;
