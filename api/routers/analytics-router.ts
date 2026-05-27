import { z } from "zod";
import { createRouter, adminQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { victims, trackingSessions, trackingEvents } from "@db/schema";
import { eq, desc, sql, count, and, gte } from "drizzle-orm";

export const analyticsRouter = createRouter({
  // Dashboard overview KPIs
  overview: adminQuery
    .input(
      z
        .object({
          campaignId: z.number().optional(),
          period: z.enum(["24h", "7d", "30d", "90d"]).default("7d"),
        })
        .optional()
    )
    .query(async ({ input }) => {
      const db = getDb();
      const campaignId = input?.campaignId;
      const period = input?.period || "7d";

      const periodMap: Record<string, string> = {
        "24h": "INTERVAL 1 DAY",
        "7d": "INTERVAL 7 DAY",
        "30d": "INTERVAL 30 DAY",
        "90d": "INTERVAL 90 DAY",
      };

      const interval = periodMap[period];

      // Build campaign filter
      const victimFilter = campaignId
        ? and(eq(victims.campaignId, campaignId), gte(victims.createdAt, sql`DATE_SUB(NOW(), ${sql.raw(interval)})`))
        : gte(victims.createdAt, sql`DATE_SUB(NOW(), ${sql.raw(interval)})`);

      const sessionFilter = campaignId
        ? and(eq(trackingSessions.campaignId, campaignId), gte(trackingSessions.createdAt, sql`DATE_SUB(NOW(), ${sql.raw(interval)})`))
        : gte(trackingSessions.createdAt, sql`DATE_SUB(NOW(), ${sql.raw(interval)})`);

      const [
        totalVictims,
        totalSessions,
        submittedSessions,
        avgTimeOnPage,
        avgScrollDepth,
        avgClicks,
        deviceBreakdown,
        browserBreakdown,
        topCountries,
        hourlyActivity,
        dailyTrend,
        topReferers,
        fieldEntryStats,
      ] = await Promise.all([
        // Total victims (submissions)
        db
          .select({ count: count() })
          .from(victims)
          .where(victimFilter),

        // Total sessions (visits)
        db
          .select({ count: count() })
          .from(trackingSessions)
          .where(sessionFilter),

        // Submitted sessions
        db
          .select({ count: count() })
          .from(trackingSessions)
          .where(
            campaignId
              ? and(
                  eq(trackingSessions.campaignId, campaignId),
                  eq(trackingSessions.formSubmitted, true),
                  gte(trackingSessions.createdAt, sql`DATE_SUB(NOW(), ${sql.raw(interval)})`)
                )
              : and(
                  eq(trackingSessions.formSubmitted, true),
                  gte(trackingSessions.createdAt, sql`DATE_SUB(NOW(), ${sql.raw(interval)})`)
                )
          ),

        // Average time on page
        db
          .select({ avg: sql<number>`COALESCE(AVG(${trackingSessions.totalTime}), 0)` })
          .from(trackingSessions)
          .where(sessionFilter),

        // Average scroll depth
        db
          .select({ avg: sql<number>`COALESCE(AVG(${trackingSessions.scrollDepth}), 0)` })
          .from(trackingSessions)
          .where(sessionFilter),

        // Average clicks
        db
          .select({ avg: sql<number>`COALESCE(AVG(${trackingSessions.clickCount}), 0)` })
          .from(trackingSessions)
          .where(sessionFilter),

        // Device breakdown
        db
          .select({
            deviceType: trackingSessions.deviceType,
            count: count(),
          })
          .from(trackingSessions)
          .where(sessionFilter)
          .groupBy(trackingSessions.deviceType),

        // Browser breakdown
        db
          .select({
            browser: trackingSessions.browser,
            count: count(),
          })
          .from(trackingSessions)
          .where(sessionFilter)
          .groupBy(trackingSessions.browser)
          .orderBy(desc(count()))
          .limit(6),

        // Top countries
        db
          .select({
            country: trackingSessions.country,
            count: count(),
          })
          .from(trackingSessions)
          .where(sessionFilter)
          .groupBy(trackingSessions.country)
          .orderBy(desc(count()))
          .limit(10),

        // Hourly activity
        db
          .select({
            hour: sql<number>`HOUR(${trackingEvents.createdAt})`,
            count: count(),
          })
          .from(trackingEvents)
          .where(
            campaignId
              ? and(
                  eq(trackingEvents.campaignId, campaignId),
                  gte(trackingEvents.createdAt, sql`DATE_SUB(NOW(), ${sql.raw(interval)})`)
                )
              : gte(trackingEvents.createdAt, sql`DATE_SUB(NOW(), ${sql.raw(interval)})`)
          )
          .groupBy(sql`HOUR(${trackingEvents.createdAt})`)
          .orderBy(sql`HOUR(${trackingEvents.createdAt})`),

        // Daily trend
        db
          .select({
            date: sql<string>`DATE(${trackingSessions.createdAt})`,
            visits: count(),
            submissions: sql<number>`SUM(CASE WHEN ${trackingSessions.formSubmitted} = 1 THEN 1 ELSE 0 END)`,
          })
          .from(trackingSessions)
          .where(sessionFilter)
          .groupBy(sql`DATE(${trackingSessions.createdAt})`)
          .orderBy(sql`DATE(${trackingSessions.createdAt})`)
          .limit(30),

        // Top referers
        db
          .select({
            referer: trackingSessions.referer,
            count: count(),
          })
          .from(trackingSessions)
          .where(sessionFilter)
          .groupBy(trackingSessions.referer)
          .orderBy(desc(count()))
          .limit(10),

        // Field entry stats from events
        db
          .select({
            eventType: trackingEvents.eventType,
            count: count(),
          })
          .from(trackingEvents)
          .where(
            campaignId
              ? and(
                  eq(trackingEvents.campaignId, campaignId),
                  gte(trackingEvents.createdAt, sql`DATE_SUB(NOW(), ${sql.raw(interval)})`)
                )
              : gte(trackingEvents.createdAt, sql`DATE_SUB(NOW(), ${sql.raw(interval)})`)
          )
          .groupBy(trackingEvents.eventType),
      ]);

      const totalVisits = totalSessions[0]?.count || 0;
      const totalSubmissions = totalVictims[0]?.count || 0;
      const conversionRate = totalVisits > 0 ? (totalSubmissions / totalVisits) * 100 : 0;

      return {
        kpi: {
          totalVisits,
          totalSubmissions,
          conversionRate: parseFloat(conversionRate.toFixed(2)),
          avgTimeOnPage: Math.round(avgTimeOnPage[0]?.avg || 0),
          avgScrollDepth: Math.round(avgScrollDepth[0]?.avg || 0),
          avgClicks: parseFloat((avgClicks[0]?.avg || 0).toFixed(1)),
          activeNow: submittedSessions[0]?.count || 0,
        },
        deviceBreakdown,
        browserBreakdown,
        topCountries,
        hourlyActivity,
        dailyTrend,
        topReferers,
        fieldEntryStats,
      };
    }),

  // Conversion funnel data
  funnel: adminQuery
    .input(z.object({ campaignId: z.number().optional() }).optional())
    .query(async ({ input }) => {
      const db = getDb();
      const campaignId = input?.campaignId;

      const sessionFilter = campaignId
        ? eq(trackingSessions.campaignId, campaignId)
        : undefined;

      const [
        pageLoads,
        formFocuses,
        fieldEntries,
        submissions,
      ] = await Promise.all([
        // Page loads
        db
          .select({ count: count() })
          .from(trackingSessions)
          .where(sessionFilter),

        // Form focus events
        db
          .select({ count: count() })
          .from(trackingEvents)
          .where(
            campaignId
              ? and(eq(trackingEvents.campaignId, campaignId), eq(trackingEvents.eventType, "form_focus"))
              : eq(trackingEvents.eventType, "form_focus")
          ),

        // Field entry events
        db
          .select({ count: count() })
          .from(trackingEvents)
          .where(
            campaignId
              ? and(eq(trackingEvents.campaignId, campaignId), eq(trackingEvents.eventType, "field_entry"))
              : eq(trackingEvents.eventType, "field_entry")
          ),

        // Form submissions
        db
          .select({ count: count() })
          .from(trackingSessions)
          .where(
            campaignId
              ? and(eq(trackingSessions.campaignId, campaignId), eq(trackingSessions.formSubmitted, true))
              : eq(trackingSessions.formSubmitted, true)
          ),
      ]);

      return {
        stages: [
          { name: "Page Load", count: pageLoads[0]?.count || 0 },
          { name: "Form Focus", count: formFocuses[0]?.count || 0 },
          { name: "Field Entry", count: fieldEntries[0]?.count || 0 },
          { name: "Submitted", count: submissions[0]?.count || 0 },
        ],
      };
    }),

  // Real-time stats (for dashboard live updates)
  realtime: adminQuery.query(async () => {
    const db = getDb();

    const [recentVictims, recentSessions, recentEvents] = await Promise.all([
      db
        .select({ count: count() })
        .from(victims)
        .where(gte(victims.createdAt, sql`DATE_SUB(NOW(), INTERVAL 1 HOUR)`)),
      db
        .select({ count: count() })
        .from(trackingSessions)
        .where(gte(trackingSessions.createdAt, sql`DATE_SUB(NOW(), INTERVAL 1 HOUR)`)),
      db
        .select()
        .from(trackingEvents)
        .orderBy(desc(trackingEvents.createdAt))
        .limit(20),
    ]);

    return {
      lastHourVictims: recentVictims[0]?.count || 0,
      lastHourSessions: recentSessions[0]?.count || 0,
      recentEvents,
    };
  }),
});
