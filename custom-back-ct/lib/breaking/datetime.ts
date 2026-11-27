/** Helpers datetime-local ↔ ISO pour le formulaire breaking news */

export function toDatetimeLocal(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromDatetimeLocal(local?: string): string | undefined {
  if (!local) return undefined;
  const d = new Date(local);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString();
}

export function datetimeLocalMin(): string {
  const d = new Date();
  d.setSeconds(0, 0);
  d.setMinutes(d.getMinutes() + 1);
  return toDatetimeLocal(d.toISOString());
}

/** Début par défaut : prochaine heure pleine + 1 h */
export function defaultScheduleStartLocal(): string {
  const d = new Date();
  d.setMinutes(0, 0, 0);
  d.setHours(d.getHours() + 1);
  while (d.getTime() <= Date.now()) {
    d.setHours(d.getHours() + 1);
  }
  return toDatetimeLocal(d.toISOString());
}

export function addHoursToLocal(local: string, hours: number): string {
  const iso = fromDatetimeLocal(local);
  if (!iso) return local;
  const d = new Date(iso);
  d.setHours(d.getHours() + hours);
  return toDatetimeLocal(d.toISOString());
}

export function tomorrowAtLocal(hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(hour, minute, 0, 0);
  return toDatetimeLocal(d.toISOString());
}

export function isFutureLocal(local: string): boolean {
  const iso = fromDatetimeLocal(local);
  if (!iso) return false;
  return new Date(iso) > new Date();
}

export function formatScheduleLabel(local: string): string {
  const iso = fromDatetimeLocal(local);
  if (!iso) return "";
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function relativeScheduleHint(local: string): string {
  const iso = fromDatetimeLocal(local);
  if (!iso) return "";
  const diffMs = new Date(iso).getTime() - Date.now();
  if (diffMs <= 0) return "Date passée — choisissez un moment futur";
  const diffMin = Math.round(diffMs / 60_000);
  if (diffMin < 60) return `Dans ${diffMin} min`;
  const diffH = Math.round(diffMin / 60);
  if (diffH < 48) return `Dans ${diffH} h`;
  const diffD = Math.round(diffH / 24);
  return `Dans ${diffD} jour${diffD > 1 ? "s" : ""}`;
}
