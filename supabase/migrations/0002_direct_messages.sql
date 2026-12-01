-- MMU ShareHub — direct messages
-- Run this file in the Supabase SQL Editor after 0001_initial.sql.
-- It creates private conversations between two signed-in students.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Public student directory (name only — email stays private)
-- ---------------------------------------------------------------------------

-- The view runs with the creator's rights, so it can show every student's
-- name without revealing profile emails or relaxing the profiles RLS policies.
drop view if exists public.student_directory;
create view public.student_directory as
  select id, name, created_at from public.profiles;

grant select on public.student_directory to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Conversations
--    user_a is always the student who started the thread. The application
--    sends messages only to threads the signed-in user belongs to.
-- ---------------------------------------------------------------------------

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references auth.users(id) on delete cascade,
  user_b uuid not null references auth.users(id) on delete cascade,
  item_key text not null default '' check (char_length(item_key) <= 120),
  item_title text not null default '' check (char_length(item_title) <= 160),
  created_at timestamptz not null default now(),
  check (user_a <> user_b)
);

create unique index if not exists conversations_pair_item_key
  on public.conversations (least(user_a, user_b), greatest(user_a, user_b), item_key);

-- ---------------------------------------------------------------------------
-- 3. Messages
-- ---------------------------------------------------------------------------

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists messages_conversation_created_idx
  on public.messages (conversation_id, created_at);

-- Reusable participant check used by the message policies.
create or replace function public.is_conversation_participant(conv_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.conversations c
    where c.id = conv_id and auth.uid() in (c.user_a, c.user_b)
  );
$$;

grant execute on function public.is_conversation_participant(uuid) to authenticated;

-- Protect message content from being edited after delivery.
create or replace function public.protect_message_immutable()
returns trigger
language plpgsql
as $$
begin
  if new.id is distinct from old.id
    or new.conversation_id is distinct from old.conversation_id
    or new.sender_id is distinct from old.sender_id
    or new.body is distinct from old.body
    or new.created_at is distinct from old.created_at then
    raise exception 'Message content and ownership cannot be changed';
  end if;
  return new;
end;
$$;

drop trigger if exists messages_protect_immutable on public.messages;
create trigger messages_protect_immutable
before update on public.messages
for each row execute function public.protect_message_immutable();

-- ---------------------------------------------------------------------------
-- 4. Row level security
-- ---------------------------------------------------------------------------

alter table public.conversations enable row level security;
alter table public.messages enable row level security;

drop policy if exists "Participants can read conversations" on public.conversations;
create policy "Participants can read conversations"
on public.conversations for select
to authenticated
using (auth.uid() in (user_a, user_b));

drop policy if exists "Students can start conversations" on public.conversations;
create policy "Students can start conversations"
on public.conversations for insert
to authenticated
with check (auth.uid() = user_a and auth.uid() <> user_b);

drop policy if exists "Participants can read messages" on public.messages;
create policy "Participants can read messages"
on public.messages for select
to authenticated
using (public.is_conversation_participant(conversation_id));

drop policy if exists "Participants can send messages" on public.messages;
create policy "Participants can send messages"
on public.messages for insert
to authenticated
with check (
  sender_id = auth.uid()
  and public.is_conversation_participant(conversation_id)
);

drop policy if exists "Participants can mark messages as read" on public.messages;
create policy "Participants can mark messages as read"
on public.messages for update
to authenticated
using (public.is_conversation_participant(conversation_id))
with check (public.is_conversation_participant(conversation_id));

grant select, insert on public.conversations to authenticated;
grant select, insert, update on public.messages to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Realtime — new messages appear without a refresh
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;

-- Done. Students can now message each other from messages.html.
