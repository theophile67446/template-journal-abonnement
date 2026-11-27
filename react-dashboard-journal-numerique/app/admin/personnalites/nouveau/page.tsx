import AdminHeader from "@/components/AdminHeader";
import PersonnaliteForm from "../PersonnaliteForm";
export default function Page() {
  return (<><AdminHeader title="Nouvelle personnalité" /><div className="flex-1 p-8 bg-gray-50"><PersonnaliteForm /></div></>);
}
