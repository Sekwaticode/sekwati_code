import { createClient } from "@/lib/supabase/server";
import { RecurringForm } from "@/components/admin/recurring-form";
import { addDaysISO, todayISO } from "@/lib/billing/types";
import { createRecurring } from "../actions";

export default async function NewRecurringPage({ searchParams }: { searchParams: { contact?: string } }) {
  const supabase = createClient();
  const [{ data: contacts }, { data: projects }, { data: settings }] = await Promise.all([
    supabase.from("contacts").select("id, name, company, email, phone").order("name"),
    supabase.from("projects").select("id, name, contact_id").order("name"),
    supabase.from("business_settings").select("vat_registered, vat_rate").eq("id", 1).maybeSingle(),
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="text-2xl font-semibold">New recurring invoice</h1>
      <RecurringForm
        action={createRecurring}
        contacts={contacts ?? []}
        projects={projects ?? []}
        submitText="Create"
        defaults={{
          title: "",
          frequency: "monthly",
          next_run_date: addDaysISO(todayISO(), 1),
          end_date: null,
          auto_send: true,
          active: true,
          bill_to: null,
          vat_rate: settings?.vat_registered ? Number(settings.vat_rate) : 0,
          discount: 0,
          notes: null,
          items: [],
          contact_id: searchParams.contact,
        }}
      />
    </div>
  );
}
