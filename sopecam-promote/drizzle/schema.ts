import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, bigint } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  passwordHash: text("passwordHash"),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Table des souscriptions SOPECAM
export const subscriptions = mysqlTable("subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  // Numéro de référence unique
  reference: varchar("reference", { length: 32 }).notNull().unique(),
  // Type d'offre
  offerType: mysqlEnum("offerType", ["subscription", "advertising"]).notNull(),
  // Informations personnelles
  firstName: varchar("firstName", { length: 100 }).notNull(),
  lastName: varchar("lastName", { length: 100 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  phone: varchar("phone", { length: 30 }).notNull(),
  city: varchar("city", { length: 100 }).notNull(),
  company: varchar("company", { length: 200 }),
  // Détails de l'offre (JSON sérialisé)
  offerDetails: text("offerDetails").notNull(),
  // Montant total en FCFA
  totalAmount: bigint("totalAmount", { mode: "number" }).notNull(),
  // Mode de paiement
  paymentMethod: mysqlEnum("paymentMethod", ["cash", "transfer"]).notNull(),
  // Statut
  status: mysqlEnum("status", ["pending", "confirmed", "paid", "cancelled"]).default("pending").notNull(),
  // URL du reçu PDF stocké
  receiptUrl: text("receiptUrl"),
  // Timestamps
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Subscription = typeof subscriptions.$inferSelect;
export type InsertSubscription = typeof subscriptions.$inferInsert;
