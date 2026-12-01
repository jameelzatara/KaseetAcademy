import { pgTable, serial, text, boolean, timestamp, integer, jsonb, doublePrecision } from "drizzle-orm/pg-core";

export const voicesTable = pgTable("voices", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  gender: text("gender").notNull().default(""),
  age: text("age").notNull().default(""),
  dialect: text("dialect").notNull().default(""),
  type: text("type").notNull().default(""),
  tones: jsonb("tones").$type<string[]>().notNull().default([]),
  coverUrl: text("cover_url").notNull().default(""),
  featured: boolean("featured").notNull().default(false),
  title: text("title").notNull().default(""),
  course: text("course").notNull().default(""),
  homeVisible: boolean("home_visible").notNull().default(false),
  homeOrder: integer("home_order").notNull().default(100),
  homeConfigured: boolean("home_configured").notNull().default(false),
  playCount: integer("play_count").notNull().default(0),
  added: timestamp("added").notNull().defaultNow(),
  published: boolean("published").notNull().default(true),
  revision: integer("revision").notNull().default(1),
});

export const voiceSamplesTable = pgTable("samples", {
  id: serial("id").primaryKey(),
  voiceId: integer("voice_id").notNull().references(() => voicesTable.id, { onDelete: "cascade" }),
  category: text("category").notNull().default(""),
  title: text("title").notNull(),
  duration: doublePrecision("duration").notNull(),
  audioUrl: text("audio_url").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

// An import ledger survives a voice deletion, preventing deleted entries reappearing.
export const voiceLegacyImportsTable = pgTable("voice_legacy_imports", {
  projectId: integer("project_id").primaryKey(),
  importedAt: timestamp("imported_at").notNull().defaultNow(),
});
