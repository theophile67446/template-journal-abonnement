import { Metadata } from "next";
import AdminAnalytics from "@/components/pages/admin/AdminAnalytics";

export const metadata: Metadata = {
  title: "Statistiques et analytiques - Administration",
  description: "Analysez les performances de la plateforme d'abonnement Cameroon Tribune.",
};

export default function AnalyticsPage() {
  return <AdminAnalytics />;
}
