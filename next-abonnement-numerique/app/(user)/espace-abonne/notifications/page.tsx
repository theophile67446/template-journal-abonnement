import { Metadata } from "next";
import UserNotifications from "@/components/pages/user/UserNotifications";

export const metadata: Metadata = {
  title: "Mes notifications",
  description: "Consultez les notifications et alertes liées à votre abonnement Cameroon Tribune.",
};

export default function NotificationsPage() {
  return <UserNotifications />;
}
