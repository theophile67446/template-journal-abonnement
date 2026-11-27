export const LANDING_ASSETS = {
  ctCover1:
    "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/ct-cover-1-hBFrS6SwdxoB4iT9rjmrbf.webp",
};

export interface SubscriptionOffer {
  id: string;
  name: string;
  duration: string;
  durationMonths: number;
  price: string;
  priceNum: number;
  active: boolean;
  description: string;
  billingType?: "individual" | "organization" | "both";
  defaultSeatCount?: number;
  pricePerSeat?: number;
  maxSeats?: number;
}

export function formatCurrency(value: number): string {
  return `${value.toLocaleString("fr-FR")} FCFA`;
}

export function parseCurrencyAmount(value: string | number | null | undefined): number {
  if (typeof value === "number" && Number.isFinite(value)) return Math.max(0, Math.round(value));
  const numeric = String(value ?? "").replace(/[^\d]/g, "");
  return numeric ? Math.max(0, Number.parseInt(numeric, 10)) : 0;
}

export function getInitials(name: string): string {
  return (name ?? "")
    .split(" ")
    .map((chunk) => chunk[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
