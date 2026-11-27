import { describe, expect, it } from "vitest";
import {
  extractEmailDomain,
  findOrganizationByEmailDomain,
  formatEmailDomainsForInput,
  isInstitutionalSubscriberCategory,
  parseEmailDomainsInput,
} from "@/lib/organization";

describe("lib/organization", () => {
  it("parseEmailDomainsInput normalise les domaines", () => {
    expect(parseEmailDomainsInput("  @Foo.CM ; bar.cm ")).toEqual(["foo.cm", "bar.cm"]);
  });

  it("formatEmailDomainsForInput", () => {
    expect(formatEmailDomainsForInput(["a.cm", "b.cm"])).toBe("a.cm\nb.cm");
    expect(formatEmailDomainsForInput([])).toBe("");
  });

  it("extractEmailDomain", () => {
    expect(extractEmailDomain("User@Acme.CM")).toBe("acme.cm");
    expect(extractEmailDomain("invalid")).toBeNull();
  });

  it("findOrganizationByEmailDomain", () => {
    const orgs = [{ id: "org-1", emailDomains: ["acme.cm"] }];
    expect(findOrganizationByEmailDomain("x@acme.cm", orgs)).toEqual({ id: "org-1" });
    expect(findOrganizationByEmailDomain("x@other.cm", orgs)).toBeNull();
  });

  it("isInstitutionalSubscriberCategory", () => {
    expect(isInstitutionalSubscriberCategory("entreprise")).toBe(true);
    expect(isInstitutionalSubscriberCategory("personnel")).toBe(false);
  });
});
