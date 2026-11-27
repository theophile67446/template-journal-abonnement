import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import ReservationForm from "../../ReservationForm";
import { notFound } from "next/navigation";
import { authCatch } from "@/lib/auth-catch";

// ─── Extrait le documentId d'une relation, en gérant TOUS les formats Strapi v5 ──
// Format 1: "docId" (string simple)
// Format 2: { documentId: "..." } (flat)
// Format 3: { data: { documentId: "..." } } (nested REST populate)
// Format 4: { connect: [{ documentId: "..." }] } (CM edit format)
// Format 5: { id: ... } (legacy)
function extractDocId(rel: unknown): string {
  if (!rel) return "";
  if (typeof rel === "string") return rel;
  if (typeof rel === "number") return String(rel);
  const obj = rel as Record<string, unknown>;

  // Format connect: { connect: [{ documentId: "..." }] }
  const connect = obj.connect as unknown[];
  if (Array.isArray(connect) && connect.length > 0) {
    const first = connect[0] as Record<string, unknown>;
    return String(first?.documentId ?? first?.id ?? "");
  }

  // Format nested data: { data: { documentId: "..." } }
  if (obj.data && typeof obj.data === "object") {
    const inner = obj.data as Record<string, unknown>;
    return String(inner?.documentId ?? inner?.id ?? "");
  }

  // Format flat: { documentId: "..." }
  return String(obj.documentId ?? obj.id ?? "");
}

// ─── Extrait les attributs plats d'une relation ──────────────
function flatRelation(rel: unknown): Record<string, unknown> | null {
  if (!rel || typeof rel === "string" || typeof rel === "number") return null;
  const obj = rel as Record<string, unknown>;

  // Format connect: retourner le premier élément connecté
  const connect = obj.connect as unknown[];
  if (Array.isArray(connect) && connect.length > 0) return connect[0] as Record<string, unknown>;

  // Format nested data
  if (obj.data && typeof obj.data === "object" && (obj.data as Record<string, unknown>).documentId) {
    return obj.data as Record<string, unknown>;
  }

  return obj;
}

export default async function Page({ params }: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await params;
  const session = await getSession();
  const [reservationData, spaces, advertisers] = await Promise.all([
    // listEntries avec filtre documentId — le CM list endpoint retourne documentId sur les relations
    // populées contrairement au CM single-entry (getEntry) qui ne le retourne pas en Strapi v5.
    listEntries(session!.strapiToken, UID.adReservation, {
      pageSize: 1,
      "filters[documentId][$eq]": documentId,
      "populate[0]": "ad_space",
      "populate[1]": "advertiser",
    }).catch(authCatch({ results: [] })),
    listEntries(session!.strapiToken, UID.adPackage,  { pageSize: 50,  sort: "name:asc",         "filters[placementKey][$ne]": "sponsorship_model", "filters[code][$notContains]": "SPM" }).catch(authCatch({ results: [] })),
    listEntries(session!.strapiToken, UID.advertiser, { pageSize: 100, sort: "company_name:asc" }).catch(authCatch({ results: [] })),
  ]);
  const item = reservationData?.results?.[0] ?? null;
  if (!item) notFound();

  const rawSpace     = item?.ad_space;
  const rawAdv       = item?.advertiser;

  // Fallback: si extractDocId n'a pas trouvé le documentId, chercher par nom dans les listes
  function fallbackSpaceId(rel: unknown, list: Array<Record<string, unknown>>): string {
    const id = extractDocId(rel);
    if (id) return id;
    if (rel && typeof rel === "object") {
      const r = rel as Record<string, unknown>;
      const name = String(r.name ?? r.title ?? "");
      if (name) {
        const match = list.find((s: any) => String(s.name ?? "").toLowerCase() === name.toLowerCase());
        if (match) return String(match.documentId ?? match.id ?? "");
      }
    }
    return "";
  }

  function fallbackAdvId(rel: unknown, list: Array<Record<string, unknown>>): string {
    const id = extractDocId(rel);
    if (id) return id;
    if (rel && typeof rel === "object") {
      const r = rel as Record<string, unknown>;
      const name = String(r.company_name ?? r.name ?? "");
      if (name) {
        const match = list.find((a: any) => String(a.company_name ?? "").toLowerCase() === name.toLowerCase());
        if (match) return String(match.documentId ?? match.id ?? "");
      }
    }
    return "";
  }

  const resolvedSpaceId    = fallbackSpaceId(rawSpace, (spaces?.results ?? []) as Array<Record<string, unknown>>);
  const resolvedAdvertiserId = fallbackAdvId(rawAdv, (advertisers?.results ?? []) as Array<Record<string, unknown>>);

  // ── S'assurer que l'espace publicitaire courant est dans la liste (augmenter si absent) ──
  let spacesResults: Array<Record<string, unknown>> = spaces?.results ?? [];
  if (resolvedSpaceId) {
    const spaceInList = spacesResults.some((s: any) => String(s.documentId ?? s.id ?? "") === resolvedSpaceId);
    if (!spaceInList) {
      const flat = flatRelation(rawSpace);
      if (flat) spacesResults = [flat, ...spacesResults];
    }
  }

  // ── S'assurer que l'annonceur courant est dans la liste (augmenter si absent) ──
  let advertisersResults: Array<Record<string, unknown>> = advertisers?.results ?? [];
  if (resolvedAdvertiserId) {
    const advInList = advertisersResults.some((a: any) => String(a.documentId ?? a.id ?? "") === resolvedAdvertiserId);
    if (!advInList) {
      const flat = flatRelation(rawAdv);
      if (flat) advertisersResults = [flat, ...advertisersResults];
    }
  }

  return (
    <>
      <AdminHeader title="Modifier la réservation" subtitle={(item.advertiser as any)?.company_name ?? "Réservation"} />
      <div className="flex-1 p-8 bg-gray-50">
        <ReservationForm
          item={item}
          adSpaces={spacesResults as never}
          advertisers={advertisersResults as never}
          defaultSpaceId={resolvedSpaceId || undefined}
          defaultAdvertiserId={resolvedAdvertiserId || undefined}
        />
      </div>
    </>
  );
}
