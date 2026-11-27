"use client";

import { CrudPage } from "@/components/CrudPage";

interface Advertiser {
  documentId: string;
  company_name?: string;
  contact_email?: string;
  contact_phone?: string;
  payment_method?: string;
  is_active?: boolean;
}

const PAYMENT_LABEL: Record<string, string> = {
  invoice: "Facturation", bank_transfer: "Virement", credit_card: "CB",
};

export default function AnnonceursClient({ items, pagination }: { items: Advertiser[]; pagination: object }) {
  return (
    <CrudPage
      rows={items}
      uid="api::advertiser.advertiser"
      newHref="/admin/publicites/annonceurs/nouveau"
      editHref={(a) => `/admin/publicites/annonceurs/${a.documentId}/modifier`}
      pagination={pagination as { page?: number; pageCount?: number; total?: number }}
      columns={[
        { key: "company_name", label: "Entreprise",  render: (a) => <span className="font-medium text-[#1d2327]">{a.company_name}</span> },
        { key: "contact_email", label: "Email",      render: (a) => <span className="text-sm text-gray-500">{a.contact_email}</span> },
        { key: "contact_phone", label: "Téléphone",  render: (a) => <span className="text-sm text-gray-500">{a.contact_phone ?? "-"}</span> },
        { key: "payment_method", label: "Paiement",  render: (a) => <span className="text-sm text-[#1d2327]">{PAYMENT_LABEL[a.payment_method ?? ""] ?? a.payment_method ?? "-"}</span> },
        {
          key: "is_active", label: "Statut",
          render: (a) => (
            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${a.is_active !== false ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
              {a.is_active !== false ? "Actif" : "Inactif"}
            </span>
          ),
        },
      ]}
    />
  );
}
