import { Metadata } from "next";
import AdminNotifications from "@/components/pages/admin/AdminNotifications";

export const metadata: Metadata = {
  title: "Notifications - Administration",
  description: "Gérez les notifications envoyées aux abonnés Cameroon Tribune.",
};

export default function NotificationsPage() {
  return <AdminNotifications />;
}
