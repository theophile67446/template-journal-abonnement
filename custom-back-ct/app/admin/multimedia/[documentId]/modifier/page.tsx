import { getSession } from "@/lib/session";
import { getEntry, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import MultimediaForm from "../../MultimediaForm";
import { notFound } from "next/navigation";
import { authCatch } from "@/lib/auth-catch";

export default async function Page({ params }: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await params;
  const session = await getSession();

  const data = await getEntry(
    session!.strapiToken,
    UID.multimediaItem,
    documentId,
    {
      "populate[0]": "thumbnailMedia",
      "populate[1]": "galleryImages",
    }
  ).catch(authCatch(null));

  if (!data) notFound();

  const raw = data?.data ?? data;

  // Normalise galleryImages : undefined si le champ n'existe pas encore (avant migration)
  const item = {
    ...raw,
    galleryImages: raw.galleryImages ?? undefined,
  };

  return (
    <>
      <AdminHeader title="Modifier le contenu" subtitle={item.title} />
      <div className="flex-1 p-8 bg-gray-50">
        <MultimediaForm item={item} />
      </div>
    </>
  );
}
