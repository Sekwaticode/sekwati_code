-- Phase 1 (rest): follow-ups, quotes & invoices, payments, project templates & tasks
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. Safe to re-run.
-- Requires 0001 and 0002 to have been run first.

-- ---------------------------------------------------------------------------
-- Follow-up reminders
-- ---------------------------------------------------------------------------
create table if not exists public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.contacts (id) on delete cascade,
  due_at timestamptz not null,
  note text check (char_length(note) <= 1000),
  done_at timestamptz,
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists follow_ups_open_idx on public.follow_ups (due_at) where done_at is null;
create index if not exists follow_ups_contact_idx on public.follow_ups (contact_id);

-- ---------------------------------------------------------------------------
-- Business settings (one row) used on quotes and invoices
-- ---------------------------------------------------------------------------
create table if not exists public.business_settings (
  id int primary key default 1 check (id = 1),
  business_name text not null default 'Sekwaticode',
  email text,
  phone text,
  address text,
  website text,
  vat_registered boolean not null default false,
  vat_number text,
  vat_rate numeric(5, 2) not null default 15 check (vat_rate between 0 and 100),
  bank_name text,
  bank_account_name text,
  bank_account_number text,
  bank_branch_code text,
  payment_terms_days int not null default 7 check (payment_terms_days between 0 and 365),
  quote_valid_days int not null default 30 check (quote_valid_days between 1 and 365),
  invoice_notes text,
  updated_at timestamptz not null default now()
);
insert into public.business_settings (id) values (1) on conflict (id) do nothing;

drop trigger if exists business_settings_touch on public.business_settings;
create trigger business_settings_touch before update on public.business_settings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Quotes and invoices
-- ---------------------------------------------------------------------------
create table if not exists public.doc_counters (
  kind text primary key,
  last_number int not null default 0
);

create or replace function public.next_doc_number(p_kind text)
returns text language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into public.doc_counters (kind, last_number) values (p_kind, 1)
  on conflict (kind) do update set last_number = public.doc_counters.last_number + 1
  returning last_number into n;
  return case when p_kind = 'quote' then 'Q-' else 'INV-' end || lpad(n::text, 4, '0');
end;
$$;

create table if not exists public.billing_docs (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('quote', 'invoice')),
  number text unique,
  contact_id uuid not null references public.contacts (id) on delete restrict,
  project_id uuid references public.projects (id) on delete set null,
  status text not null default 'draft',
  bill_to text,
  issue_date date not null default current_date,
  due_date date, -- invoice: payment due; quote: valid until
  vat_rate numeric(5, 2) not null default 0 check (vat_rate between 0 and 100),
  discount numeric(12, 2) not null default 0 check (discount >= 0),
  subtotal numeric(12, 2) not null default 0,
  vat_amount numeric(12, 2) not null default 0,
  total numeric(12, 2) not null default 0,
  amount_paid numeric(12, 2) not null default 0,
  balance numeric(12, 2) generated always as (total - amount_paid) stored,
  notes text,
  source_quote_id uuid references public.billing_docs (id) on delete set null,
  sent_at timestamptz,
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint billing_docs_status_check check (
    (kind = 'quote' and status in ('draft', 'sent', 'accepted', 'declined'))
    or (kind = 'invoice' and status in ('draft', 'sent', 'partially_paid', 'paid', 'void'))
  )
);
create index if not exists billing_docs_contact_idx on public.billing_docs (contact_id);
create index if not exists billing_docs_kind_status_idx on public.billing_docs (kind, status);
create index if not exists billing_docs_project_idx on public.billing_docs (project_id);

create table if not exists public.line_items (
  id uuid primary key default gen_random_uuid(),
  doc_id uuid not null references public.billing_docs (id) on delete cascade,
  position int not null default 0,
  description text not null check (char_length(description) between 1 and 1000),
  quantity numeric(10, 2) not null default 1 check (quantity > 0),
  unit_price numeric(12, 2) not null default 0 check (unit_price >= 0),
  amount numeric(12, 2) generated always as (round(quantity * unit_price, 2)) stored
);
create index if not exists line_items_doc_idx on public.line_items (doc_id, position);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.billing_docs (id) on delete restrict,
  amount numeric(12, 2) not null check (amount > 0),
  paid_on date not null default current_date,
  method text not null default 'eft' check (method in ('eft', 'cash', 'card', 'payfast', 'yoco', 'other')),
  reference text,
  note text,
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists payments_invoice_idx on public.payments (invoice_id);
create index if not exists payments_paid_on_idx on public.payments (paid_on);

-- Number new documents automatically
create or replace function public.billing_docs_before_insert()
returns trigger language plpgsql as $$
begin
  if new.number is null then
    new.number := public.next_doc_number(new.kind);
  end if;
  return new;
end;
$$;
drop trigger if exists billing_docs_number on public.billing_docs;
create trigger billing_docs_number before insert on public.billing_docs
  for each row execute function public.billing_docs_before_insert();

-- Keep totals and invoice payment status correct whenever anything changes
create or replace function public.billing_docs_compute()
returns trigger language plpgsql as $$
begin
  new.vat_amount := round(greatest(new.subtotal - new.discount, 0) * new.vat_rate / 100, 2);
  new.total := greatest(new.subtotal - new.discount, 0) + new.vat_amount;

  if new.kind = 'invoice' and new.status <> 'void' and (new.status <> 'draft' or new.amount_paid > 0) then
    new.status := case
      when new.total > 0 and new.amount_paid >= new.total then 'paid'
      when new.amount_paid > 0 then 'partially_paid'
      else 'sent'
    end;
    if new.sent_at is null then new.sent_at := now(); end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists billing_docs_compute on public.billing_docs;
create trigger billing_docs_compute before insert or update on public.billing_docs
  for each row execute function public.billing_docs_compute();

create or replace function public.line_items_recalc()
returns trigger language plpgsql security definer set search_path = public as $$
declare d uuid := coalesce(new.doc_id, old.doc_id);
begin
  update public.billing_docs
    set subtotal = coalesce((select sum(amount) from public.line_items where doc_id = d), 0)
    where id = d;
  return null;
end;
$$;
drop trigger if exists line_items_recalc on public.line_items;
create trigger line_items_recalc after insert or update or delete on public.line_items
  for each row execute function public.line_items_recalc();

create or replace function public.payments_check()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from public.billing_docs where id = new.invoice_id and kind = 'invoice' and status <> 'void'
  ) then
    raise exception 'Payments can only be recorded against an invoice that is not void.';
  end if;
  return new;
end;
$$;
drop trigger if exists payments_check on public.payments;
create trigger payments_check before insert or update on public.payments
  for each row execute function public.payments_check();

create or replace function public.payments_recalc()
returns trigger language plpgsql security definer set search_path = public as $$
declare d uuid := coalesce(new.invoice_id, old.invoice_id);
begin
  update public.billing_docs
    set amount_paid = coalesce((select sum(amount) from public.payments where invoice_id = d), 0)
    where id = d;
  return null;
end;
$$;
drop trigger if exists payments_recalc on public.payments;
create trigger payments_recalc after insert or update or delete on public.payments
  for each row execute function public.payments_recalc();

-- ---------------------------------------------------------------------------
-- Project templates and tasks
-- ---------------------------------------------------------------------------
create table if not exists public.project_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 200),
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.template_milestones (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.project_templates (id) on delete cascade,
  position int not null default 0,
  title text not null check (char_length(title) between 1 and 200),
  description text,
  day_offset int not null default 0 check (day_offset between 0 and 3650), -- due this many days after project start
  tasks text[] not null default '{}'
);
create index if not exists template_milestones_template_idx on public.template_milestones (template_id, position);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  milestone_id uuid references public.milestones (id) on delete set null,
  title text not null check (char_length(title) between 1 and 500),
  done boolean not null default false,
  done_at timestamptz,
  due_date date,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists tasks_project_idx on public.tasks (project_id, position);

-- Starter template (only if there are no templates yet)
do $$
declare t uuid;
begin
  if not exists (select 1 from public.project_templates) then
    insert into public.project_templates (name, description)
    values ('Business website', '5-page business website from discovery to launch.')
    returning id into t;

    insert into public.template_milestones (template_id, position, title, description, day_offset, tasks) values
      (t, 0, 'Discovery & content', 'Agree on goals, pages and gather your text, images and logo.', 3,
        array['Kick-off call', 'Confirm sitemap and pages', 'Collect logo and brand colours', 'Collect page text and images']),
      (t, 1, 'Design', 'Layout and look of the site for your approval.', 10,
        array['Homepage design', 'Inner page designs', 'Mobile layout check']),
      (t, 2, 'Development', 'Building the site and connecting forms, payments and integrations.', 20,
        array['Build pages', 'Contact form and WhatsApp button', 'Basic SEO (titles, descriptions)', 'Connect analytics']),
      (t, 3, 'Review & revisions', 'You review the full site and we make agreed changes.', 25,
        array['Client review round', 'Apply revisions', 'Cross-browser and speed check']),
      (t, 4, 'Launch', 'Domain, hosting and go-live.', 28,
        array['Connect domain and SSL', 'Deploy to production', 'Handover and training']);
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.follow_ups enable row level security;
alter table public.business_settings enable row level security;
alter table public.doc_counters enable row level security;
alter table public.billing_docs enable row level security;
alter table public.line_items enable row level security;
alter table public.payments enable row level security;
alter table public.project_templates enable row level security;
alter table public.template_milestones enable row level security;
alter table public.tasks enable row level security;

do $$
declare t text;
begin
  foreach t in array array['follow_ups','business_settings','billing_docs','line_items','payments','project_templates','template_milestones','tasks']
  loop
    execute format('drop policy if exists "staff manage %1$s" on public.%1$I', t);
    execute format(
      'create policy "staff manage %1$s" on public.%1$I for all to authenticated using (public.is_staff()) with check (public.is_staff())',
      t
    );
  end loop;
end $$;
-- doc_counters: no policies on purpose; only next_doc_number() touches it.

-- Clients can read the business details printed on their invoices
drop policy if exists "signed-in users read business settings" on public.business_settings;
create policy "signed-in users read business settings" on public.business_settings
  for select to authenticated using (true);

-- Clients can see their own quotes and invoices once sent, plus the line items
drop policy if exists "client reads own billing docs" on public.billing_docs;
create policy "client reads own billing docs" on public.billing_docs
  for select to authenticated using (public.is_client_of(contact_id) and status <> 'draft');

drop policy if exists "client reads own line items" on public.line_items;
create policy "client reads own line items" on public.line_items
  for select to authenticated using (
    exists (
      select 1 from public.billing_docs d
      where d.id = doc_id and d.status <> 'draft' and public.is_client_of(d.contact_id)
    )
  );
