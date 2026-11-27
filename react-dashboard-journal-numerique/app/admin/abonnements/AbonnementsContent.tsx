"use client";

import AbonnementsTable from "./AbonnementsTable";
import ForfeitsTable from "./ForfeitsTable";

interface Props {
  tab: "abonnements" | "forfaits";
  searchParams: { page?: string; search?: string; status?: string };
}

export default function AbonnementsContent({ tab, searchParams }: Props) {
  if (tab === "forfaits") return <ForfeitsTable />;
  return <AbonnementsTable searchParams={searchParams} />;
}
