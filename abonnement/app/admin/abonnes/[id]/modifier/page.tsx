"use client";

import { useParams } from "next/navigation";
import AdminSubscriberForm from "@/components/pages/admin/AdminSubscriberForm";

export default function EditSubscriberPage() {
  const params = useParams();
  const subscriberId = params.id as string;

  return <AdminSubscriberForm subscriberId={subscriberId} />;
}
