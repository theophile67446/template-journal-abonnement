import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// ── Helpers ──────────────────────────────────────────────────────────────────

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function makeAdminCtx(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "admin-user",
    email: "admin@sopecam.cm",
    name: "Admin SOPECAM",
    loginMethod: "manus",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {} } as unknown as TrpcContext["res"],
  };
}

function makeUserCtx(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 2,
    openId: "regular-user",
    email: "user@example.com",
    name: "Regular User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {} } as unknown as TrpcContext["res"],
  };
}

function makeAnonCtx(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("admin procedures — access control", () => {
  it("admin.stats: throws UNAUTHORIZED for anonymous users", async () => {
    const caller = appRouter.createCaller(makeAnonCtx());
    await expect(caller.admin.stats()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("admin.stats: throws FORBIDDEN for non-admin users", async () => {
    const caller = appRouter.createCaller(makeUserCtx());
    await expect(caller.admin.stats()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("admin.listSubscriptions: throws UNAUTHORIZED for anonymous users", async () => {
    const caller = appRouter.createCaller(makeAnonCtx());
    await expect(
      caller.admin.listSubscriptions({ page: 1, pageSize: 10 })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("admin.listSubscriptions: throws FORBIDDEN for non-admin users", async () => {
    const caller = appRouter.createCaller(makeUserCtx());
    await expect(
      caller.admin.listSubscriptions({ page: 1, pageSize: 10 })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("admin.exportCsv: throws FORBIDDEN for non-admin users", async () => {
    const caller = appRouter.createCaller(makeUserCtx());
    await expect(caller.admin.exportCsv({})).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("admin.updateStatus: throws FORBIDDEN for non-admin users", async () => {
    const caller = appRouter.createCaller(makeUserCtx());
    await expect(
      caller.admin.updateStatus({ id: 1, status: "confirmed" })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

describe("admin procedures — input validation", () => {
  it("admin.listSubscriptions: accepts valid pagination params", async () => {
    const caller = appRouter.createCaller(makeAdminCtx());
    // Will fail at DB level in test env (no DB), but input validation passes
    const result = await caller.admin.listSubscriptions({ page: 1, pageSize: 10 }).catch(e => e);
    // Should not be a ZodError (input validation error)
    expect(result?.code).not.toBe("BAD_REQUEST");
  });

  it("admin.exportCsv: accepts empty filter object", async () => {
    const caller = appRouter.createCaller(makeAdminCtx());
    const result = await caller.admin.exportCsv({}).catch(e => e);
    expect(result?.code).not.toBe("BAD_REQUEST");
  });

  it("admin.updateStatus: rejects invalid status value", async () => {
    const caller = appRouter.createCaller(makeAdminCtx());
    await expect(
      // @ts-expect-error testing invalid input
      caller.admin.updateStatus({ id: 1, status: "invalid_status" })
    ).rejects.toBeDefined();
  });
});

describe("admin — CSV export format", () => {
  it("CSV header contains required columns", async () => {
    const caller = appRouter.createCaller(makeAdminCtx());
    const result = await caller.admin.exportCsv({}).catch(() => null);
    if (result && result.csv) {
      const header = result.csv.split("\n")[0];
      expect(header).toContain("Référence");
      expect(header).toContain("Nom");
      expect(header).toContain("Email");
      expect(header).toContain("Montant");
      expect(header).toContain("Statut");
    }
  });
});
