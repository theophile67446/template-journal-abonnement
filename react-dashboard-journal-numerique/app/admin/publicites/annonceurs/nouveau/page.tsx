import AdminHeader from "@/components/AdminHeader";
import AdvertiserForm from "../AdvertiserForm";

export default function Page() {
  return (
    <>
      <AdminHeader title="Nouvel annonceur" subtitle="Créer un profil annonceur" />
      <div className="flex-1 p-8 bg-gray-50"><AdvertiserForm /></div>
    </>
  );
}
