import { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminFinanceMethod from "@/components/pages/admin/AdminFinanceMethod";
import { PAYMENT_METHODS } from "@/lib/payment-providers";

export const metadata: Metadata = {
  title: "Détail du mode de paiement - Administration",
};

export default async function FinanceMethodPage({
  params,
}: {
  params: Promise<{ methodKey: string }>;
}) {
  const { methodKey } = await params;
  const method = PAYMENT_METHODS.find((m) => m.key === methodKey);
  if (!method) notFound();
  return <AdminFinanceMethod methodKey={method.key} />;
}
