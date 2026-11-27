"use client";

import { useId, useRef, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { type SopecamProduct } from "@/lib/sopecam-offer/content";

interface FormValues {
  fullName: string;
  email: string;
  phone: string;
  companyWebsite: string; // honeypot
}

interface PromoteLeadFormProps {
  product: SopecamProduct;
  onSuccess: () => void;
}

type SubmitState = "idle" | "submitting" | "success" | "error";

const CATEGORY_LABELS: Record<string, string> = {
  abonnement:    "Abonnement numérique",
  pub_meta:      "Publicité Meta",
  prestation:    "Prestation",
  offre_speciale: "Offre spéciale",
};

function validate(values: FormValues): Partial<Record<keyof FormValues, string>> {
  const errors: Partial<Record<keyof FormValues, string>> = {};
  if (!values.fullName.trim() || values.fullName.trim().length < 2) {
    errors.fullName = "Veuillez saisir votre nom complet (min. 2 caractères).";
  }
  if (!values.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Adresse email invalide.";
  }
  const digits = values.phone.replace(/\D/g, "");
  if (digits.length < 8) {
    errors.phone = "Numéro de téléphone invalide (min. 8 chiffres).";
  }
  return errors;
}

/**
 * Formulaire court de souscription — 3 champs + récap produit + honeypot.
 * UX : submit disabled si produit absent, loader pendant envoi, écran succès après.
 */
export default function PromoteLeadForm({ product, onSuccess }: PromoteLeadFormProps) {
  const uid = useId();
  const firstInputRef = useRef<HTMLInputElement>(null);

  const [values, setValues] = useState<FormValues>({
    fullName: "",
    email: "",
    phone: "",
    companyWebsite: "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues, string>>>({});
  const [submitState, setSubmitState] = useState<SubmitState>("idle");
  const [apiError, setApiError] = useState<string>("");

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    // Efface l'erreur du champ dès que l'utilisateur tape
    if (errors[name as keyof FormValues]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    // Honeypot : si rempli, simuler succès silencieusement
    if (values.companyWebsite) {
      setSubmitState("success");
      return;
    }

    const fieldErrors = validate(values);
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      // Focus sur le premier champ en erreur
      firstInputRef.current?.focus();
      return;
    }

    setSubmitState("submitting");
    setApiError("");

    try {
      const res = await fetch("/api/promote/subscription-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName:        values.fullName.trim(),
          email:           values.email.trim(),
          phone:           values.phone.trim(),
          productCode:     product.code,
          productLabel:    product.label,
          productCategory: product.category,
          priceLabel:      product.priceLabel,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const msg = data?.error ?? `Erreur ${res.status}`;
        throw new Error(msg);
      }

      setSubmitState("success");
      onSuccess();
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue. Veuillez réessayer ou contacter directement la SOPECAM."
      );
      setSubmitState("error");
    }
  }

  // — Écran succès —
  if (submitState === "success") {
    return (
      <div className="flex flex-col items-center gap-4 py-8 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#f0fff4]">
          <CheckCircle2 className="h-9 w-9 text-[#066833]" aria-hidden="true" />
        </div>
        <div>
          <p className="text-lg font-bold text-[#1D2939]">
            Votre demande a bien été enregistrée
          </p>
          <p className="mt-2 text-sm text-[#475467]">
            Un accusé de réception vous a été envoyé par email.
          </p>
          <p className="mt-1 text-sm text-[#475467]">
            Notre équipe commerciale vous contactera dans les meilleurs délais.
          </p>
        </div>
        <button
          type="button"
          onClick={onSuccess}
          className="mt-2 rounded-md border border-gray-200 px-5 py-2 text-sm font-medium text-[#475467] transition-colors hover:bg-gray-50 hover:text-[#1D2939]"
        >
          Fermer
        </button>
      </div>
    );
  }

  const isSubmitting = submitState === "submitting";

  return (
    <form onSubmit={handleSubmit} noValidate aria-label="Formulaire de souscription">
      {/* Honeypot — caché visuellement et pour les lecteurs d'écran */}
      <input
        type="text"
        name="companyWebsite"
        value={values.companyWebsite}
        onChange={handleChange}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute left-[-9999px] h-0 w-0 overflow-hidden opacity-0"
      />

      {/* Récap produit — non éditable */}
      <div className="mb-5 rounded-lg border border-[#066833]/20 bg-[#f0fff4]/60 px-4 py-3.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#066833]">
          Offre sélectionnée
        </p>
        <p className="mt-1 font-semibold text-[#1D2939]">{product.label}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <span className="text-sm text-[#475467]">{product.priceLabel}</span>
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-[#667085]">
            {CATEGORY_LABELS[product.category] ?? product.category}
          </span>
        </div>
      </div>

      {/* Champs */}
      <div className="space-y-4">
        {/* Nom complet */}
        <div>
          <label
            htmlFor={`${uid}-fullName`}
            className="mb-1.5 block text-sm font-medium text-[#1D2939]"
          >
            Nom complet <span className="text-red-500" aria-hidden="true">*</span>
          </label>
          <input
            ref={firstInputRef}
            id={`${uid}-fullName`}
            name="fullName"
            type="text"
            autoComplete="name"
            required
            placeholder="Jean Dupont"
            value={values.fullName}
            onChange={handleChange}
            disabled={isSubmitting}
            aria-describedby={errors.fullName ? `${uid}-fullName-error` : undefined}
            aria-invalid={!!errors.fullName}
            className={[
              "w-full rounded-md border px-3.5 py-2.5 text-sm text-[#1D2939] placeholder-gray-400 transition-colors",
              "focus:outline-none focus:ring-2 focus:ring-[#066833] focus:ring-offset-0",
              "disabled:cursor-not-allowed disabled:opacity-60",
              errors.fullName
                ? "border-red-400 bg-red-50"
                : "border-gray-300 bg-white hover:border-gray-400",
            ]
              .filter(Boolean)
              .join(" ")}
          />
          {errors.fullName && (
            <p
              id={`${uid}-fullName-error`}
              role="alert"
              className="mt-1.5 text-xs text-red-600"
            >
              {errors.fullName}
            </p>
          )}
        </div>

        {/* Email */}
        <div>
          <label
            htmlFor={`${uid}-email`}
            className="mb-1.5 block text-sm font-medium text-[#1D2939]"
          >
            Adresse email <span className="text-red-500" aria-hidden="true">*</span>
          </label>
          <input
            id={`${uid}-email`}
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="jean@example.com"
            value={values.email}
            onChange={handleChange}
            disabled={isSubmitting}
            aria-describedby={errors.email ? `${uid}-email-error` : undefined}
            aria-invalid={!!errors.email}
            className={[
              "w-full rounded-md border px-3.5 py-2.5 text-sm text-[#1D2939] placeholder-gray-400 transition-colors",
              "focus:outline-none focus:ring-2 focus:ring-[#066833] focus:ring-offset-0",
              "disabled:cursor-not-allowed disabled:opacity-60",
              errors.email
                ? "border-red-400 bg-red-50"
                : "border-gray-300 bg-white hover:border-gray-400",
            ]
              .filter(Boolean)
              .join(" ")}
          />
          {errors.email && (
            <p
              id={`${uid}-email-error`}
              role="alert"
              className="mt-1.5 text-xs text-red-600"
            >
              {errors.email}
            </p>
          )}
        </div>

        {/* Téléphone */}
        <div>
          <label
            htmlFor={`${uid}-phone`}
            className="mb-1.5 block text-sm font-medium text-[#1D2939]"
          >
            Téléphone <span className="text-red-500" aria-hidden="true">*</span>
          </label>
          <input
            id={`${uid}-phone`}
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            placeholder="+237 6 XX XX XX XX"
            value={values.phone}
            onChange={handleChange}
            disabled={isSubmitting}
            aria-describedby={`${uid}-phone-hint`}
            aria-invalid={!!errors.phone}
            className={[
              "w-full rounded-md border px-3.5 py-2.5 text-sm text-[#1D2939] placeholder-gray-400 transition-colors",
              "focus:outline-none focus:ring-2 focus:ring-[#066833] focus:ring-offset-0",
              "disabled:cursor-not-allowed disabled:opacity-60",
              errors.phone
                ? "border-red-400 bg-red-50"
                : "border-gray-300 bg-white hover:border-gray-400",
            ]
              .filter(Boolean)
              .join(" ")}
          />
          <p id={`${uid}-phone-hint`} className="mt-1 text-xs text-[#667085]">
            Ex.&nbsp;+237 6 XX XX XX XX
          </p>
          {errors.phone && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.phone}
            </p>
          )}
        </div>
      </div>

      {/* Erreur API */}
      {submitState === "error" && apiError && (
        <div
          role="alert"
          className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {apiError}
        </div>
      )}

      {/* Submit */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-[#066833] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0A8A43] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#066833] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Envoi en cours…
          </>
        ) : (
          "Envoyer ma demande de souscription"
        )}
      </button>

      <p className="mt-3 text-center text-xs text-[#667085]">
        Champs marqués <span className="text-red-500">*</span> obligatoires
      </p>
    </form>
  );
}
