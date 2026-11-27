import { Metadata } from "next";
import AdminHeader from "@/components/AdminHeader";
import ForfeitsTable from "../abonnements/ForfeitsTable";

export const metadata: Metadata = { title: "Forfaits articles — Admin" };

export default function ForfeitsPage() {
  return (
    <>
      <AdminHeader title="Forfaits articles CT" />
      <div className="flex-1 p-6 bg-gray-50">
        <ForfeitsTable />
      </div>
    </>
  );
}
