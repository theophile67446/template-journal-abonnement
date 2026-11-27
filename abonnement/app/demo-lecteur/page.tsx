import { Metadata } from "next";
import DemoLecteurClient from "./DemoLecteurClient";
import PdfHeadTailPrefetch from "@/components/PdfHeadTailPrefetch";
import { getDemoEditionPayload } from "@/lib/demo-edition";
import { toDemoPdfStreamUrl } from "@/lib/demo-pdf-url";

export const metadata: Metadata = {
  title: "Découvrez le lecteur numérique — Cameroon Tribune",
  description:
    "Testez gratuitement le lecteur d'éditions numériques du Cameroon Tribune. Lisez le journal en haute définition sur tous vos appareils.",
  robots: "index, follow",
};

export const revalidate = 300;

export default async function DemoLecteurPage() {
  const edition = await getDemoEditionPayload();
  const streamPdfUrl = edition ? toDemoPdfStreamUrl(edition.pdfUrl) : null;

  return (
    <>
      {streamPdfUrl ? <PdfHeadTailPrefetch pdfUrl={streamPdfUrl} /> : null}
      <DemoLecteurClient initialEdition={edition} />
    </>
  );
}
