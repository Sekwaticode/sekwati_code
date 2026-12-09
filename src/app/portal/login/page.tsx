import type { Metadata } from "next";
import { PortalLogin } from "./portal-login";

export const metadata: Metadata = {
  title: "Client portal | Sekwaticode",
  robots: { index: false, follow: false },
};

export default function PortalLoginPage() {
  return <PortalLogin />;
}
