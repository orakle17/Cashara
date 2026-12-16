-- Example inbox: while CASHARA_SMS_PROVIDER is "mock", texts aren't sent. The SMS mock
-- writes them here instead so test builds can show the sign-in code on screen, clearly
-- labelled as an example. Only the server (service role) can read or write it.

create table public.example_sms_inbox (
  id uuid primary key default gen_random_uuid(),
  phone text not null check (phone ~ '^\+234[789][01][0-9]{8}$'),
  body text not null check (char_length(body) <= 480),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index example_sms_inbox_phone_idx on public.example_sms_inbox (phone, created_at desc);

alter table public.example_sms_inbox enable row level security;
revoke all on public.example_sms_inbox from anon, authenticated;

create trigger set_updated_at before update on public.example_sms_inbox
  for each row execute function public.set_updated_at();
