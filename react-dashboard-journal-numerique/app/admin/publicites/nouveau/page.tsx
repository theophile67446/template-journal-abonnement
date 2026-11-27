import AdminHeader from "@/components/AdminHeader";
import AdPackageForm from "../AdPackageForm";
export default function Page() {
  return (<><AdminHeader title="Nouveau package publicitaire" /><div className="flex-1 p-8 bg-gray-50"><AdPackageForm /></div></>);
}
