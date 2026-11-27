"use client";

import { CrudPage, Badge } from "@/components/CrudPage";

// Map slug → human label
const PAGE_LABELS: Record<string, string> = {
  "/newsletter": "Newsletter",
  "/mobile": "Applications mobiles",
  "/legal": "Mentions légales",
  "/privacy": "Politique de confidentialité",
  "/cookies": "Politique des cookies",
  "/partenariats": "Partenariats",
  "/publications": "Publications SOPECAM",
  "/cgu": "Conditions générales d'utilisation",
  "/conditions-abonnement": "Conditions d'abonnement",
  "/sitemap": "Plan du site",
  "/a-propos": "À propos",
  "/contact": "Contact",
};

interface PageInst {
  documentId: string;
  slug?: string;
  title?: string;
  eyebrow?: string;
  sections?: unknown[] | null;
}

export default function PagesInstClient({
  items,
  pagination,
}: {
  items: PageInst[];
  pagination: object;
}) {
  return (
    <CrudPage
      rows={items}
      uid="api::institutional-page.institutional-page"
      newHref="/admin/pages-institutionnelles/nouveau"
      editHref={(p) => `/admin/pages-institutionnelles/${p.documentId}/modifier`}
      pagination={pagination as { page?: number; pageCount?: number; total?: number }}
      columns={[
        {
          key: "slug",
          label: "Page",
          render: (p) => (
            <div>
              <p className="font-medium text-[#1d2327]">
                {PAGE_LABELS[p.slug ?? ""] ?? p.title ?? ""}
              </p>
              <p className="text-xs font-mono text-gray-500 mt-0.5">{p.slug ?? ""}</p>
            </div>
          ),
        },
        {
          key: "eyebrow",
          label: "Sur-titre",
          render: (p) => (
            <span className="text-xs text-gray-500 uppercase tracking-wide">{p.eyebrow ?? ""}</span>
          ),
        },
        {
          key: "sections",
          label: "Sections",
          render: (p) => (
            <Badge color={Array.isArray(p.sections) && p.sections.length > 0 ? "green" : "gray"}>
              {Array.isArray(p.sections) ? `${p.sections.length} section${p.sections.length > 1 ? "s" : ""}` : "Vide"}
            </Badge>
          ),
        },
      ]}
    />
  );
}
