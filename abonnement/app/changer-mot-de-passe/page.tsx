import { Metadata } from "next";
import { Suspense } from "react";
import ChangePasswordPage from "@/components/pages/ChangePasswordPage";

export const metadata: Metadata = {
  title: "Changer le mot de passe",
  description: "Définissez votre nouveau mot de passe abonné Cameroon Tribune.",
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-ct-green-600" />
        </div>
      }
    >
      <ChangePasswordPage />
    </Suspense>
  );
}
