"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import {
  canManageOrganizationTeam,
  canViewOrganizationBilling,
} from "@/lib/organization-auth";

export default function OrganisationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { currentSubscriber, dataReady } = useApp();

  useEffect(() => {
    if (!dataReady) return;
    if (!currentSubscriber?.organizationId) {
      router.replace("/espace-abonne");
      return;
    }
    const role = currentSubscriber.organizationRole ?? "member";
    if (
      pathname.includes("/organisation/equipe") &&
      !canManageOrganizationTeam(role)
    ) {
      router.replace("/espace-abonne/organisation");
      return;
    }
    if (
      pathname.includes("/organisation/facturation") &&
      !canViewOrganizationBilling(role)
    ) {
      router.replace("/espace-abonne/organisation");
    }
  }, [currentSubscriber, dataReady, pathname, router]);

  if (!dataReady || !currentSubscriber?.organizationId) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return <>{children}</>;
}
