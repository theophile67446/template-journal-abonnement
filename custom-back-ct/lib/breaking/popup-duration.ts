const TO_STORAGE: Record<string, string> = {
  "5": "sec_5",
  "10": "sec_10",
  "15": "sec_15",
  permanent: "permanent",
};

const FROM_STORAGE: Record<string, string> = {
  sec_5: "5",
  sec_10: "10",
  sec_15: "15",
  permanent: "permanent",
  "5": "5",
  "10": "10",
  "15": "15",
};

export function popupDurationToStorage(value: unknown): string {
  const key = String(value ?? "10");
  return TO_STORAGE[key] ?? "sec_10";
}

export function popupDurationFromStorage(value: unknown): string {
  const key = String(value ?? "10");
  return FROM_STORAGE[key] ?? "10";
}

export function normalizeBreakingEntry<T extends Record<string, unknown>>(entry: T): T {
  if (entry.popupDurationSec !== undefined) {
    return {
      ...entry,
      popupDurationSec: popupDurationFromStorage(entry.popupDurationSec),
    };
  }
  return entry;
}

export function prepareBreakingPayload(data: Record<string, unknown>): Record<string, unknown> {
  const out = { ...data };
  if (out.popupDurationSec !== undefined) {
    out.popupDurationSec = popupDurationToStorage(out.popupDurationSec);
  }
  return out;
}
