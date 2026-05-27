import { z } from "zod";
import { createRouter, publicQuery, adminQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { trackingSessions, trackingEvents, heatmapClicks } from "@db/schema";
import { eq, desc, sql, and, gte, lte, count } from "drizzle-orm";

export const trackingRouter = createRouter({
  // Create tracking session (public)
  createSession: publicQuery
    .input(
      z.object({
        sessionId: z.string(),
        campaignId: z.number().optional(),
        ipAddress: z.string().optional(),
        userAgent: z.string().optional(),
        os: z.string().optional(),
        browser: z.string().optional(),
        browserVersion: z.string().optional(),
        deviceType: z.enum(["desktop", "mobile", "tablet"]).optional(),
        screenResolution: z.string().optional(),
        language: z.string().optional(),
        country: z.string().optional(),
        cityGeo: z.string().optional(),
        referer: z.string().optional(),
        utmSource: z.string().optional(),
        utmMedium: z.string().optional(),
        utmCampaign: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();

      // Check if session already exists
      const existing = await db
        .select()
        .from(trackingSessions)
        .where(eq(trackingSessions.sessionId, input.sessionId))
        .limit(1);

      if (existing.length > 0) {
        return { success: true, id: existing[0].id };
      }

      const result = await db.insert(trackingSessions).values({
        sessionId: input.sessionId,
        campaignId: input.campaignId,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
        os: input.os,
        browser: input.browser,
        browserVersion: input.browserVersion,
        deviceType: input.deviceType,
        screenResolution: input.screenResolution,
        language: input.language,
        country: input.country,
        cityGeo: input.cityGeo,
        referer: input.referer,
        utmSource: input.utmSource,
        utmMedium: input.utmMedium,
        utmCampaign: input.utmCampaign,
      });

      return { success: true, id: Number((result as unknown as { insertId: bigint }).insertId) };
    }),

  // Update session on page unload (public)
  updateSession: publicQuery
    .input(
      z.object({
        sessionId: z.string(),
        totalTime: z.number().optional(),
        clickCount: z.number().optional(),
        scrollDepth: z.number().optional(),
        formSubmitted: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();

      const updateData: Record<string, unknown> = {
        updatedAt: new Date(),
      };
      if (input.totalTime !== undefined) updateData.totalTime = input.totalTime;
      if (input.clickCount !== undefined) updateData.clickCount = input.clickCount;
      if (input.scrollDepth !== undefined) updateData.scrollDepth = input.scrollDepth;
      if (input.formSubmitted !== undefined) {
        updateData.formSubmitted = input.formSubmitted;
        updateData.pageUnloadTime = new Date();
      }

      await db
        .update(trackingSessions)
        .set(updateData)
        .where(eq(trackingSessions.sessionId, input.sessionId));

      return { success: true };
    }),

  // Track event (public - called frequently)
  trackEvent: publicQuery
    .input(
      z.object({
        sessionId: z.string(),
        campaignId: z.number().optional(),
        eventType: z.enum([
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
        ]),
        eventData: z.record(z.string(), z.any()).optional(),
        ipAddress: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();

      await db.insert(trackingEvents).values({
        sessionId: input.sessionId,
        campaignId: input.campaignId,
        eventType: input.eventType,
        eventData: input.eventData || {},
        ipAddress: input.ipAddress,
      });

      return { success: true };
    }),

  // Track heatmap click (public)
  trackClick: publicQuery
    .input(
      z.object({
        sessionId: z.string(),
        campaignId: z.number().optional(),
        x: z.number(),
        y: z.number(),
        element: z.string().optional(),
        viewportWidth: z.number().optional(),
        viewportHeight: z.number().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();

      await db.insert(heatmapClicks).values({
        sessionId: input.sessionId,
        campaignId: input.campaignId,
        x: input.x,
        y: input.y,
        element: input.element,
        viewportWidth: input.viewportWidth,
        viewportHeight: input.viewportHeight,
      });

      // Also update session click count
      await db
        .update(trackingSessions)
        .set({
          clickCount: sql`click_count + 1`,
          updatedAt: new Date(),
        })
        .where(eq(trackingSessions.sessionId, input.sessionId));

      return { success: true };
    }),

  // List events (admin only)
  listEvents: adminQuery
    .input(
      z
        .object({
          page: z.number().default(1),
          limit: z.number().default(100),
          sessionId: z.string().optional(),
          eventType: z.string().optional(),
          dateFrom: z.string().optional(),
          dateTo: z.string().optional(),
        })
        .optional()
    )
    .query(async ({ input }) => {
      const db = getDb();
      const {
        page = 1,
        limit = 100,
        sessionId,
        eventType,
        dateFrom,
        dateTo,
      } = input || {};

      const offset = (page - 1) * limit;
      const conditions = [];

      if (sessionId) conditions.push(eq(trackingEvents.sessionId, sessionId));
      if (eventType) conditions.push(eq(trackingEvents.eventType, eventType as any));
      if (dateFrom) conditions.push(gte(trackingEvents.createdAt, new Date(dateFrom)));
      if (dateTo) conditions.push(lte(trackingEvents.createdAt, new Date(dateTo)));

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const [data, totalResult] = await Promise.all([
        db
          .select()
          .from(trackingEvents)
          .where(whereClause)
          .orderBy(desc(trackingEvents.createdAt))
          .limit(limit)
          .offset(offset),
        db
          .select({ count: count() })
          .from(trackingEvents)
          .where(whereClause),
      ]);

      return {
        data,
        total: totalResult[0].count,
        page,
        limit,
        totalPages: Math.ceil(totalResult[0].count / limit),
      };
    }),

  // List sessions (admin only)
  listSessions: adminQuery
    .input(
      z
        .object({
          page: z.number().default(1),
          limit: z.number().default(50),
          campaignId: z.number().optional(),
          formSubmitted: z.boolean().optional(),
        })
        .optional()
    )
    .query(async ({ input }) => {
      const db = getDb();
      const { page = 1, limit = 50, campaignId, formSubmitted } = input || {};

      const offset = (page - 1) * limit;
      const conditions = [];

      if (campaignId) conditions.push(eq(trackingSessions.campaignId, campaignId));
      if (formSubmitted !== undefined)
        conditions.push(eq(trackingSessions.formSubmitted, formSubmitted));

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const [data, totalResult] = await Promise.all([
        db
          .select()
          .from(trackingSessions)
          .where(whereClause)
          .orderBy(desc(trackingSessions.createdAt))
          .limit(limit)
          .offset(offset),
        db
          .select({ count: count() })
          .from(trackingSessions)
          .where(whereClause),
      ]);

      return {
        data,
        total: totalResult[0].count,
        page,
        limit,
        totalPages: Math.ceil(totalResult[0].count / limit),
      };
    }),

  // Get heatmap data (admin only)
  getHeatmap: adminQuery
    .input(
      z
        .object({
          campaignId: z.number().optional(),
          limit: z.number().default(1000),
        })
        .optional()
    )
    .query(async ({ input }) => {
      const db = getDb();
      const { campaignId, limit = 1000 } = input || {};

      const conditions = [];
      if (campaignId) conditions.push(eq(heatmapClicks.campaignId, campaignId));

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const data = await db
        .select()
        .from(heatmapClicks)
        .where(whereClause)
        .limit(limit);

      return data;
    }),

  // Get recent events stream (admin only)
  recentEvents: adminQuery
    .input(z.object({ limit: z.number().default(50) }).optional())
    .query(async ({ input }) => {
      const db = getDb();
      const limit = input?.limit || 50;

      const events = await db
        .select()
        .from(trackingEvents)
        .orderBy(desc(trackingEvents.createdAt))
        .limit(limit);

      return events;
    }),
});
