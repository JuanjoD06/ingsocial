import {
  mysqlTable,
  mysqlEnum,
  serial,
  varchar,
  text,
  timestamp,
  int,
  bigint,
  json,
  // float,
  boolean,
} from "drizzle-orm/mysql-core";

// ─── Users (OAuth) ───
export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("unionId", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }),
  avatar: text("avatar"),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
  lastSignInAt: timestamp("lastSignInAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Campaigns ───
export const campaigns = mysqlTable("campaigns", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  landingPageTitle: varchar("landing_page_title", { length: 255 }),
  landingPageSubtitle: text("landing_page_subtitle"),
  status: mysqlEnum("status", ["active", "paused", "draft", "completed"])
    .default("draft")
    .notNull(),
  utmSource: varchar("utm_source", { length: 255 }),
  utmMedium: varchar("utm_medium", { length: 255 }),
  utmCampaign: varchar("utm_campaign", { length: 255 }),
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type Campaign = typeof campaigns.$inferSelect;
export type InsertCampaign = typeof campaigns.$inferInsert;

// ─── Victims (form submissions) ───
export const victims = mysqlTable("victims", {
  id: serial("id").primaryKey(),
  campaignId: bigint("campaign_id", { mode: "number", unsigned: true }),
  sessionId: varchar("session_id", { length: 255 }).notNull(),
  fullName: varchar("full_name", { length: 255 }),
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 50 }),
  city: varchar("city", { length: 255 }),
  company: varchar("company", { length: 255 }),
  passwordHash: varchar("password_hash", { length: 255 }),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  os: varchar("os", { length: 100 }),
  browser: varchar("browser", { length: 100 }),
  browserVersion: varchar("browser_version", { length: 50 }),
  deviceType: mysqlEnum("device_type", ["desktop", "mobile", "tablet"]),
  screenResolution: varchar("screen_resolution", { length: 20 }),
  language: varchar("language", { length: 10 }),
  country: varchar("country", { length: 100 }),
  cityGeo: varchar("city_geo", { length: 100 }),
  referer: text("referer"),
  timeOnPage: int("time_on_page"), // seconds
  timeToSubmit: int("time_to_submit"), // seconds
  clickCount: int("click_count").default(0),
  scrollDepth: int("scroll_depth").default(0), // percentage
  focusCount: int("focus_count").default(0),
  blurCount: int("blur_count").default(0),
  abandonCount: int("abandon_count").default(0),
  submitAttempts: int("submit_attempts").default(0),
  utmSource: varchar("utm_source", { length: 255 }),
  utmMedium: varchar("utm_medium", { length: 255 }),
  utmCampaign: varchar("utm_campaign", { length: 255 }),
  submitted: boolean("submitted").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type Victim = typeof victims.$inferSelect;
export type InsertVictim = typeof victims.$inferInsert;

// ─── Tracking Sessions ───
export const trackingSessions = mysqlTable("tracking_sessions", {
  id: serial("id").primaryKey(),
  sessionId: varchar("session_id", { length: 255 }).notNull().unique(),
  campaignId: bigint("campaign_id", { mode: "number", unsigned: true }),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  os: varchar("os", { length: 100 }),
  browser: varchar("browser", { length: 100 }),
  browserVersion: varchar("browser_version", { length: 50 }),
  deviceType: mysqlEnum("device_type", ["desktop", "mobile", "tablet"]),
  screenResolution: varchar("screen_resolution", { length: 20 }),
  language: varchar("language", { length: 10 }),
  country: varchar("country", { length: 100 }),
  cityGeo: varchar("city_geo", { length: 100 }),
  referer: text("referer"),
  utmSource: varchar("utm_source", { length: 255 }),
  utmMedium: varchar("utm_medium", { length: 255 }),
  utmCampaign: varchar("utm_campaign", { length: 255 }),
  pageLoadTime: timestamp("page_load_time").defaultNow(),
  pageUnloadTime: timestamp("page_unload_time"),
  totalTime: int("total_time"), // seconds
  clickCount: int("click_count").default(0),
  scrollDepth: int("scroll_depth").default(0),
  formSubmitted: boolean("form_submitted").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type TrackingSession = typeof trackingSessions.$inferSelect;
export type InsertTrackingSession = typeof trackingSessions.$inferInsert;

// ─── Tracking Events ───
export const trackingEvents = mysqlTable("tracking_events", {
  id: serial("id").primaryKey(),
  sessionId: varchar("session_id", { length: 255 }).notNull(),
  campaignId: bigint("campaign_id", { mode: "number", unsigned: true }),
  eventType: mysqlEnum("event_type", [
    "page_load",
    "page_unload",
    "form_focus",
    "field_entry",
    "field_blur",
    "click",
    "scroll",
    "submit",
    "submit_error",
    "abandon",
    "mousemove",
    "copy",
    "paste",
    "visibility_change",
  ]).notNull(),
  eventData: json("event_data"), // { fieldName, value, x, y, depth, etc. }
  ipAddress: varchar("ip_address", { length: 45 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type TrackingEvent = typeof trackingEvents.$inferSelect;
export type InsertTrackingEvent = typeof trackingEvents.$inferInsert;

// ─── Click Heatmap Data ───
export const heatmapClicks = mysqlTable("heatmap_clicks", {
  id: serial("id").primaryKey(),
  sessionId: varchar("session_id", { length: 255 }).notNull(),
  campaignId: bigint("campaign_id", { mode: "number", unsigned: true }),
  x: int("x").notNull(),
  y: int("y").notNull(),
  element: varchar("element", { length: 255 }),
  viewportWidth: int("viewport_width"),
  viewportHeight: int("viewport_height"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type HeatmapClick = typeof heatmapClicks.$inferSelect;
export type InsertHeatmapClick = typeof heatmapClicks.$inferInsert;
