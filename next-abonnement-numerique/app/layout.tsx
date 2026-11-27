import type { Metadata, Viewport } from "next";
import { Manrope, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const manrope = Manrope({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "https://abonnement-cameroun-tribune.vercel.app");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Cameroon Tribune - Plateforme d'Abonnement Numérique",
    template: "%s | Cameroon Tribune",
  },
  description:
    "Accédez à toutes les éditions numériques du Cameroon Tribune et du magazine Nyanga. Plateforme institutionnelle de lecture premium et sécurisée.",
  keywords: [
    "Cameroon Tribune",
    "journal camerounais",
    "presse camerounaise",
    "abonnement numérique",
    "kiosque numérique",
    "Nyanga",
    "actualités Cameroun",
    "quotidien national",
  ],
  authors: [{ name: "Cameroon Tribune" }],
  creator: "Cameroon Tribune",
  publisher: "Cameroon Tribune",
  openGraph: {
    type: "website",
    locale: "fr_CM",
    url: siteUrl,
    siteName: "Cameroon Tribune - Abonnement",
    title: "Cameroon Tribune - Plateforme d'Abonnement Numérique",
    description:
      "Accédez à toutes les éditions numériques du Cameroon Tribune et du magazine Nyanga. L'information de référence, au service de l'excellence.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Cameroon Tribune - Plateforme d'Abonnement",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Cameroon Tribune - Plateforme d'Abonnement Numérique",
    description:
      "Accédez à toutes les éditions numériques du Cameroon Tribune. L'information de référence.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon-16x16.png",
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1a472a" },
    { media: "(prefers-color-scheme: dark)", color: "#1a472a" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Cameroon Tribune",
    alternateName: "CT",
    url: siteUrl,
    logo: `${siteUrl}/favicon.ico`,
    description:
      "Quotidien national du Cameroun. Plateforme d'abonnement numérique pour le Cameroon Tribune et le magazine Nyanga.",
    foundingDate: "1974",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Yaoundé",
      addressCountry: "CM",
    },
    sameAs: [
      "https://www.facebook.com/cameroontribune",
      "https://twitter.com/camaborntribune",
    ],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      availableLanguage: ["French"],
    },
  };

  const webSiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Cameroon Tribune - Abonnement",
    url: siteUrl,
    description:
      "Plateforme d'abonnement numérique du Cameroon Tribune et du magazine Nyanga.",
    publisher: {
      "@type": "Organization",
      name: "Cameroon Tribune",
    },
    inLanguage: "fr-CM",
  };

  return (
    <html
      lang="fr"
      className={`${manrope.variable} ${cormorant.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteJsonLd) }}
        />
      </head>
      <body className="min-h-screen bg-background font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
