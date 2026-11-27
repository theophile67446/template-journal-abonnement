import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import PublicitesNav from "@/components/PublicitesNav";
import ReservationsViewClient from "./ReservationsViewClient";
import { authCatch } from "@/lib/auth-catch";

type Status = "pending" | "confirmed" | "active" | "completed" | "cancelled";

async function fetchStatusCount(token: string, status: string, packageId?: string): Promise<number> {
  try {
    const params: Record<string, string | number> = { pageSize: 1, page: 1 };
    if (status) params["filters[booking_status][$eq]"] = status;
    if (packageId) params["filters[ad_space][documentId][$eq]"] = packageId;
    const data = await listEntries(token, UID.adReservation, params);
    return data?.pagination?.total ?? 0;
  } catch { return 0; }
}

const TABLE_PAGE_SIZE = 20;
const CALENDAR_PAGE_SIZE = 500;

function buildFetchParams(
  activeStatus: string,
  activePackage: string,
  page: number,
  pageSize: number,
): Record<string, string | number | boolean> {
  const params: Record<string, string | number | boolean> = {
    pageSize,
    page,
    sort: "start_date:desc",
    "populate[0]": "ad_space",
    "populate[1]": "advertiser",
  };
  if (activeStatus) params["filters[booking_status][$eq]"] = activeStatus;
  if (activePackage) params["filters[ad_space][documentId][$eq]"] = activePackage;
  return params;
}

export default async function ReservationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; package?: string; page?: string }>;
}) {
  const session  = await getSession();
  const token    = session!.strapiToken;
  const sp       = await searchParams;
  const activeStatus  = (sp.status ?? "") as Status | "";
  const activePackage = sp.package ?? "";
  const currentPage = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);

  const tableParams = activePackage
    ? buildFetchParams(activeStatus, activePackage, currentPage, TABLE_PAGE_SIZE)
    : null;
  const calendarParams = activePackage
    ? buildFetchParams(activeStatus, activePackage, 1, CALENDAR_PAGE_SIZE)
    : null;

  const emptyList = { results: [], pagination: {} };

  const [
    data, calendarData, spaces, advertisers,
    totalCount, pendingCount, confirmedCount, activeCount, completedCount, cancelledCount,
  ] = await Promise.all([
    tableParams
      ? listEntries(token, UID.adReservation, tableParams).catch(authCatch(emptyList))
      : Promise.resolve(emptyList),
    calendarParams
      ? listEntries(token, UID.adReservation, calendarParams).catch(authCatch(emptyList))
      : Promise.resolve(emptyList),
    listEntries(token, UID.adPackage,     { pageSize: 50, sort: "name:asc", "filters[placementKey][$ne]": "sponsorship_model" }).catch(authCatch({ results: [] })),
    listEntries(token, UID.advertiser,    { pageSize: 100, sort: "company_name:asc" }).catch(authCatch({ results: [] })),
    activePackage ? fetchStatusCount(token, "",          activePackage) : Promise.resolve(0),
    activePackage ? fetchStatusCount(token, "pending",    activePackage) : Promise.resolve(0),
    activePackage ? fetchStatusCount(token, "confirmed",  activePackage) : Promise.resolve(0),
    activePackage ? fetchStatusCount(token, "active",     activePackage) : Promise.resolve(0),
    activePackage ? fetchStatusCount(token, "completed",  activePackage) : Promise.resolve(0),
    activePackage ? fetchStatusCount(token, "cancelled",  activePackage) : Promise.resolve(0),
  ]);

  const tabs = [
    { value: "",          label: "Toutes",      count: totalCount     },
    { value: "active",    label: "Actives",     count: activeCount    },
    { value: "confirmed", label: "Confirmées",  count: confirmedCount },
    { value: "pending",   label: "En attente",  count: pendingCount   },
    { value: "completed", label: "Terminées",   count: completedCount },
    { value: "cancelled", label: "Annulées",    count: cancelledCount },
  ];

  return (
    <>
      <AdminHeader
        title="Réservations publicitaires"
        subtitle={
          activePackage
            ? `${data?.pagination?.total ?? totalCount} réservation${(data?.pagination?.total ?? totalCount) !== 1 ? "s" : ""}`
            : "Sélectionnez un emplacement pour afficher les réservations"
        }
      />
      <PublicitesNav />
      <div className="flex-1 p-6 bg-gray-50">
        <ReservationsViewClient
          reservations={data?.results ?? []}
          calendarReservations={calendarData?.results ?? []}
          spaces={spaces?.results ?? []}
          advertisers={advertisers?.results ?? []}
          tabs={tabs}
          activeStatus={activeStatus}
          activePackage={activePackage}
          pagination={data?.pagination ?? {}}
          currentPage={currentPage}
        />
      </div>
    </>
  );
}
