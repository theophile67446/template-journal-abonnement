"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export default function TopProgressBar() {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const completingRef = useRef(false);

  const start = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (timerRef.current) clearTimeout(timerRef.current);
    completingRef.current = false;
    setVisible(true);
    setProgress(0);

    let current = 0;
    const target = 70;
    const step = () => {
      current += (target - current) * 0.12;
      setProgress(current);
      if (current < target - 0.5 && !completingRef.current) {
        rafRef.current = requestAnimationFrame(step);
      }
    };
    rafRef.current = requestAnimationFrame(step);
  }, []);

  const complete = useCallback(() => {
    completingRef.current = true;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setProgress(100);
    timerRef.current = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 350);
  }, []);

  // Détecte les clics sur les liens internes pour démarrer immédiatement
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      const a = (e.target as HTMLElement).closest("a");
      if (!a) return;

      const href = a.getAttribute("href");
      if (!href) return;

      // Ignore liens externes, ancres, javascript, mailto
      if (
        href.startsWith("http") ||
        href.startsWith("#") ||
        href.startsWith("javascript:") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:")
      )
        return;

      // Ignore ctrl/cmd/shift/middle-click (ouvre dans un nouvel onglet)
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;

      // Ignore les liens avec download
      if (a.hasAttribute("download")) return;

      start();
    }

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [start]);

  // Termine la barre quand la navigation est effectuée
  useEffect(() => {
    if (!visible) return;
    complete();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams]);

  if (!visible && progress === 0) return null;

  return (
    <div
      className="fixed top-0 left-0 right-0 h-[2px] z-[9999] pointer-events-none"
      style={{
        transform: `scaleX(${progress / 100})`,
        transformOrigin: "left",
        backgroundColor: "#1d2327",
        opacity: visible ? 1 : 0,
        transition: visible
          ? "transform 120ms linear, opacity 120ms ease"
          : "transform 300ms ease-out, opacity 300ms ease 150ms",
      }}
    />
  );
}
