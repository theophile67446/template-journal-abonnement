import { describe, expect, it } from "vitest";
import { buildOrganizationStrapiPayload } from "@/lib/organization-admin-payload";

describe("lib/organization-admin-payload", () => {
  it("n'envoie pas les champs Phase 4 vides", () => {
    const payload = buildOrganizationStrapiPayload({
      name: "Test SA",
      category: "entreprise",
      emailDomains: [],
      deviceLimit: null,
      samlEnabled: false,
      isActive: true,
    });
    expect(payload.name).toBe("Test SA");
    expect(payload).not.toHaveProperty("emailDomains");
    expect(payload).not.toHaveProperty("deviceLimit");
  });

  it("inclut domaines et quota si renseignés", () => {
    const payload = buildOrganizationStrapiPayload({
      name: "ACME",
      category: "entreprise",
      emailDomains: ["acme.cm"],
      deviceLimit: 5,
      samlEnabled: true,
      samlMetadataUrl: "https://idp.example/metadata",
    });
    expect(payload.emailDomains).toEqual(["acme.cm"]);
    expect(payload.deviceLimit).toBe(5);
    expect(payload.samlEnabled).toBe(true);
    expect(payload.samlMetadataUrl).toBe("https://idp.example/metadata");
  });

  it("parse emailDomains depuis texte multiligne", () => {
    const payload = buildOrganizationStrapiPayload({
      name: "Org",
      emailDomains: "foo.cm\n@bar.cm",
    });
    expect(payload.emailDomains).toEqual(["foo.cm", "bar.cm"]);
  });
});
