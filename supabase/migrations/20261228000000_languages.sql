-- Milestone 15: English and Pidgin (Naijá).
-- * profiles.language: the language a person chose ('en' or 'pcm'), so texts and
--   notifications can use it. Also kept in a cookie on the phone for before sign-in.
-- * feature_switches gets 'pidgin': Pidgin is offered only while it's on. On the live app it
--   can go on only once a fluent reader has signed off the translation (a launch check).
-- * guides.language: each guide can have a Pidgin version; English shows where there isn't one.
-- * Notifications the database writes are put into Pidgin for people who chose it, from the
--   notification_wording table (staff-typed messages stay as typed).
-- Consents stay in English until the lawyer approves Pidgin wording; the consent's version
-- already records exactly which wording was shown.

alter table public.profiles
  add column language text not null default 'en' check (language in ('en', 'pcm'));

alter table public.feature_switches drop constraint feature_switches_key_check;
alter table public.feature_switches
  add constraint feature_switches_key_check
  check (key in ('credit_builder', 'offers', 'preapproval', 'payments', 'pidgin'));
insert into public.feature_switches (key, enabled, note)
  values ('pidgin', false, 'Switch on once a fluent reader has checked the Pidgin')
  on conflict (key) do nothing;

-- ---------------------------------------------------------------- guides
alter table public.guides add column language text not null default 'en' check (language in ('en', 'pcm'));
alter table public.guides drop constraint guides_slug_key;
alter table public.guides add constraint guides_slug_language_key unique (slug, language);

-- ---------------------------------------------------------------- notifications
create table public.notification_wording (
  id uuid primary key default gen_random_uuid(),
  en text not null unique,
  pcm text not null check (char_length(pcm) between 3 and 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger set_updated_at before update on public.notification_wording for each row execute function public.set_updated_at();
alter table public.notification_wording enable row level security;
revoke all on public.notification_wording from anon, authenticated;

insert into public.notification_wording (en, pcm) values
  ('Your dispute has an update', 'Your dispute get update'),
  ('Open Report, then Disputes, to see it.', 'Open Report, then Disputes, make you see am.'),
  ('Your credit report is ready', 'Your credit report don ready'),
  ('Open Cashara to see your report and tips.', 'Open Cashara make you see your report and tips.'),
  ('We need a new copy of your report', 'We need new copy of your report'),
  ('The lender has replied to your application', 'The lender don reply your application'),
  ('The lender says your money has been paid out', 'The lender talk say dem don pay your money'),
  ('Open Offers, then Your applications, to see it.', 'Open Offers, then Your applications, make you see am.'),
  ('A credit builder is ready', 'Credit builder don ready'),
  ('Open Build in Cashara to see it.', 'Open Build for Cashara make you see am.'),
  ('You have 1 tip still to do', 'You get 1 tip wey you never do'),
  ('Each one you finish can make your record stronger.', 'Each one wey you finish fit make your record strong pass before.'),
  ('Your report is over 3 months old', 'Your report don pass 3 months'),
  ('Share a newer report from CRC to keep your tips up to date.', 'Share newer report from CRC make your tips dey up to date.');

create or replace function public.notification_in_language()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  lang text;
  n text;
begin
  select language into lang from public.profiles where user_id = new.user_id;
  if lang is distinct from 'pcm' then
    return new;
  end if;
  select w.pcm into n from public.notification_wording w where w.en = new.title;
  if n is not null then
    new.title := n;
  elsif new.title ~ '^You have [0-9]+ tips still to do$' then
    new.title := 'You get ' || substring(new.title from '[0-9]+') || ' tips wey you never do';
  end if;
  n := null;
  select w.pcm into n from public.notification_wording w where w.en = new.body;
  if n is not null then
    new.body := n;
  end if;
  return new;
end;
$$;
create trigger notification_in_language before insert on public.notifications
  for each row execute function public.notification_in_language();

-- People choose their own language.
create or replace function public.set_language(p_language text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first' using errcode = 'insufficient_privilege';
  end if;
  if p_language not in ('en', 'pcm') then
    raise exception 'Unknown language' using errcode = 'check_violation';
  end if;
  update public.profiles set language = p_language where user_id = auth.uid();
end;
$$;
revoke all on function public.set_language(text) from public, anon;
grant execute on function public.set_language(text) to authenticated;
