import type { Metadata, Viewport } from "next";
import { Inter, Merriweather } from "next/font/google";
import "./globals.css";
import { Providers }           from "./providers";
import { getLocale, getDictionary } from "@/i18n/server";

const inter = Inter({
  variable: "--font-inter",
  subsets:  ["latin"],
  display:  "swap",
});

const merriweather = Merriweather({
  variable: "--font-merriweather",
  subsets:  ["latin"],
  weight:   ["300", "400", "700", "900"],
  display:  "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title:       "Cameroon Tribune — Le quotidien national du Cameroun",
  description: "Cameroon Tribune, le quotidien national d'information du Cameroun. Politique, économie, société, sports, culture, international et plus encore.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale   = await getLocale();
  const messages = await getDictionary(locale);

  return (
    <html
      lang={locale}
      className={`${inter.variable} ${merriweather.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <Providers locale={locale} initialMessages={messages}>
          {children}
        </Providers>
      </body>
    </html>
  );
}

