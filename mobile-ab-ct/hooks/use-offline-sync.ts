import { useEffect, useRef } from "react";
import { Directory, File, Paths } from "expo-file-system";
import { useApp } from "@/contexts/app-context";
import { fetchEditionPdfUrl, STRAPI_API_TOKEN } from "@/lib/api";
import { STRAPI_BASE_URL } from "@/lib/config";
import { parseFrDate, resolveAssetUrl } from "@/lib/helpers";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function isRecoverableDownloadError(error: unknown) {
  const message = getErrorMessage(error).toLowerCase();
  return (
    message.includes("unknownhostexception") ||
    message.includes("unable to resolve host") ||
    message.includes("network request failed") ||
    message.includes("timed out") ||
    message.includes("timeout") ||
    message.includes("connection") ||
    message.includes("offline")
  );
}

export function useOfflineSync() {
  const { editions, isOffline } = useApp();
  const syncInProgress = useRef(false);

  useEffect(() => {
    if (isOffline || !editions || editions.length === 0 || syncInProgress.current) return;

    let mounted = true;
    syncInProgress.current = true;

    (async () => {
      try {
        console.log("[OFFLINE SYNC] Démarrage de la synchronisation en arrière-plan...");
        const now = Date.now();
        const docDir = Paths.document;

        // 1. Lister les fichiers sécurisés actuels
        const directory = new Directory(docDir);
        const dirContents = await directory.list();
        // Dans l'API moderne, list() retourne des instances de File/Directory, pas des strings
        const secureFiles = dirContents.filter((item): item is File =>
          item instanceof File && item.name.startsWith("secure_") && item.name.endsWith(".ctb")
        );

        // Construire un Set des IDs d'éditions sécurisées locales existantes
        const localSecureIds = new Set(
          secureFiles.map((f) => f.name.replace("secure_", "").replace(".ctb", ""))
        );

        // 2. Déterminer quelles éditions nécessitent d'être gardées/téléchargées (<= 7 jours)
        const recentEditions = editions.filter(ed => {
          const edDate = parseFrDate(ed.date).getTime();
          return (now - edDate) <= SEVEN_DAYS_MS;
        });

        const recentEditionIds = new Set(recentEditions.map(ed => ed.id));

        // 3. (Garbage Collection) Supprimer les fichiers qui ne sont plus dans la fenêtre des 7 jours
        for (const fileObj of secureFiles) {
          const id = fileObj.name.replace("secure_", "").replace(".ctb", "");
          if (!recentEditionIds.has(id)) {
            console.log(`[OFFLINE SYNC] Nettoyage : édition ${id} a plus de 7 jours, suppression.`);
            fileObj.delete();
            localSecureIds.delete(id);
          }
        }

        // 4. Télécharger séquentiellement les éditions récentes non sécurisées
        for (const ed of recentEditions) {
          if (!mounted) break;
          if (localSecureIds.has(ed.id)) continue;

          console.log(`[OFFLINE SYNC] Téléchargement automatique de l'édition ${ed.id}`);

          let tempFile: File | null = null;
          try {
            // Résolution de l'URL du PDF
            let pdfUrlStr = "";
            if (typeof ed.pdfFile === "string") {
              pdfUrlStr = ed.pdfFile;
            } else if (ed.pdfFile && typeof ed.pdfFile === "object" && typeof ed.pdfFile.url === "string") {
              pdfUrlStr = resolveAssetUrl(ed.pdfFile.url);
            }
            if (!pdfUrlStr && ed.sourceUrl) pdfUrlStr = ed.sourceUrl;

            const resolvedUrl = (await fetchEditionPdfUrl(ed.id)) || pdfUrlStr;
            if (!resolvedUrl) continue;

            const headers: Record<string, string> = { "Accept": "application/pdf" };
            if (STRAPI_API_TOKEN && resolvedUrl.startsWith(STRAPI_BASE_URL)) {
              headers["Authorization"] = `Bearer ${STRAPI_API_TOKEN}`;
            }

            // Utiliser un fichier temporaire unique dans le cache pour éviter les conflits
            tempFile = new File(Paths.cache, `download_temp_${ed.id}.pdf`);
            if (tempFile.exists) {
              tempFile.delete();
            }

            // Expo 54: use static downloadFileAsync - directly to temp file
            const downloadedFile = await File.downloadFileAsync(resolvedUrl, tempFile, { headers });

            if (downloadedFile && downloadedFile.exists && downloadedFile.size > 2000) {
              // Quick check: Read first 10 bytes to verify it's a PDF
              let header = "";
              try {
                const handle = downloadedFile.open();
                const bytes = handle.readBytes(10);
                handle.close();
                header = String.fromCharCode(...bytes);
              } catch (err) {
                console.warn("[OFFLINE SYNC] Erreur lecture header:", err);
              }

              if (header.includes('%PDF')) {
                const secureFile = new File(docDir, `secure_${ed.id}.ctb`);
                // Supprimer l'ancien fichier sécurisé s'il existe pour éviter "Destination already exists"
                if (secureFile.exists) {
                  secureFile.delete();
                }

                // move() is the fastest — avoids copy + delete
                downloadedFile.move(secureFile);
                console.log(`[OFFLINE SYNC] Édition ${ed.id} sauvegardée en binaire.`);
              } else {
                console.warn(`[OFFLINE SYNC] L'édition ${ed.id} n'est pas un PDF valide, suppression.`);
                downloadedFile.delete();
              }
            } else {
              console.warn(`[OFFLINE SYNC] Téléchargement échoué ou fichier trop petit pour ${ed.id}`);
            }
          } catch (dlErr) {
            const message = getErrorMessage(dlErr);
            if (tempFile?.exists) {
              try {
                tempFile.delete();
              } catch {
                // Ignore cleanup errors; the next sync will overwrite the temp file.
              }
            }

            if (isRecoverableDownloadError(dlErr)) {
              console.warn(`[OFFLINE SYNC] Téléchargement différé pour ${ed.id}: ${message}`);
            } else {
              console.warn(`[OFFLINE SYNC] Téléchargement ignoré pour ${ed.id}: ${message}`);
            }
          }
        }

        console.log("[OFFLINE SYNC] Synchronisation terminée.");

      } catch (e) {
        console.error("[OFFLINE SYNC] Erreur globale de synchronisation :", e);
      } finally {
        syncInProgress.current = false;
      }
    })();

    return () => { mounted = false; };
  }, [editions, isOffline]);
}

