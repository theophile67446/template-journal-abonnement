"use client";

import { useEffect, useState } from "react";
import { ImageDocumentReader } from "@/packages/image-document-reader/client/ImageDocumentReader";

interface Props {
  editionId: string;
}

interface DemoMeta {
  title: string;
  subtitle: string;
  totalPages: number;
  demoPageLimit: number;
}

export default function PDFReaderDemo({ editionId }: Props) {
  const [meta, setMeta] = useState<DemoMeta | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editionId) return;
    setMeta(null);
    setError("");

    let cancelled = false;

    fetch(`/api/demo/editions/${editionId}/metadata`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Edition indisponible");
        return res.json();
      })
      .then((data: DemoMeta) => {
        if (!cancelled) setMeta(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });

    return () => { cancelled = true; };
  }, [editionId]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-100">
        <p className="text-red-500">{error}</p>
      </div>
    );
  }

  if (!meta || meta.totalPages === 0) {
    return (
      <ImageDocumentReader
        totalPages={0}
        title="Chargement..."
        subtitle=""
        getPageUrl={() => ""}
        storageId={`demo-${editionId}`}
        variant="CT"
      />
    );
  }

  return (
    <ImageDocumentReader
      totalPages={meta.totalPages}
      title={meta.title}
      subtitle={meta.subtitle}
      getPageUrl={(pageNumber) =>
        `/api/demo/editions/${editionId}/pages/${pageNumber}/image`
      }
      storageId={`demo-${editionId}`}
      variant="CT"
      showSubscribeButton={true}
      subscribeUrl="https://www.offresopecam.online"
      subscribeText="S'abonner"
    />
  );
}
