import type { Core } from '@strapi/strapi';
import { linearizeUploadFileById, linearizeUploadFileRecord } from './linearize-upload-file';

type UploadFileRecord = {
  id: number;
  mime?: string;
  ext?: string;
};

function isPdfFile(file: UploadFileRecord): boolean {
  const mime = typeof file.mime === 'string' ? file.mime.toLowerCase() : '';
  const ext = typeof file.ext === 'string' ? file.ext.toLowerCase() : '';
  return mime === 'application/pdf' || ext === '.pdf';
}

function scheduleLinearize(strapi: Core.Strapi, file: UploadFileRecord) {
  if (!isPdfFile(file)) return;

  setImmediate(() => {
    linearizeUploadFileRecord(strapi, file).catch((error) => {
      strapi.log.warn(
        `[pdf-linearize] upload #${file.id}: ${error instanceof Error ? error.message : error}`,
      );
    });
  });
}

export function registerPdfLinearizeLifecycle(strapi: Core.Strapi) {
  strapi.db.lifecycles.subscribe({
    models: ['plugin::upload.file'],
    afterCreate(event) {
      const file = event.result as UploadFileRecord | undefined;
      if (file?.id) scheduleLinearize(strapi, file);
    },
  });
}

export async function linearizeEditionPdf(
  strapi: Core.Strapi,
  editionDocumentId: string,
): Promise<{ linearized: boolean; fileId: number | null }> {
  const edition: any = await (strapi.documents('api::edition.edition' as any) as any).findOne({
    documentId: editionDocumentId,
    populate: ['pdfFile'],
  });

  if (!edition) {
    throw new Error('Edition introuvable.');
  }

  const pdfFile = edition.pdfFile;
  const fileId =
    typeof pdfFile === 'object' && pdfFile !== null && 'id' in pdfFile
      ? Number((pdfFile as { id: number }).id)
      : typeof pdfFile === 'number'
        ? pdfFile
        : null;

  if (!fileId || !Number.isFinite(fileId)) {
    throw new Error("Aucun fichier PDF n'est rattaché à cette édition.");
  }

  const linearized = await linearizeUploadFileById(strapi, fileId);
  return { linearized, fileId };
}

export type { Core };
