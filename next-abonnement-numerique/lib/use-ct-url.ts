"use client";

import { useState, useEffect } from "react";

/**
 * Charge l'URL du site CT depuis /api/ct-url (runtime — pas baked au build).
 * Retourne une chaîne vide pendant le chargement.
 */
export function useCTUrl(): string {
  const [url, setUrl] = useState("");

  useEffect(() => {
    fetch("/api/ct-url")
      .then((r) => r.json())
      .then((d) => setUrl(d.url ?? ""))
      .catch(() => {});
  }, []);

  return url;
}
