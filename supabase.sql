create table if not exists public.despensa_cestas (
 user_id uuid primary key references auth.users(id) on delete cascade,
 items jsonb not null default '[]'::jsonb,
 updated_at timestamptz not null default now()
);
alter table public.despensa_cestas enable row level security;
create policy "own basket" on public.despensa_cestas for all to authenticated
 using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select,insert,update,delete on public.despensa_cestas to authenticated;
