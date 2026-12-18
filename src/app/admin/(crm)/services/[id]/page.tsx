import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DeleteButton } from "@/components/admin/delete-button";
import { ServiceForm, type ServiceDefaults } from "@/components/admin/service-form";
import { archiveService, updateService } from "../actions";

export default async function ServicePage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const [{ data }, { data: contacts }] = await Promise.all([
    supabase.from("services").select("*").eq("id", params.id).maybeSingle(),
    supabase.from("contacts").select("id, name").order("name"),
  ]);
  if (!data) notFound();
  const sv = data as ServiceDefaults & { id: string };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/admin/services" className="text-sm text-neutral-500 hover:text-neutral-900">
        ← All renewals
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="min-w-0 text-2xl font-semibold">{sv.name}</h1>
        <DeleteButton
          action={archiveService.bind(null, sv.id)}
          name={sv.name}
          label="Stop tracking"
          message={`Stop tracking ${sv.name}? No more renewal alerts will be sent.`}
        />
      </div>
      <section className="rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
        <ServiceForm action={updateService.bind(null, sv.id)} contacts={contacts ?? []} defaults={sv} submitText="Save" />
      </section>
    </div>
  );
}
