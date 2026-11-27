import { getSession } from "@/lib/session";
import AdminHeader from "@/components/AdminHeader";
import MediathequeClient from "./MediathequeClient";

const STRAPI = process.env.STRAPI_URL ?? "http://localhost:1337"; // internal Strapi (docker: strapi-journal-numerique:1337, local: localhost:1337)

export default async function MediathequePage() {
  const session = await getSession();

  let files: unknown[] = [];
  let total = 0;

  try {
    const res = await fetch(`${STRAPI}/upload/files?pagination[page]=1&pagination[pageSize]=24&sort=createdAt:desc`, {
      headers: { Authorization: `Bearer ${session!.strapiToken}` },
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) {
        files = data;
        total = data.length;
      } else {
        files = data.results ?? data ?? [];
        total = data.pagination?.total ?? files.length;
      }
    }
  } catch {
    // Network error - client will retry
  }

  return (
    <>
      <AdminHeader
        title="Médiathèque"
        subtitle={`${total} fichier${total !== 1 ? "s" : ""} · glissez-déposez des fichiers dans la page pour les uploader`}
      />
      <div className="flex-1 p-8 bg-gray-50">
        <MediathequeClient initialFiles={files as never[]} initialTotal={total} />
      </div>
    </>
  );
}
