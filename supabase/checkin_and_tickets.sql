-- OBS Conference '27: check-in and ticket emails (used by admin/). Run once in the Supabase SQL editor.
-- Safe on the live table and safe to re-run: it only adds empty columns and one trigger. Registration is not changed.
begin;
-- If the table is busy, give up after 3 seconds instead of making registrations queue. Just run it again.
set local lock_timeout = '3s';

alter table public.conference_registrations
  add column if not exists checked_in        boolean not null default false,
  add column if not exists checked_in_at     timestamptz,
  add column if not exists ticket_sent_at    timestamptz, -- set once the ticket email is accepted; never emailed again
  add column if not exists ticket_claimed_at timestamptz, -- being sent right now, so two people pressing Send can't double up
  add column if not exists ticket_error      text;        -- why this person's ticket couldn't be sent

-- The database sets the check-in time, so a phone with the wrong clock can't record a wrong one.
create or replace function public.conference_set_checked_in_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.checked_in and not old.checked_in then new.checked_in_at := now();
  elsif not new.checked_in then new.checked_in_at := null;
  end if;
  return new;
end $$;

drop trigger if exists conference_set_checked_in_at on public.conference_registrations;
create trigger conference_set_checked_in_at
  before update of checked_in on public.conference_registrations
  for each row execute function public.conference_set_checked_in_at();

notify pgrst, 'reload schema';
commit;
