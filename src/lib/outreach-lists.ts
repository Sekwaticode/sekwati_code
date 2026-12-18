import debtCounsellors from "@/data/outreach/debt-counsellors.json";
import poolRepair from "@/data/outreach/pool-repair.json";

export type SeedLead = {
  id: string;
  name: string;
  practice: string | null;
  mobile: string;
  town: string | null;
  ncr_number: string | null;
  registered_on: string | null;
  message: string;
  contacted: boolean;
};

export type OutreachListInfo = {
  /** Used in the URL: /admin/outreach/<slug> */
  slug: string;
  /** Stored in outreach_leads.list_name. Don't change it once leads are imported. */
  listName: string;
  title: string;
  description: string;
  /** Bundled leads, loaded into Supabase with "Import" on the list's page. */
  seed: SeedLead[];
};

export const OUTREACH_LISTS: OutreachListInfo[] = [
  {
    slug: "debt-counsellors",
    listName: "Debt counsellors (NCR)",
    title: "Debt counsellors",
    description: "NCR-registered debt counselling practices.",
    seed: debtCounsellors as SeedLead[],
  },
  {
    slug: "pool-companies",
    listName: "Pool repair",
    title: "Pool companies",
    description: "Pool repair and maintenance businesses without a website.",
    seed: poolRepair as SeedLead[],
  },
];

export const findOutreachList = (slug: string) => OUTREACH_LISTS.find((l) => l.slug === slug);
