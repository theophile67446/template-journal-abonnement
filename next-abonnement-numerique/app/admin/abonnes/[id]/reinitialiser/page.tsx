"use client";

import { useParams } from "next/navigation";
import AdminSubscriberResetPassword from "@/components/pages/admin/AdminSubscriberResetPassword";

export default function ResetSubscriberPasswordPage() {
  const params = useParams();
  const subscriberId = params.id as string;

  return <AdminSubscriberResetPassword subscriberId={subscriberId} />;
}
