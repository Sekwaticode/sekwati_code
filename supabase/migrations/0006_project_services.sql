-- Service type per project, for the dashboard's kanban board and calendar.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. Safe to re-run.
-- Requires 0002.
--
-- service_type decides which card a project gets on the board. details holds the
-- fields that only make sense for that service, e.g.
--   website:    { "pages": 5, "domain": "acme.co.za", "platform": "Next.js" }
--   stationery: { "items": ["Business cards", "Letterheads"], "quantity": 500, "finish": "Matte" }
--   cms:        { "platform": "Sanity", "content_types": ["Blog", "Team"], "editors": 2 }

alter table public.projects
  add column if not exists service_type text not null default 'website',
  add column if not exists details jsonb not null default '{}'::jsonb;

alter table public.projects drop constraint if exists projects_service_type_check;
alter table public.projects add constraint projects_service_type_check
  check (service_type in ('website', 'stationery', 'cms', 'branding', 'other'));

create index if not exists projects_status_service_idx on public.projects (status, service_type);
