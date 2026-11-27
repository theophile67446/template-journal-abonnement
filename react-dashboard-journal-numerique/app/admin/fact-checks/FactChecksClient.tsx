"use client";

import { CrudPage, Badge } from "@/components/CrudPage";

// Mapping verdict stocké (Strapi) → label affiché
const VERDICT_LABELS: Record<string, string> = {
  vrai:                   "Vrai",
  faux:                   "Faux",
  trompeur:              "Trompeur",
  incomplet:             "Incomplet",
  "impossible-a-verifier": "Impossible à vérifier",
  // rétrocompatibilité anciens formats
  VRAI:                  "Vrai",
  FAUX:                  "Faux",
  TROMPEUR:             "Trompeur",
  INCOMPLET:            "Incomplet",
  "IMPOSSIBLE À VÉRIFIER": "Impossible à vérifier",
};

function verdictDisplay(raw: string): string {
  return VERDICT_LABELS[raw] ?? raw;
}

interface FactCheck {
  documentId: string;
  title?: string;
  claim?: string;
  summary?: string;
  verdict?: string;
  publishedAt?: string | null;
}

const verdictColor: Record<string, "green" | "red" | "yellow" | "gray" | "blue"> = {
  vrai:                   "green",
  faux:                   "red",
  trompeur:              "yellow",
  incomplet:             "blue",
  "impossible-a-verifier": "gray",
  VRAI:                  "green",
  FAUX:                  "red",
  TROMPEUR:             "yellow",
  INCOMPLET:            "blue",
  "IMPOSSIBLE À VÉRIFIER": "gray",
};

export default function FactChecksClient({ items, pagination }: { items: FactCheck[]; pagination: object }) {
  return (
    <CrudPage
      rows={items}
      uid="api::fact-check.fact-check"
      newHref="/admin/fact-checks/nouveau"
      editHref={(f) => `/admin/fact-checks/${f.documentId}/modifier`}
      pagination={pagination as { page?: number; pageCount?: number; total?: number }}
      columns={[
        {
          key: "claim",
          label: "Affirmation",
          render: (f) => <span className="font-medium text-[#1d2327] line-clamp-2">{f.claim ?? f.title ?? ""}</span>,
        },
        {
          key: "summary",
          label: "Résumé",
          render: (f) => <span className="text-gray-500 text-xs line-clamp-2">{f.summary ?? ""}</span>,
        },
        {
          key: "verdict",
          label: "Verdict",
          render: (f) => f.verdict ? (
            <Badge color={verdictColor[f.verdict] ?? "gray"}>{verdictDisplay(f.verdict)}</Badge>
          ) : "",
        },
        {
          key: "publishedAt",
          label: "Statut",
          render: (f) => <Badge color={f.publishedAt ? "green" : "gray"}>{f.publishedAt ? "Publié" : "Brouillon"}</Badge>,
        },
      ]}
    />
  );
}
