import { formatFrDate, parseFrDate } from "@/lib/helpers";
import type { Subscription } from "@/lib/types";

export type RenewalMode = "new" | "stack" | "blocked";

export type RenewalBlockedReason =
  | "subscriber_suspended"
  | "subscription_suspended"
  | "renewal_too_early"
  | "renewal_pending";

export interface RenewalStrategy {
  mode: RenewalMode;
  startDate: string;
  anchor: Subscription | null;
  anchorEndDate: string | null;
  blockedReason: RenewalBlockedReason | null;
  forcedImmediate: boolean;
  eligibleRenewalDate?: string | null;
  daysUntilRenewal?: number | null;
}

export interface ResolveRenewalParams {
  subscriberId: string;
  subscriptions: Subscription[];
  today?: Date;
  subscriberStatus?: string | null;
  hasPendingRenewal?: boolean;
  renewalWindowDays?: number;
}

function startOfDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function addOneDay(dateStr: string): string {
  const next = parseFrDate(dateStr);
  next.setDate(next.getDate() + 1);
  return formatFrDate(next);
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function diffDays(from: Date, to: Date): number {
  return Math.ceil((startOfDay(to).getTime() - startOfDay(from).getTime()) / 86400000);
}

export function findAnchorSubscription(
  subscriptions: Subscription[],
  subscriberId: string,
  options: { today?: Date } = {}
): Subscription | null {
  const today = startOfDay(options.today ?? new Date());

  const candidates = subscriptions.filter((sub) => {
    if (sub.subscriberId !== subscriberId) return false;
    const s = sub.status as string;
    if (s === "suspendu" || s === "expiré" || s === "annulé") return false;
    if (!sub.endDate || !sub.endDate.trim()) return false;
    const endDate = startOfDay(parseFrDate(sub.endDate));
    return endDate >= today;
  });

  if (candidates.length === 0) return null;
  candidates.sort(
    (a, b) => parseFrDate(b.endDate).getTime() - parseFrDate(a.endDate).getTime()
  );
  return candidates[0];
}

export function resolveRenewalStrategy(params: ResolveRenewalParams): RenewalStrategy {
  const today = params.today ?? new Date();
  const todayStr = formatFrDate(today);
  const renewalWindowDays = params.renewalWindowDays ?? 60;

  if (params.hasPendingRenewal) {
    return {
      mode: "blocked",
      startDate: todayStr,
      anchor: null,
      anchorEndDate: null,
      blockedReason: "renewal_pending",
      forcedImmediate: false,
      eligibleRenewalDate: null,
      daysUntilRenewal: null,
    };
  }

  if (params.subscriberStatus === "suspendu") {
    return {
      mode: "blocked",
      startDate: todayStr,
      anchor: null,
      anchorEndDate: null,
      blockedReason: "subscriber_suspended",
      forcedImmediate: false,
      eligibleRenewalDate: null,
      daysUntilRenewal: null,
    };
  }

  const anchor = findAnchorSubscription(params.subscriptions, params.subscriberId, { today });

  if (anchor && anchor.status === "suspendu") {
    return {
      mode: "blocked",
      startDate: todayStr,
      anchor,
      anchorEndDate: anchor.endDate,
      blockedReason: "subscription_suspended",
      forcedImmediate: false,
      eligibleRenewalDate: null,
      daysUntilRenewal: null,
    };
  }

  if (anchor) {
    const anchorEnd = startOfDay(parseFrDate(anchor.endDate));
    const daysUntilExpiry = diffDays(today, anchorEnd);
    if (daysUntilExpiry > renewalWindowDays) {
      const eligibleDate = addDays(anchorEnd, -renewalWindowDays);
      return {
        mode: "blocked",
        startDate: todayStr,
        anchor,
        anchorEndDate: anchor.endDate,
        blockedReason: "renewal_too_early",
        forcedImmediate: false,
        eligibleRenewalDate: formatFrDate(eligibleDate),
        daysUntilRenewal: diffDays(today, eligibleDate),
      };
    }
  }

  if (anchor) {
    return {
      mode: "stack",
      startDate: addOneDay(anchor.endDate),
      anchor,
      anchorEndDate: anchor.endDate,
      blockedReason: null,
      forcedImmediate: false,
      eligibleRenewalDate: null,
      daysUntilRenewal: null,
    };
  }

  return {
    mode: "new",
    startDate: todayStr,
    anchor: null,
    anchorEndDate: null,
    blockedReason: null,
    forcedImmediate: false,
    eligibleRenewalDate: null,
    daysUntilRenewal: null,
  };
}
