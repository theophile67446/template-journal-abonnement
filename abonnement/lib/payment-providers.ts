import type { PlatformSettings } from "@/lib/data";

export type PaymentMethodKey = "om" | "momo" | "card";

export type PaymentProviderId =
  | "intouch"
  | "smobilePay"
  | "orangeMoneyApi"
  | "mtnMomoApi"
  | "stripe";

export interface PaymentMethodDef {
  key: PaymentMethodKey;
  field: "paymentOrangeMoneyEnabled" | "paymentMtnMomoEnabled" | "paymentCreditCardEnabled";
  providersField: "paymentProvidersOm" | "paymentProvidersMomo" | "paymentProvidersCard";
  name: string;
  description: string;
  logoUri: string;
  color: string;
  /** Strings used in `Subscription.paymentMethod` to identify this method. */
  matchers: string[];
}

export const PAYMENT_METHODS: PaymentMethodDef[] = [
  {
    key: "om",
    field: "paymentOrangeMoneyEnabled",
    providersField: "paymentProvidersOm",
    name: "Orange Money",
    description: "Paiement mobile via Orange Money Cameroun",
    logoUri: "/images/operators/om.png",
    color: "#ff7900",
    matchers: ["orange", "om"],
  },
  {
    key: "momo",
    field: "paymentMtnMomoEnabled",
    providersField: "paymentProvidersMomo",
    name: "MTN Mobile Money",
    description: "Paiement mobile via MTN MoMo",
    logoUri: "/images/operators/momo.png",
    color: "#ffcc00",
    matchers: ["mtn", "momo", "mobile money"],
  },
  {
    key: "card",
    field: "paymentCreditCardEnabled",
    providersField: "paymentProvidersCard",
    name: "Carte bancaire",
    description: "Visa, Mastercard et autres cartes de crédit",
    logoUri: "/images/operators/card.webp",
    color: "#1e3a8a",
    matchers: ["card", "carte", "visa", "mastercard"],
  },
];

export interface PaymentProviderDef {
  id: PaymentProviderId;
  name: string;
  description: string;
  /** Methods supported. */
  methods: PaymentMethodKey[];
  /** Required config fields (read from settings.paymentProviderConfigs[id]) */
  requiredFields: string[];
}

export const PAYMENT_PROVIDERS: PaymentProviderDef[] = [
  {
    id: "smobilePay",
    name: "S-Money / SmobilePay (Maviance)",
    description: "Agrégateur Maviance pour Orange Money et MTN MoMo",
    methods: ["om", "momo"],
    requiredFields: ["apiKey", "merchantId"],
  },
  {
    id: "intouch",
    name: "InTouch",
    description: "Agrégateur InTouch pour Orange Money et MTN MoMo",
    methods: ["om", "momo"],
    requiredFields: ["apiKey", "merchantId"],
  },
  {
    id: "orangeMoneyApi",
    name: "Orange Money API",
    description: "API officielle Orange Money",
    methods: ["om"],
    requiredFields: ["apiKey", "merchantId"],
  },
  {
    id: "mtnMomoApi",
    name: "MTN Mobile Money API",
    description: "API officielle MTN MoMo",
    methods: ["momo"],
    requiredFields: ["apiKey", "subscriptionKey", "userId"],
  },
  {
    id: "stripe",
    name: "Stripe",
    description: "Paiement par carte bancaire international",
    methods: ["card"],
    requiredFields: ["publishableKey", "secretKey"],
  },
];

export function providersForMethod(method: PaymentMethodKey): PaymentProviderDef[] {
  return PAYMENT_PROVIDERS.filter((p) => p.methods.includes(method));
}

export function getMethodByKey(key: string | undefined): PaymentMethodDef | undefined {
  return PAYMENT_METHODS.find((m) => m.key === key);
}

/** Returns true if every required field is non-empty in settings. */
export function isProviderConfigured(
  providerId: PaymentProviderId,
  settings: PlatformSettings
): boolean {
  const def = PAYMENT_PROVIDERS.find((p) => p.id === providerId);
  if (!def) return false;
  const cfg = (settings.paymentProviderConfigs?.[providerId] ?? {}) as Record<string, string>;
  return def.requiredFields.every((f) => Boolean(cfg[f] && cfg[f].trim()));
}

/** Match a Subscription.paymentMethod string to a PaymentMethodKey. */
export function detectMethodKey(paymentMethodString: string | undefined): PaymentMethodKey | null {
  if (!paymentMethodString) return null;
  const lc = paymentMethodString.toLowerCase();
  for (const m of PAYMENT_METHODS) {
    if (m.matchers.some((needle) => lc.includes(needle))) return m.key;
  }
  return null;
}
