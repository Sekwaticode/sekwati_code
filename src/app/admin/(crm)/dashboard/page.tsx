import { redirect } from "next/navigation";

/** The dashboard is the admin home page now; keep old links working. */
export default function DashboardRedirect() {
  redirect("/admin");
}
