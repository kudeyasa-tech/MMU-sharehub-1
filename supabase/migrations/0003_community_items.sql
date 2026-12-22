-- MMU ShareHub — community shelf items
-- Run this file once in the Supabase SQL Editor (Dashboard -> SQL Editor).
-- Creates the `items` table that backs the Clothing, Stationery,
-- Electronic Accessories and Other shelves. Rows are REAL student posts:
-- signed-in students create them from upload.html, photos go to the existing
-- public `notes` storage bucket (path notes/{user-id}/{item-id}/{file}).
-- Safe to re-run.

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  shelf text not null check (
    shelf in ('clothing', 'stationery', 'electronic-accessories', 'other', 'reference-books')
  ),
  category text not null check (char_length(category) between 1 and 60),
  title text not null check (char_length(title) between 3 and 120),
  description text not null check (char_length(description) between 5 and 500),
  details text check (details is null or char_length(details) <= 1000),
  condition text check (
    condition is null or condition in ('Like new', 'Good', 'Gently used', 'Fair', 'Well used')
  ),
  availability text not null default 'free' check (
    availability in ('free', 'exchange', 'swap', 'both')
  ),
  size text check (size is null or char_length(size) between 1 and 30),
  campus text check (campus is null or campus in ('Cyberjaya', 'Melaka')),
  pickup text check (pickup is null or char_length(pickup) <= 120),
  wanted text check (wanted is null or char_length(wanted) <= 200),
  status text not null default 'Available' check (status in ('Available', 'Reserved', 'Claimed', 'Swapped')),
  image_url text check (
    image_url is null
    or image_url like 'https://bpygjjejaxzqwgclyrad.supabase.co/storage/v1/object/public/notes/%'
  ),
  user_id uuid not null references auth.users(id) on delete cascade,
  uploader_name text not null check (char_length(uploader_name) between 2 and 80),
  created_at timestamptz not null default now()
);

create index if not exists items_shelf_created_idx on public.items (shelf, created_at desc);
create index if not exists items_user_id_idx on public.items (user_id);

alter table public.items enable row level security;

drop policy if exists "Anyone can read items" on public.items;
create policy "Anyone can read items"
on public.items for select
using (true);

drop policy if exists "Signed-in users can create items" on public.items;
create policy "Signed-in users can create items"
on public.items for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Owners can update their items" on public.items;
create policy "Owners can update their items"
on public.items for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Owners can delete their items" on public.items;
create policy "Owners can delete their items"
on public.items for delete
to authenticated
using (auth.uid() = user_id);

-- Ownership/name fields cannot be changed by an update.
create or replace function public.protect_item_immutable_fields()
returns trigger
language plpgsql
as $$
begin
  if new.id is distinct from old.id
    or new.user_id is distinct from old.user_id
    or new.uploader_name is distinct from old.uploader_name
    or new.created_at is distinct from old.created_at then
    raise exception 'Item ownership fields cannot be changed';
  end if;
  return new;
end;
$$;

drop trigger if exists items_protect_immutable on public.items;
create trigger items_protect_immutable
before update on public.items
for each row execute function public.protect_item_immutable_fields();

grant select on public.items to anon, authenticated;
grant insert, update, delete on public.items to authenticated;
