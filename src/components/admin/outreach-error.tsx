export function OutreachError({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      Couldn&apos;t load leads: {message}. Have you run{" "}
      <code className="break-all">supabase/migrations/0005_outreach.sql</code> in Supabase?
    </div>
  );
}
