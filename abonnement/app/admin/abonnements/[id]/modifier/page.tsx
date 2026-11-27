import AdminSubscriptionForm from "@/components/pages/admin/AdminSubscriptionForm";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditSubscriptionPage({ params }: PageProps) {
  const { id } = await params;
  return <AdminSubscriptionForm subscriptionId={id} />;
}
