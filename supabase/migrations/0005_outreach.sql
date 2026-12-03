-- WhatsApp outreach lists (e.g. NCR debt counsellors).
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. Safe to re-run.
-- Requires 0001. The leads themselves are loaded from /admin/outreach ("Import leads").

create table if not exists public.outreach_leads (
  id text primary key,                          -- e.g. NCRDC4748-0723008926
  list_name text not null default 'Debt counsellors (NCR)',
  name text not null check (char_length(name) between 1 and 200),
  practice text,
  mobile text not null,                         -- local format, e.g. 0723008926
  town text,
  ncr_number text,
  registered_on date,
  message text not null,
  contacted_at timestamptz,                     -- set when you open the lead in WhatsApp
  contacted_by uuid references auth.users (id) on delete set null,
  contact_id uuid references public.contacts (id) on delete set null,  -- the CRM contact made for this lead
  created_at timestamptz not null default now()
);
create index if not exists outreach_leads_list_idx on public.outreach_leads (list_name, contacted_at);

alter table public.outreach_leads enable row level security;
drop policy if exists "staff manage outreach_leads" on public.outreach_leads;
create policy "staff manage outreach_leads" on public.outreach_leads
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- Marks a lead as contacted. The first time, it also creates a CRM contact
-- (lead, status "contacted", source whatsapp) and logs a WhatsApp activity,
-- so the lead shows up in Contacts and the Pipeline. All in one transaction.
create or replace function public.mark_outreach_contacted(p_id text, p_at timestamptz default now())
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  l public.outreach_leads;
  cid uuid;
begin
  if not public.is_staff() then
    raise exception 'Not authorised';
  end if;

  select * into l from public.outreach_leads where id = p_id for update;
  if not found then
    raise exception 'Lead not found';
  end if;

  cid := l.contact_id;
  if cid is null then
    insert into public.contacts (kind, status, name, company, phone, source, service_interest, notes, created_at)
    values (
      'lead', 'contacted', l.name, l.practice, l.mobile, 'whatsapp',
      'Website + CRM',
      concat_ws(' · ', l.list_name, 'NCR ' || l.ncr_number, l.town),
      p_at
    )
    returning id into cid;
  end if;

  if l.contacted_at is null then
    insert into public.activities (contact_id, type, body, created_at)
    values (cid, 'whatsapp', 'Sent outreach message on WhatsApp (' || l.list_name || ' list).', p_at);
  end if;

  update public.outreach_leads
     set contacted_at = coalesce(contacted_at, p_at),
         contacted_by = coalesce(contacted_by, auth.uid()),
         contact_id = cid
   where id = p_id;

  return cid;
end $$;

revoke all on function public.mark_outreach_contacted(text, timestamptz) from public, anon;
grant execute on function public.mark_outreach_contacted(text, timestamptz) to authenticated;
