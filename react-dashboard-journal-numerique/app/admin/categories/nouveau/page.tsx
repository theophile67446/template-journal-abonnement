import AdminHeader from "@/components/AdminHeader";
import CategoryForm from "../CategoryForm";
export default function Page() {
  return (<><AdminHeader title="Nouvelle catégorie" /><div className="flex-1 p-8 bg-gray-50"><CategoryForm /></div></>);
}
