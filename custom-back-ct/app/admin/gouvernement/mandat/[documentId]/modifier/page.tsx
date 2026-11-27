import { getSession } from "@/lib/session";
import { getEntry, listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import GouvernementMandatForm from "../../../GouvernementMandatForm";
import { notFound } from "next/navigation";
import { authCatch } from "@/lib/auth-catch";

export default async function ModifierMandatPage({ params }: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await params;
  const session = await getSession();
  const token = session!.strapiToken;

  const [mandatData, persData, funcData, evtData] = await Promise.all([
    getEntry(token, UID.governmentMandate, documentId).catch(authCatch(null)),
    listEntries(token, UID.governmentPersonality, { pageSize: 200, sort: "name:asc" }).catch(authCatch({ results: [] })),
    listEntries(token, UID.governmentFunction, { pageSize: 200, sort: "title:asc" }).catch(authCatch({ results: [] })),
    listEntries(token, UID.governmentEvent, { pageSize: 200, sort: "date:desc" }).catch(authCatch({ results: [] })),
  ]);

  if (!mandatData) notFound();
  const item = mandatData?.data ?? mandatData;

  const personalities = (persData?.results ?? []).map((p: { documentId: string; name?: string }) => ({
    documentId: p.documentId,
    label: p.name ?? p.documentId,
  }));
  const functions = (funcData?.results ?? []).map((f: { documentId: string; title?: string }) => ({
    documentId: f.documentId,
    label: f.title ?? f.documentId,
  }));
  const events = (evtData?.results ?? []).map((e: { documentId: string; title?: string; date?: string }) => ({
    documentId: e.documentId,
    label: e.date ? `${e.date.slice(0, 10)} - ${e.title ?? "Événement"}` : (e.title ?? e.documentId),
  }));

  return (
    <>
      <AdminHeader title="Modifier le mandat" subtitle={item.personality?.name ?? item.governmentFunction?.title} />
      <div className="flex-1 p-8 bg-gray-50">
        <GouvernementMandatForm item={item} personalities={personalities} functions={functions} events={events} />
      </div>
    </>
  );
}
