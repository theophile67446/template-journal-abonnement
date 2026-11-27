import { dateInputToIsoEnd, dateInputToIsoStart } from "@/lib/sponsored/datetime";
import type { SponsorshipModelConfig } from "@/lib/sponsored/model-config";

export interface CampaignSchedule {
  startDate: string;
  endDate: string | null;
  boostDays: number;
  boostEndDate: string | null;
  isPermanent: boolean;
  durationDays: number;
}

function addDaysIso(dateStr: string, days: number): string {
  if (!dateStr || days <= 0) return "";
  const d = new Date(`${dateStr}T12:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function computeBoostDays(config: SponsorshipModelConfig, durationDays: number): number {
  if (config.boostMode === "fixed" && config.boostFixedDays != null) {
    return Math.min(config.boostFixedDays, durationDays);
  }
  return durationDays;
}

export function computeScheduleFromDuration(
  config: SponsorshipModelConfig,
  durationDays: number,
  startDate: string
): CampaignSchedule {
  const boostDays = computeBoostDays(config, durationDays);
  const isPermanent = config.isPermanentCampaign;
  const boostEndDate = startDate ? addDaysIso(startDate, boostDays) : null;
  const endDate =
    !isPermanent && startDate ? addDaysIso(startDate, durationDays) : null;

  return {
    startDate,
    endDate,
    boostDays,
    boostEndDate,
    isPermanent,
    durationDays,
  };
}

/** Montant HT = prix journalier × durée (jours). */
export function computeTotalPrice(pricePerDay: number, durationDays: number): number {
  if (pricePerDay <= 0 || durationDays <= 0) return 0;
  return Math.round(pricePerDay * durationDays);
}

export function fmtFrDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "-";
  return new Date(`${dateStr}T12:00:00.000Z`).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function fmtXAF(n: number): string {
  return n.toLocaleString("fr-FR") + " XAF";
}

export function scheduleToPayload(schedule: CampaignSchedule) {
  return {
    startAt: dateInputToIsoStart(schedule.startDate),
    endAt: schedule.isPermanent || !schedule.endDate ? null : dateInputToIsoEnd(schedule.endDate),
    boostDays: schedule.boostDays,
  };
}

export function commercialPackageCode(model: string, durationDays: number): string {
  return `SPM-${model}-${durationDays}J`;
}
