import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import { execFile } from "child_process";
import sharp from "sharp";
import os from "os";

// ============================================================================
// TYPES
// ============================================================================

export type PdfConversionResult = {
  imagesPaths: string[];
  pageCount: number;
};

export type ConvertPdfParams = {
  pdfPath: string;
  outputDir: string;
  filenamePrefix?: string;
  density?: number;
  quality?: number;
};

export type ConvertPdfBufferOptions = {
  density?: number;
  quality?: number;
  onPageConverted: (pageNumber: number, webpBuffer: Buffer) => Promise<void>;
};

// ============================================================================
// GHOSTSCRIPT-BASED PDF CONVERSION (fiable, supporte JPEG2000)
// ============================================================================

async function execGs(args: string[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const child = execFile("gs", args, {
      maxBuffer: 500 * 1024 * 1024, // 500 MB max
      encoding: "buffer",
    }, (error, stdout, stderr) => {
      if (error && !stdout?.length) {
        // Ignorer les erreurs GhostScript si on a du output (gs retourne parfois 1)
        if (stderr && stderr.length > 0) {
          console.warn("[gs] stderr:", stderr.toString().substring(0, 500));
        }
        reject(error);
        return;
      }
      if (!stdout || stdout.length === 0) {
        reject(new Error("GhostScript n'a produit aucune sortie"));
        return;
      }
      resolve(stdout);
    });

    child.on("error", (err) => reject(new Error(`GhostScript non disponible: ${err.message}. Verifiez que ghostscript est installe.`)));
  });
}

/**
 * Obtient le nombre de pages d'un PDF via GhostScript.
 */
async function getPdfPageCount(pdfPath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    execFile("gs", [
      "-q",
      "-dNODISPLAY",
      "-dNOSAFER",
      "-c",
      `(${pdfPath}) (r) file runpdfbegin pdfpagecount = quit`,
    ], {
      maxBuffer: 1024 * 1024,
      encoding: "utf-8",
    }, (error, stdout, stderr) => {
      if (error) {
        reject(new Error(`Impossible de compter les pages: ${error.message}`));
        return;
      }
      const match = stdout.match(/(\d+)/);
      const count = match ? parseInt(match[1], 10) : 0;
      if (count > 0) {
        resolve(count);
      } else {
        reject(new Error(`Nombre de pages non detecte: ${stdout.substring(0, 200)}`));
      }
    });
  });
}

/**
 * Convertit un buffer PDF en images WebP en utilisant GhostScript.
 * GhostScript supporte nativement JPEG2000, contrairement a pdfjs-dist en Node.js.
 */
export async function convertPdfBuffer(
  pdfBuffer: Buffer | Uint8Array,
  options: ConvertPdfBufferOptions
): Promise<number> {
  const density = options.density ?? 150;
  const quality = options.quality ?? 92;

  // Ecrire le PDF dans un fichier temporaire (GhostScript necessite un fichier physique)
  const tmpDir = os.tmpdir();
  const pdfFileName = `ct-pdf-${Date.now()}-${Math.random().toString(36).substring(2, 8)}.pdf`;
  const pdfPath = path.join(tmpDir, pdfFileName);

  try {
    await fsp.writeFile(pdfPath, Buffer.from(pdfBuffer));
    console.log(`[conversion] PDF ecrit: ${pdfPath}`);

    const pageCount = await getPdfPageCount(pdfPath);
    console.log(`[conversion] ${pageCount} pages detectees`);

    for (let page = 1; page <= pageCount; page++) {
      console.log(`[conversion] rendu page ${page}/${pageCount} (GhostScript)...`);

      // GhostScript: render page as PNG to stdout
      const gsArgs = [
        "-q",
        "-dNOPAUSE",
        "-dBATCH",
        "-dSAFER",
        "-dTextAlphaBits=4",
        "-dGraphicsAlphaBits=4",
        "-dUseCropBox",
        `-dFirstPage=${page}`,
        `-dLastPage=${page}`,
        `-r${density}`,
        "-sDEVICE=png16m",
        "-sOutputFile=-",
        pdfPath,
      ];

      const pngBuffer = await execGs(gsArgs);

      if (!pngBuffer || pngBuffer.length === 0) {
        throw new Error(`GhostScript a produit une page vide (page ${page})`);
      }

      console.log(`[conversion] page ${page}: PNG buffer ${pngBuffer.length} octets`);

      // Convertir PNG -> WebP via Sharp
      const webpBuffer = await sharp(pngBuffer)
        .webp({ quality })
        .toBuffer();

      console.log(`[conversion] page ${page}: WebP ${webpBuffer.length} octets`);

      await options.onPageConverted(page, webpBuffer);
    }

    return pageCount;
  } finally {
    // Nettoyer le fichier temporaire
    try { await fsp.unlink(pdfPath); } catch { /* ignore */ }
  }
}

// ============================================================================
// LEGACY WRAPPER
// ============================================================================

export async function convertPdfToImages(params: ConvertPdfParams): Promise<PdfConversionResult> {
  const storageRoot = process.env.PRIVATE_STORAGE_ROOT ?? path.join(process.cwd(), "storage");
  const prefix = params.filenamePrefix ?? "page-";

  const resolvedPdfPath = path.isAbsolute(params.pdfPath)
    ? params.pdfPath
    : path.join(storageRoot, params.pdfPath);
  const resolvedOutputDir = path.isAbsolute(params.outputDir)
    ? params.outputDir
    : path.join(storageRoot, params.outputDir);

  if (!fs.existsSync(resolvedPdfPath)) {
    throw new Error(`PDF introuvable: ${resolvedPdfPath}`);
  }

  await fsp.mkdir(resolvedOutputDir, { recursive: true });

  const pdfBuffer = await fsp.readFile(resolvedPdfPath);
  const imagesPaths: string[] = [];

  const pageCount = await convertPdfBuffer(pdfBuffer, {
    density: params.density,
    quality: params.quality,
    onPageConverted: async (pageNumber, webpBuffer) => {
      const filename = `${prefix}${pageNumber}.webp`;
      const absoluteOut = path.join(resolvedOutputDir, filename);
      await fsp.writeFile(absoluteOut, webpBuffer);
      imagesPaths.push(
        path.isAbsolute(params.outputDir) ? absoluteOut : path.join(params.outputDir, filename)
      );
    }
  });

  return {
    imagesPaths,
    pageCount
  };
}
