"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Crown,
  Eye,
  EyeOff,
  X,
  Loader2,
  Lock,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from "lucide-react";

import {
  buildForgotPasswordUrl,
  buildLoginUrl,
  buildSubscriptionOffersUrl,
} from "@/lib/abonnementLinks";
import { useI18n } from "@/i18n/client";

interface PremiumLoginModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  articleTitle?: string;
  returnPath?: string;
}

export default function PremiumLoginModal({
  open,
  onClose,
  onSuccess,
  articleTitle,
  returnPath = "/",
}: PremiumLoginModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const portalLoginHref = buildLoginUrl(returnPath);
  const offersHref = buildSubscriptionOffersUrl();
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;

    const previousActive = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        if (!loading) handleClose();
      }

      if (event.key !== "Tab" || !dialogRef.current) return;

      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousActive?.focus();
    };
  }, [open, loading]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError(t("premiumLoginModal.errors.fillFields"));
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error ?? t("premiumLoginModal.errors.invalidCredentials"));
        return;
      }
      setSuccess(true);
      setTimeout(() => {
        onSuccess();
        handleClose();
        setSuccess(false);
        setEmail("");
        setPassword("");
      }, 800);
    } catch {
      setError(t("premiumLoginModal.errors.networkError"));
    } finally {
      setLoading(false);
    }
  }

  function handleClose() {
    if (loading) return;
    setError(null);
    setSuccess(false);
    onClose();
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={(e) => e.target === e.currentTarget && handleClose()}
          role="presentation"
        >
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.22 }}
            className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden outline-none"
            role="dialog"
            aria-modal="true"
            aria-labelledby="premium-login-title"
          >
            <div className="h-1 bg-gradient-to-r from-[#0A8A43] via-[#E8C21A] to-[#F21F26]" />

            <button
              type="button"
              onClick={handleClose}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-[#667085] hover:bg-gray-200 transition-colors z-10"
              aria-label={t("premiumLoginModal.aria.close")}
            >
              <X className="w-4 h-4" />
            </button>

            <div className="p-8">
              <div className="text-center mb-7">
                <div className="w-16 h-16 bg-[#FFFBEB] border-2 border-[#E8C21A]/40 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
                  <Crown className="w-8 h-8 text-[#B8960A]" />
                </div>
                <h2
                  id="premium-login-title"
                  className="text-xl font-black text-[#1D2939] mb-1"
                >
                  {t("premiumLoginModal.header.title")}
                </h2>
                {articleTitle ? (
                  <p className="text-sm text-[#667085] leading-snug line-clamp-2">
                    {t("premiumLoginModal.header.readArticle")}&nbsp;
                    <span className="font-semibold text-[#1D2939]">
                      &laquo;&nbsp;{articleTitle}&nbsp;&raquo;
                    </span>
                  </p>
                ) : (
                  <p className="text-sm text-[#667085]">
                    {t("premiumLoginModal.header.connectToAccess")}
                  </p>
                )}
              </div>

              {success ? (
                <div className="flex flex-col items-center gap-3 py-6 text-center">
                  <CheckCircle2 className="w-12 h-12 text-[#0A8A43]" />
                  <p className="font-bold text-[#0A8A43]">{t("premiumLoginModal.success.title")}</p>
                  <p className="text-sm text-[#667085]">
                    {t("premiumLoginModal.success.desc")}
                  </p>
                </div>
              ) : (
                <>
                  <a
                    href={portalLoginHref}
                    className="mb-4 w-full inline-flex items-center justify-center gap-2 h-11 border-2 border-[#0A8A43] text-[#0A8A43] hover:bg-[#F0FFF4] font-bold rounded-xl transition-colors text-sm no-underline"
                  >
                    <ExternalLink className="w-4 h-4" />
                    {t("premiumLoginModal.form.loginViaPortal")}
                  </a>

                  <div className="relative mb-4">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-gray-200" />
                    </div>
                    <div className="relative flex justify-center text-[10px] uppercase tracking-widest">
                      <span className="bg-white px-3 text-[#98A2B3] font-bold">
                        {t("premiumLoginModal.form.orWithEmail")}
                      </span>
                    </div>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    {error && (
                      <div
                        className="flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-200 rounded-xl text-sm"
                        role="alert"
                      >
                        <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                        <span className="text-red-700">{error}</span>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="premium-login-email"
                        className="block text-[11px] font-black tracking-widest text-[#667085] uppercase mb-1.5"
                      >
                        {t("premiumLoginModal.form.email")}
                      </label>
                      <input
                        id="premium-login-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setError(null);
                        }}
                        placeholder={t("premiumLoginModal.form.emailPlaceholder")}
                        required
                        className="w-full h-11 px-4 border border-gray-200 rounded-xl text-[#1D2939] text-sm focus:outline-none focus:border-[#0A8A43] focus:ring-2 focus:ring-[#0A8A43]/10 transition"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="premium-login-password"
                        className="block text-[11px] font-black tracking-widest text-[#667085] uppercase mb-1.5"
                      >
                        {t("premiumLoginModal.form.password")}
                      </label>
                      <div className="relative">
                        <input
                          id="premium-login-password"
                          type={showPwd ? "text" : "password"}
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            setError(null);
                          }}
                          placeholder={t("premiumLoginModal.form.passwordPlaceholder")}
                          required
                          className="w-full h-11 px-4 pr-11 border border-gray-200 rounded-xl text-[#1D2939] text-sm focus:outline-none focus:border-[#0A8A43] focus:ring-2 focus:ring-[#0A8A43]/10 transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPwd(!showPwd)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#1D2939]"
                          tabIndex={-1}
                          aria-label={
                            showPwd
                              ? t("premiumLoginModal.aria.hidePassword")
                              : t("premiumLoginModal.aria.showPassword")
                          }
                        >
                          {showPwd ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full h-12 bg-[#0A8A43] hover:bg-[#066833] disabled:opacity-60 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2 text-sm shadow-md"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> {t("premiumLoginModal.form.connecting")}
                        </>
                      ) : (
                        <>
                          <Lock className="w-4 h-4" /> {t("premiumLoginModal.form.connect")}
                        </>
                      )}
                    </button>
                  </form>
                </>
              )}

              {!success && (
                <div className="mt-5 pt-5 border-t border-gray-100 flex flex-col items-center gap-2 text-xs text-[#667085]">
                  <span>
                    {t("premiumLoginModal.footer.notSubscribed")}{" "}
                    <a
                      href={offersHref}
                      className="text-[#0A8A43] font-bold hover:underline"
                    >
                      {t("premiumLoginModal.footer.seeOffers")}
                    </a>
                  </span>
                  <a
                    href={buildForgotPasswordUrl()}
                    className="text-[#667085] hover:text-[#1D2939] hover:underline"
                  >
                    {t("premiumLoginModal.footer.forgotPassword")}
                  </a>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
