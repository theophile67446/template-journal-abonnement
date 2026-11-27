import { Metadata } from "next";
import AdminSupport from "@/components/pages/admin/AdminSupport";

export const metadata: Metadata = {
  title: "Support technique - Administration",
  description: "Gérez les tickets de support des abonnés Cameroon Tribune.",
};

export default function SupportPage() {
  return <AdminSupport />;
}
