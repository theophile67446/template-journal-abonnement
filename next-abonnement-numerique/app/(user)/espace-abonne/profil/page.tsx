import { Metadata } from "next";
import UserProfile from "@/components/pages/user/UserProfile";

export const metadata: Metadata = {
  title: "Mon profil",
  description: "Modifiez vos informations personnelles et les paramètres de votre compte Cameroon Tribune.",
};

export default function ProfilPage() {
  return <UserProfile />;
}
