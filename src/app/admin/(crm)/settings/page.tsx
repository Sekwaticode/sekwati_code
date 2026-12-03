import { createClient } from "@/lib/supabase/server";
import { SettingsForm } from "@/components/admin/settings-form";
import type { BusinessSettings } from "@/lib/billing/types";

export default async function SettingsPage() {
  const supabase = createClient();
  const { data, error } = await supabase.from("business_settings").select("*").eq("id", 1).maybeSingle();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold">Settings</h1>
      {error || !data ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Settings aren&apos;t set up yet. Run <code>supabase/migrations/0003_business_essentials.sql</code> in the
          Supabase SQL Editor, then refresh.
        </p>
      ) : (
        <SettingsForm settings={data as BusinessSettings} />
      )}
    </div>
  );
}
