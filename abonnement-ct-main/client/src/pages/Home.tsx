/**
 * Page d'accueil – Router entre les 3 vues principales
 */
import { useApp } from "@/contexts/AppContext";
import LoginPage from "@/pages/LoginPage";
import UserPanel from "@/pages/UserPanel";
import AdminPanel from "@/pages/AdminPanel";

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
