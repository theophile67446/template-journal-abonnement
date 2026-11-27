import AdminHeader from "@/components/AdminHeader";
import AuthorForm from "../AuthorForm";

export default function NouvelAuteurPage() {
  return (
    <>
      <AdminHeader title="Nouvel auteur" />
      <div className="flex-1 p-8 bg-gray-50"><AuthorForm /></div>
    </>
  );
}
