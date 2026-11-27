"use client";

import { CrudPage, Badge } from "@/components/CrudPage";
import { formatDate } from "@/lib/utils";
import { Star } from "lucide-react";

interface Job {
  documentId: string;
  title: string;
  company?: string;
  type?: string;
  sector?: string;
  location?: string;
  deadline?: string;
  isActive?: boolean;
  featured?: boolean;
}

export default function EmploisClient({ items, pagination }: { items: Job[]; pagination: object }) {
  return (
    <CrudPage
      rows={items}
      uid="api::job.job"
      newHref="/admin/emplois/nouveau"
      editHref={(j) => `/admin/emplois/${j.documentId}/modifier`}
      pagination={pagination as { page?: number; pageCount?: number; total?: number }}
      columns={[
        {
          key: "title",
          label: "Poste",
          render: (j) => (
            <div className="flex items-center gap-2">
              {j.featured && <Star size={13} className="text-yellow-500 shrink-0" fill="currentColor" />}
              <span className="font-medium text-[#1d2327]">{j.title}</span>
            </div>
          ),
        },
        { key: "company",  label: "Entreprise",  render: (j) => <span className="text-gray-500">{j.company ?? ""}</span> },
        { key: "type",     label: "Contrat",      render: (j) => j.type ? <Badge color="blue">{j.type}</Badge> : "" },
        { key: "sector",   label: "Secteur",      render: (j) => <span className="text-gray-500 text-xs">{j.sector ?? ""}</span> },
        { key: "location", label: "Lieu",         render: (j) => <span className="text-gray-500">{j.location ?? ""}</span> },
        { key: "deadline", label: "Date limite",  render: (j) => <span className="text-gray-500">{formatDate(j.deadline)}</span> },
        {
          key: "isActive",
          label: "Statut",
          render: (j) => <Badge color={j.isActive !== false ? "green" : "gray"}>{j.isActive !== false ? "Actif" : "Fermé"}</Badge>,
        },
      ]}
    />
  );
}
