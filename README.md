# sekwati_code

Marketing site for Sekwaticode (Next.js 14, deployed on Netlify), plus a private admin area at `/admin` for running the business.

## Running locally

```bash
npm install
cp .env.example .env.local   # then fill in the Supabase values
npm run dev
```

## Admin setup (one time)

The admin area uses [Supabase](https://supabase.com) for login and data.

1. **Create a Supabase project** (free tier is fine).
2. **Create the tables:** in the Supabase dashboard, open SQL Editor → New query, paste the contents of [`supabase/migrations/0001_crm.sql`](supabase/migrations/0001_crm.sql) and click Run.
3. **Turn off public sign-ups:** Authentication → Sign In / Providers → disable "Allow new users to sign up". Only people you invite should be able to log in.
4. **Create your login:** Authentication → Users → Add user → enter your email and a password (tick "Auto confirm").
5. **Make yourself staff:** in SQL Editor, run:
   ```sql
   insert into public.staff (user_id, full_name)
   select id, 'Your Name' from auth.users where email = 'you@example.com';
   ```
6. **Add the keys:** copy Project URL and the publishable key from Project Settings → API Keys into `.env.local`, and add the same two variables in Netlify → Site configuration → Environment variables.
7. Visit `/admin` and sign in.

Only users listed in `staff` can see CRM data. This is enforced by the database itself (row level security), so client logins can't see it.

## Pipeline, billing and templates setup (one time)

1. In SQL Editor, paste and run [`supabase/migrations/0003_business_essentials.sql`](supabase/migrations/0003_business_essentials.sql). It's safe to run again.
2. In `/admin/settings`, fill in your business details, banking details and VAT status. These appear on every quote and invoice.

What you get:
- **Pipeline** (`/admin/pipeline`): leads by stage. Drag cards between stages or use the "Move to" menu.
- **Follow-ups**: add reminders on any contact page. Due and overdue follow-ups show on the Overview.
- **Billing** (`/admin/billing`): quotes (Q-0001…) and invoices (INV-0001…), numbered automatically. Use "Print / PDF" to download or send a PDF. Sending a quote moves the lead to "Proposal", accepting it moves them to "Won", and an accepted quote turns into an invoice with one click.
- **Payments**: record payments on an invoice. Status (part paid / paid) and outstanding balances update automatically.
- **Templates** (`/admin/templates`): reusable milestones and internal tasks. Pick one when creating a project, or save an existing project as a template.

## Automation setup (one time)

1. In SQL Editor, paste and run [`supabase/migrations/0004_automation.sql`](supabase/migrations/0004_automation.sql). It's safe to run again.
2. **Email:** create a free account at [resend.com](https://resend.com), add and verify your domain (it gives you DNS records to add), and create an API key. Until the domain is verified, Resend only delivers to your own address.
3. **Environment variables** (in `.env.local` and Netlify): `RESEND_API_KEY`, `EMAIL_FROM` (e.g. `Sekwaticode <hello@yourdomain.co.za>`), `CRON_SECRET` (any long random string) and, locally, `SITE_URL=http://localhost:3000`. See [`.env.example`](.env.example).
4. Open **Admin → More → Automation & emails**: set where your notifications go, check the setup list is all green, and click **Send test email**.

The daily job ([`netlify/functions/daily-automation.mts`](netlify/functions/daily-automation.mts)) runs at 07:00 SA time on Netlify. It creates recurring invoices, sends invoice reminders and renewal alerts, and emails you a morning summary. You can also run it from the Automation page. Every email is recorded in the email log there.

## Client portal setup (one time)

Clients log in at `/portal` to follow their projects, approve milestones, upload files, raise revision/support requests and accept contracts.

1. **Create the tables:** in SQL Editor, paste and run [`supabase/migrations/0002_client_portal.sql`](supabase/migrations/0002_client_portal.sql). It's safe to run again. This also creates the private `project-files` storage bucket.
2. **Add the secret key:** copy the secret key (`sb_secret_...`) from Project Settings → API Keys into `.env.local` and Netlify as `SUPABASE_SECRET_KEY`. It's only used on the server, to create client logins. Never share it or give it a `NEXT_PUBLIC_` prefix.
3. **Give a client access:** open their contact in `/admin`, go to "Client portal access" and click "Create portal login". Copy the message with their temporary password and send it to them (e.g. on WhatsApp). They can change the password under Account.

Supabase's built-in email only sends to your own team, which is why logins are shared by hand for now. Email invites and notifications come in Phase 3.

## Brand kit (admin only)

Logos, icons, the email signature, quote and invoice templates, and past quotes and invoices are at **Admin, More, Brand kit** (`/admin/brand-kit`). The files live in the private Supabase storage bucket `brand-kit`, which has no storage policies: only the server can read it, after checking you are staff.

The source files are in the `brand-kit/` folder, which is gitignored because it holds client documents. To add or replace files, change that folder (and `brand-kit/manifest.json`, which lists what the page shows), then run:

```
node --env-file=.env.local scripts/upload-brand-kit.mjs
```

The public logos the website itself uses are copied into `public/brand/`, and the favicon, app icons and link preview image into `src/app/`.

## Roadmap

**Phase 1 — Business essentials**
- [x] Client and lead CRM
- [x] Sales pipeline and follow-up reminders
- [x] Quotation and invoice generation
- [x] Payment recording and outstanding balances
- [x] Project templates and task tracking

**Phase 2 — Client experience**
- [x] Secure client login and dashboard
- [x] Project progress and milestone approvals
- [x] Content and document uploads
- [x] Revision and support request tracking
- [x] Contracts and acceptance records

**Phase 3 — Automation**
- [x] Email notifications and reminders
- [x] Automatic project creation after payment
- [x] Recurring service invoices
- [x] Domain and hosting expiry alerts
- [x] Dashboard reporting and profitability

**Phase 4 — Scale**
- [ ] Team roles and workload management
- [ ] Developer time tracking
- [ ] Client retention and recurring revenue reports
- [ ] Service-level agreements and support queues
- [ ] AI-assisted lead summaries and admin tasks
