"use client";

/**
 * Page d'accueil – Router entre les 3 vues principales
 */
import { useApp } from "@/contexts/AppContext";
import LoginPage from "@/components/pages/LoginPage";
import UserPanel from "@/components/pages/UserPanel";
import AdminPanel from "@/components/pages/AdminPanel";

export default function Home() {
  const { view } = useApp();

  switch (view) {
    case "user":
      return <UserPanel />;
    case "admin":
      return <AdminPanel />;
    default:
      return <LoginPage />;
  }
}
