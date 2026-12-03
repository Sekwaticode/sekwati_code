-- Phase 3: email log, automation settings, auto projects, recurring invoices,
-- domain/hosting renewals, expenses for profitability.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. Safe to re-run.
-- Requires 0001-0003.

-- ---------------------------------------------------------------------------
-- Automation settings (extra columns on the single settings row)
-- ---------------------------------------------------------------------------
alter table public.business_settings
  add column if not exists notify_email text,                       -- where staff notifications go
  add column if not exists email_clients boolean not null default true,
  add column if not exists daily_digest boolean not null default true,
  add column if not exists invoice_reminders boolean not null default true,
  add column if not exists reminder_days_before int not null default 3,
  add column if not exists overdue_reminder_every_days int not null default 7,
  add column if not exists auto_project_on_payment boolean not null default true,
  add column if not exists auto_project_trigger text not null default 'first_payment',
  add column if not exists auto_project_template_id uuid references public.project_templates (id) on delete set null,
  add column if not exists expiry_alert_days int[] not null default '{30,14,7,1}';

-- Company registration (CIPC) number, printed on quotes and invoices
alter table public.business_settings add column if not exists registration_number text;
update public.business_settings set registration_number = '2026/942113/07'
  where id = 1 and registration_number is null;

-- Bank account type (e.g. Cheque / Current, Savings), shown with banking details on invoices
alter table public.business_settings add column if not exists bank_account_type text;
update public.business_settings set bank_account_type = 'Entrepreneur Account'
  where id = 1 and bank_account_type is null;

do $$ begin
  alter table public.business_settings add constraint business_settings_trigger_check
    check (auto_project_trigger in ('first_payment', 'paid_in_full'));
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Email log: every email we try to send, for auditing and troubleshooting
-- ---------------------------------------------------------------------------
create table if not exists public.email_log (
  id uuid primary key default gen_random_uuid(),
  to_email text not null,
  subject text not null,
  kind text not null,                -- e.g. invoice_sent, request_new, daily_digest
  status text not null check (status in ('sent', 'failed', 'skipped')),
  error text,
  provider_id text,
  contact_id uuid references public.contacts (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists email_log_created_idx on public.email_log (created_at desc);

-- ---------------------------------------------------------------------------
-- Auto project creation after payment + invoice reminders
-- ---------------------------------------------------------------------------
alter table public.billing_docs
  add column if not exists create_project_on_payment boolean not null default false,
  add column if not exists project_template_id uuid references public.project_templates (id) on delete set null,
  add column if not exists last_reminder_at timestamptz,
  add column if not exists reminder_count int not null default 0,
  add column if not exists recurring_id uuid;

-- ---------------------------------------------------------------------------
-- Recurring invoices
-- ---------------------------------------------------------------------------
create table if not exists public.recurring_invoices (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.contacts (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  frequency text not null default 'monthly' check (frequency in ('monthly', 'quarterly', 'yearly')),
  next_run_date date not null,
  end_date date,
  active boolean not null default true,
  auto_send boolean not null default true,
  bill_to text,
  vat_rate numeric(5, 2) not null default 0 check (vat_rate between 0 and 100),
  discount numeric(12, 2) not null default 0 check (discount >= 0),
  notes text,
  items jsonb not null default '[]',
  last_run_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists recurring_due_idx on public.recurring_invoices (next_run_date) where active;

drop trigger if exists recurring_touch on public.recurring_invoices;
create trigger recurring_touch before update on public.recurring_invoices
  for each row execute function public.touch_updated_at();

do $$ begin
  alter table public.billing_docs add constraint billing_docs_recurring_fk
    foreign key (recurring_id) references public.recurring_invoices (id) on delete set null;
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Domains, hosting and other renewals
-- ---------------------------------------------------------------------------
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid references public.contacts (id) on delete set null,
  project_id uuid references public.projects (id) on delete set null,
  type text not null default 'domain' check (type in ('domain', 'hosting', 'ssl', 'email', 'maintenance', 'software', 'other')),
  name text not null check (char_length(name) between 1 and 200),  -- e.g. example.co.za
  provider text,
  renews_on date not null,
  cost numeric(12, 2),   -- what it costs you
  price numeric(12, 2),  -- what you charge the client
  auto_renew boolean not null default false,
  notify_client boolean not null default false,
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists services_renews_idx on public.services (renews_on) where active;

drop trigger if exists services_touch on public.services;
create trigger services_touch before update on public.services
  for each row execute function public.touch_updated_at();

-- One row per alert sent, so the daily job never sends the same alert twice
create table if not exists public.service_alerts (
  service_id uuid not null references public.services (id) on delete cascade,
  renews_on date not null,
  days_before int not null,
  sent_at timestamptz not null default now(),
  primary key (service_id, renews_on, days_before)
);

-- ---------------------------------------------------------------------------
-- Expenses (for profitability)
-- ---------------------------------------------------------------------------
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects (id) on delete set null,
  contact_id uuid references public.contacts (id) on delete set null,
  description text not null check (char_length(description) between 1 and 500),
  category text not null default 'other'
    check (category in ('hosting', 'domain', 'software', 'contractor', 'advertising', 'equipment', 'other')),
  amount numeric(12, 2) not null check (amount > 0),
  spent_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists expenses_spent_idx on public.expenses (spent_on);
create index if not exists expenses_project_idx on public.expenses (project_id);

-- ---------------------------------------------------------------------------
-- Automation run history
-- ---------------------------------------------------------------------------
create table if not exists public.automation_runs (
  id uuid primary key default gen_random_uuid(),
  trigger text not null default 'schedule' check (trigger in ('schedule', 'manual')),
  summary jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists automation_runs_created_idx on public.automation_runs (created_at desc);

-- ---------------------------------------------------------------------------
-- Row level security: staff only for all new tables
-- (the daily job uses the server-only secret key, which bypasses these rules)
-- ---------------------------------------------------------------------------
alter table public.email_log enable row level security;
alter table public.recurring_invoices enable row level security;
alter table public.services enable row level security;
alter table public.service_alerts enable row level security;
alter table public.expenses enable row level security;
alter table public.automation_runs enable row level security;

do $$
declare t text;
begin
  foreach t in array array['email_log','recurring_invoices','services','service_alerts','expenses','automation_runs']
  loop
    execute format('drop policy if exists "staff manage %1$s" on public.%1$I', t);
    execute format(
      'create policy "staff manage %1$s" on public.%1$I for all to authenticated using (public.is_staff()) with check (public.is_staff())',
      t
    );
  end loop;
end $$;

-- Clients see the notify email (via business_settings) so their actions can alert staff.
-- That's already covered by the existing "signed-in users read business settings" policy.
