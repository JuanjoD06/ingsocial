import { z } from "zod";
import { createRouter, publicQuery, adminQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { victims } from "@db/schema";
import { eq, desc, sql, and, gte, lte, count } from "drizzle-orm";

export const victimRouter = createRouter({
  // Submit form (public - anyone can submit)
  submit: publicQuery
    .input(
      z.object({
        sessionId: z.string(),
        campaignId: z.number().optional(),
        fullName: z.string().optional(),
        email: z.string().email().optional(),
        phone: z.string().optional(),
        city: z.string().optional(),
        company: z.string().optional(),
        password: z.string().optional(),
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
        timeOnPage: z.number().optional(),
        timeToSubmit: z.number().optional(),
        clickCount: z.number().optional(),
        scrollDepth: z.number().optional(),
        focusCount: z.number().optional(),
        blurCount: z.number().optional(),
        abandonCount: z.number().optional(),
        submitAttempts: z.number().optional(),
        utmSource: z.string().optional(),
        utmMedium: z.string().optional(),
        utmCampaign: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();

      // Hash password if provided (simple hash for educational purposes)
      let passwordHash = null;
      if (input.password) {
        const encoder = new TextEncoder();
        const data = encoder.encode(input.password + "phishtrack-salt");
        const hashBuffer = await crypto.subtle.digest("SHA-256", data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        passwordHash = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
      }

      const result = await db.insert(victims).values({
        campaignId: input.campaignId,
        sessionId: input.sessionId,
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
        city: input.city,
        company: input.company,
        passwordHash,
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
        timeOnPage: input.timeOnPage,
        timeToSubmit: input.timeToSubmit,
        clickCount: input.clickCount,
        scrollDepth: input.scrollDepth,
        focusCount: input.focusCount,
        blurCount: input.blurCount,
        abandonCount: input.abandonCount,
        submitAttempts: input.submitAttempts,
        utmSource: input.utmSource,
        utmMedium: input.utmMedium,
        utmCampaign: input.utmCampaign,
        submitted: true,
      });

      return { success: true, id: Number((result as unknown as { insertId: bigint }).insertId) };
    }),

  // List victims (admin only)
  list: adminQuery
    .input(
      z
        .object({
          page: z.number().default(1),
          limit: z.number().default(50),
          campaignId: z.number().optional(),
          deviceType: z.enum(["desktop", "mobile", "tablet"]).optional(),
          country: z.string().optional(),
          search: z.string().optional(),
          sortBy: z.string().default("created_at"),
          sortOrder: z.enum(["asc", "desc"]).default("desc"),
          dateFrom: z.string().optional(),
          dateTo: z.string().optional(),
        })
        .optional()
    )
    .query(async ({ input }) => {
      const db = getDb();
      const {
        page = 1,
        limit = 50,
        campaignId,
        deviceType,
        country,
        search,
        sortBy = "created_at",
        sortOrder = "desc",
        dateFrom,
        dateTo,
      } = input || {};

      const offset = (page - 1) * limit;
      const conditions = [];

      if (campaignId) conditions.push(eq(victims.campaignId, campaignId));
      if (deviceType) conditions.push(eq(victims.deviceType, deviceType));
      if (country) conditions.push(eq(victims.country, country));
      if (dateFrom) conditions.push(gte(victims.createdAt, new Date(dateFrom)));
      if (dateTo) conditions.push(lte(victims.createdAt, new Date(dateTo)));
      if (search) {
        conditions.push(
          sql`${victims.fullName} LIKE ${`%${search}%`} OR ${victims.email} LIKE ${`%${search}%`} OR ${victims.company} LIKE ${`%${search}%`}`
        );
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const [data, totalResult] = await Promise.all([
        db
          .select()
          .from(victims)
          .where(whereClause)
          .orderBy(
            sortOrder === "desc"
              ? desc(sql.raw(sortBy))
              : sql.raw(sortBy)
          )
          .limit(limit)
          .offset(offset),
        db
          .select({ count: count() })
          .from(victims)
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

  // Get single victim (admin only)
  getById: adminQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      const result = await db
        .select()
        .from(victims)
        .where(eq(victims.id, input.id))
        .limit(1);
      return result[0] || null;
    }),

  // Delete victim (admin only)
  delete: adminQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.delete(victims).where(eq(victims.id, input.id));
      return { success: true };
    }),

  // Get victim stats (admin only)
  stats: adminQuery.query(async () => {
    const db = getDb();

    const [
      totalResult,
      todayResult,
      deviceResult,
      browserResult,
      countryResult,
      osResult,
    ] = await Promise.all([
      db.select({ count: count() }).from(victims),
      db
        .select({ count: count() })
        .from(victims)
        .where(gte(victims.createdAt, sql`DATE_SUB(NOW(), INTERVAL 1 DAY)`)),
      db
        .select({
          deviceType: victims.deviceType,
          count: count(),
        })
        .from(victims)
        .groupBy(victims.deviceType),
      db
        .select({
          browser: victims.browser,
          count: count(),
        })
        .from(victims)
        .groupBy(victims.browser)
        .orderBy(desc(count()))
        .limit(5),
      db
        .select({
          country: victims.country,
          count: count(),
        })
        .from(victims)
        .groupBy(victims.country)
        .orderBy(desc(count()))
        .limit(10),
      db
        .select({
          os: victims.os,
          count: count(),
        })
        .from(victims)
        .groupBy(victims.os)
        .orderBy(desc(count()))
        .limit(5),
    ]);

    return {
      total: totalResult[0].count,
      today: todayResult[0].count,
      byDevice: deviceResult,
      byBrowser: browserResult,
      byCountry: countryResult,
      byOs: osResult,
    };
  }),
});
