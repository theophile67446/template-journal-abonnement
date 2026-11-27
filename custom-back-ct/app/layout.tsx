import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import TopProgressBar from "@/components/TopProgressBar";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: "CT Admin - Cameroon Tribune",
  description: "Interface d'administration éditoriale",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <Suspense fallback={null}>
          <TopProgressBar />
        </Suspense>
        {children}
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
