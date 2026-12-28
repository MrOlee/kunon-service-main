alter table public.ideas
  add column if not exists platform text not null default 'youtube'
  check (platform in ('youtube', 'facebook', 'tiktok'));
