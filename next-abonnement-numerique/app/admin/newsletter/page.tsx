import { Metadata } from "next";
import AdminNewsletter from "@/components/pages/admin/AdminNewsletter";

export const metadata: Metadata = {
  title: "Newsletter - Administration",
  description: "Gérez les abonnés newsletter Cameroon Tribune.",
};

export default function NewsletterPage() {
  return <AdminNewsletter />;
}
