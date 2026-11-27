export interface PurchasedEditionRecord {
  editionId: string;
  transactionId: string;
  paymentMethod: string;
  purchasedAt: string;
}

const STORAGE_KEY = "ct_purchased_editions";
const EVENT_NAME = "ct:purchased-editions-updated";

function isBrowser() {
  return typeof window !== "undefined";
}

function normalizeRecords(value: unknown): PurchasedEditionRecord[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is PurchasedEditionRecord => {
    return Boolean(
      item &&
        typeof item === "object" &&
        "editionId" in item &&
        "transactionId" in item &&
        "paymentMethod" in item &&
        "purchasedAt" in item
    );
  });
}

export function getPurchasedEditionRecords(): PurchasedEditionRecord[] {
  if (!isBrowser()) {
    return [];
  }

  try {
    const rawValue = window.localStorage.getItem(STORAGE_KEY);

    if (!rawValue) {
      return [];
    }

    return normalizeRecords(JSON.parse(rawValue));
  } catch {
    return [];
  }
}

export function getPurchasedEditionIds() {
  return getPurchasedEditionRecords().map((record) => record.editionId);
}

export function hasEditionAccess(editionId: string) {
  return getPurchasedEditionIds().includes(editionId);
}

export function grantEditionAccess(record: PurchasedEditionRecord) {
  if (!isBrowser()) {
    return;
  }

  const nextRecords = [
    record,
    ...getPurchasedEditionRecords().filter((item) => item.editionId !== record.editionId),
  ];

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextRecords));
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: nextRecords }));
}

export function subscribeToEditionAccess(callback: () => void) {
  if (!isBrowser()) {
    return () => undefined;
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      callback();
    }
  };

  const handleUpdate = () => callback();

  window.addEventListener("storage", handleStorage);
  window.addEventListener(EVENT_NAME, handleUpdate);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(EVENT_NAME, handleUpdate);
  };
}
