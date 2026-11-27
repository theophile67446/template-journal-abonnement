"use client";

import { useEffect, useState } from "react";

export interface InvoiceItem {
  id: string;
  date?: string;
  description?: string;
  amount?: string;
  status?: string;
  provider?: string;
  phone?: string;
  paidAt?: string;
}

export interface PaymentItem {
  id: string;
  date?: string;
  amount?: string;
  currency?: string;
  provider?: string;
  method?: string;
  status?: string;
  phone?: string;
  providerReference?: string;
}

export interface UserPreferences {
  newEditionNotificationChannel: "email" | "whatsapp";
  preferredResetChannel: "email" | "sms" | "whatsapp";
}

export interface DeviceStatus {
  limit: number;
  count: number;
  personalCount: number;
  registered: boolean;
  limitReached: boolean;
  cooldownEndsAt: string | null;
}

export interface UseAccountExtrasResult {
  invoices: InvoiceItem[];
  payments: PaymentItem[];
  preferences: UserPreferences | null;
  devices: DeviceStatus | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
  updatePreferences: (prefs: Partial<UserPreferences>) => Promise<boolean>;
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(path, { cache: "no-store", credentials: "include", ...init });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function useAccountExtras(): UseAccountExtrasResult {
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [devices, setDevices] = useState<DeviceStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    async function load() {
      const [invoicesRes, paymentsRes, prefsRes, devicesRes] = await Promise.all([
        fetchJson<{ ok: boolean; items?: InvoiceItem[] }>("/api/user/invoices"),
        fetchJson<{ ok: boolean; items?: PaymentItem[] }>("/api/user/payments"),
        fetchJson<{ ok: boolean; preferences?: UserPreferences }>("/api/user/preferences"),
        fetchJson<{ ok: boolean; devices?: DeviceStatus }>("/api/user/devices"),
      ]);

      if (cancelled) return;

      const anyFailed =
        invoicesRes?.ok === false ||
        paymentsRes?.ok === false ||
        prefsRes?.ok === false ||
        devicesRes?.ok === false;

      if (anyFailed) {
        setError("Certaines données du compte n'ont pas pu être chargées.");
      }

      setInvoices(invoicesRes?.items || []);
      setPayments(paymentsRes?.items || []);
      setPreferences(prefsRes?.preferences || null);
      setDevices(devicesRes?.devices || null);
      setLoading(false);
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const updatePreferences = async (prefs: Partial<UserPreferences>): Promise<boolean> => {
    const current = preferences;
    const next: UserPreferences = {
      newEditionNotificationChannel: prefs.newEditionNotificationChannel ?? current?.newEditionNotificationChannel ?? "email",
      preferredResetChannel: prefs.preferredResetChannel ?? current?.preferredResetChannel ?? "email",
    };

    const res = await fetchJson<{ ok: boolean }>("/api/user/preferences", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
    });

    if (res?.ok) {
      setPreferences(next);
      return true;
    }
    return false;
  };

  return {
    invoices,
    payments,
    preferences,
    devices,
    loading,
    error,
    refetch: () => setRefreshKey((k) => k + 1),
    updatePreferences,
  };
}
