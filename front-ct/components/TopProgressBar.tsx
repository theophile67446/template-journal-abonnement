"use client";

import { useEffect, useRef, useState, useCallback, Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";

function ProgressBarInner() {
  const pathname      = usePathname();
  const searchParams  = useSearchParams();

  const [progress, setProgress]   = useState(0);
  const [visible,  setVisible]    = useState(false);
  const [complete, setComplete]   = useState(false);

  const intervalRef   = useRef<ReturnType<typeof setInterval> | null>(null);
  const hideTimerRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startedRef    = useRef(false);

  const clearTimers = useCallback(() => {
    if (intervalRef.current)  { clearInterval(intervalRef.current);  intervalRef.current  = null; }
    if (hideTimerRef.current) { clearTimeout(hideTimerRef.current);  hideTimerRef.current = null; }
  }, []);

  const start = useCallback(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    clearTimers();
    setComplete(false);
    setProgress(8);
    setVisible(true);

    // Incréments aléatoires qui ralentissent à l'approche de 90 %
    intervalRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) { clearInterval(intervalRef.current!); intervalRef.current = null; return 90; }
        const remaining = 90 - prev;
        return prev + remaining * 0.12 + Math.random() * 3;
      });
    }, 250);
  }, [clearTimers]);

  const finish = useCallback(() => {
    if (!startedRef.current) return;
    startedRef.current = false;
    clearTimers();
    setProgress(100);
    setComplete(true);
    // Laisser la barre à 100 % un court instant, puis masquer en fondu
    hideTimerRef.current = setTimeout(() => {
      setVisible(false);
      setComplete(false);
      setProgress(0);
    }, 450);
  }, [clearTimers]);

  // Complétion : déclenché à chaque changement de route
  useEffect(() => {
    finish();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams]);

  // Démarrage : interception des clics sur les liens internes
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement).closest("a");
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href) return;

      // Ignorer les liens externes, les ancres, les ouvertures dans un nouvel onglet
      if (
        anchor.target === "_blank" ||
        href.startsWith("http") ||
        href.startsWith("//") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        href.startsWith("#")
      ) return;

      start();
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [start]);

  if (!visible && progress === 0) return null;

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(progress)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Chargement de la page"
      style={{
        position:   "fixed",
        top:        0,
        left:       0,
        height:     "3px",
        width:      `${progress}%`,
        zIndex:     99999,
        pointerEvents: "none",
        background: "#0A8A43",
        boxShadow:  "0 0 8px rgba(10, 138, 67, 0.6)",
        transition: complete
          ? "width 0.15s ease-out, opacity 0.4s ease 0.05s"
          : "width 0.25s ease-out",
        opacity:    visible ? 1 : 0,
        willChange: "width, opacity",
      }}
    />
  );
}

// Le composant racine est encapsulé dans Suspense car useSearchParams()
// nécessite une limite Suspense en App Router (Next.js 14).
export default function TopProgressBar() {
  return (
    <Suspense fallback={null}>
      <ProgressBarInner />
    </Suspense>
  );
}
