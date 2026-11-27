import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { COOKIE_NAME } from "@shared/const";
import * as db from "../db";
import { verifySessionToken } from "../services/authService";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: Omit<User, "passwordHash"> | null;
};

function sanitizeUser(user: User): Omit<User, "passwordHash"> {
  const { passwordHash: _ignored, ...safeUser } = user;
  return safeUser;
}

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: Omit<User, "passwordHash"> | null = null;

  try {
    const token = opts.req.cookies?.[COOKIE_NAME];
    const session = token ? await verifySessionToken(token) : null;

    if (session) {
      const dbUser = await db.getUserById(session.userId);
      if (dbUser) {
        user = sanitizeUser(dbUser);
      }
    }
  } catch (error) {
    // Authentication is optional for public procedures.
    user = null;
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
  };
}
