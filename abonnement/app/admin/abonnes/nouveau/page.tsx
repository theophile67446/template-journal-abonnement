import { Metadata } from "next";
import AdminSubscriberForm from "@/components/pages/admin/AdminSubscriberForm";

export const metadata: Metadata = {
  title: "Nouvel abonné - Administration",
};

export default function NewSubscriberPage() {
  return <AdminSubscriberForm />;
}
