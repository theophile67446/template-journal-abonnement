import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/connexion"],
        disallow: ["/api/", "/admin/"],
      },
      {
        userAgent: "Googlebot",
        allow: ["/", "/connexion", "/espace-abonne/kiosque"],
        disallow: ["/api/", "/admin/"],
      },
    ],
    sitemap: "https://abonnement.cameroontribune.cm/sitemap.xml",
  };
}
