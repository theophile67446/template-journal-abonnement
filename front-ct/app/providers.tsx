"use client";

import { ThemeProvider }   from "@/contexts/ThemeContext";
import { Toaster }         from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import ErrorBoundary       from "@/components/ErrorBoundary";
import ScrollToTop         from "@/components/ScrollToTop";
import TopProgressBar      from "@/components/TopProgressBar";
import { I18nProvider }    from "@/i18n/client";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";

export function Providers({
  children,
  locale          = DEFAULT_LOCALE,
  initialMessages = {},
}: {
  children:         React.ReactNode;
  locale?:          Locale;
  initialMessages?: Record<string, any>;
}) {
  return (
    <I18nProvider initialLocale={locale} initialMessages={initialMessages}>
      <ErrorBoundary>
        <ThemeProvider>
          <TooltipProvider>
            <TopProgressBar />
            {children}
            <Toaster />
            <ScrollToTop />
          </TooltipProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </I18nProvider>
  );
}
