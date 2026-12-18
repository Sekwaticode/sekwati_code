import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../login/actions";
import { Button } from "@/components/ui/button";
import { AdminNav } from "@/components/admin/admin-nav";

export const metadata: Metadata = {
  title: "Admin | Sekwaticode",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { data: isStaff } = await supabase.rpc("is_staff");
  if (!isStaff) {
    const { data: isClient } = await supabase.rpc("is_client");
    if (isClient) redirect("/portal");
  }

  return (
    <div className="admin-shell min-h-screen bg-neutral-50 text-neutral-900">
      <header className="border-b border-neutral-200 bg-white">
        <AdminNav
          account={
            <div className="flex items-center justify-between gap-3 text-sm text-neutral-500">
              <span className="min-w-0 truncate">{user.email}</span>
              <form action={signOut} className="shrink-0">
                <Button variant="outline" size="sm" type="submit">
                  Sign out
                </Button>
              </form>
            </div>
          }
        />
      </header>
      <main className="mx-auto max-w-6xl break-words px-4 py-6 tablet:py-8">
        {isStaff ? (
          children
        ) : (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
            <p className="font-medium">This account isn&apos;t set up as staff yet.</p>
            <p className="mt-1">
              Add your user ID to the <code>staff</code> table in Supabase (see README, &quot;Admin
              setup&quot;), then refresh.
            </p>
            <p className="mt-2 font-mono text-xs">User ID: {user.id}</p>
          </div>
        )}
      </main>
    </div>
  );
}
