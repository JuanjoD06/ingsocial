import { z } from "zod";
import { createRouter, adminQuery, publicQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { campaigns, victims, trackingSessions } from "@db/schema";
import { eq, desc, count, and } from "drizzle-orm";

export const campaignRouter = createRouter({
  // Create campaign (admin only)
  create: adminQuery
    .input(
      z.object({
        name: z.string().min(1),
        description: z.string().optional(),
        landingPageTitle: z.string().optional(),
        landingPageSubtitle: z.string().optional(),
        status: z.enum(["active", "paused", "draft", "completed"]).default("draft"),
        utmSource: z.string().optional(),
        utmMedium: z.string().optional(),
        utmCampaign: z.string().optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();

      const result = await db.insert(campaigns).values({
        name: input.name,
        description: input.description,
        landingPageTitle: input.landingPageTitle,
        landingPageSubtitle: input.landingPageSubtitle,
        status: input.status,
        utmSource: input.utmSource,
        utmMedium: input.utmMedium,
        utmCampaign: input.utmCampaign,
        startDate: input.startDate ? new Date(input.startDate) : undefined,
        endDate: input.endDate ? new Date(input.endDate) : undefined,
      });

      return { success: true, id: Number((result as unknown as { insertId: bigint }).insertId) };
    }),

  // List campaigns (admin only)
  list: adminQuery
    .input(
      z
        .object({
          page: z.number().default(1),
          limit: z.number().default(50),
          status: z.enum(["active", "paused", "draft", "completed"]).optional(),
        })
        .optional()
    )
    .query(async ({ input }) => {
      const db = getDb();
      const { page = 1, limit = 50, status } = input || {};
      const offset = (page - 1) * limit;

      const conditions = [];
      if (status) conditions.push(eq(campaigns.status, status));

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const [data, totalResult] = await Promise.all([
        db
          .select()
          .from(campaigns)
          .where(whereClause)
          .orderBy(desc(campaigns.createdAt))
          .limit(limit)
          .offset(offset),
        db
          .select({ count: count() })
          .from(campaigns)
          .where(whereClause),
      ]);

      // Get stats for each campaign
      const campaignsWithStats = await Promise.all(
        data.map(async (campaign) => {
          const [victimCount, sessionCount] = await Promise.all([
            db
              .select({ count: count() })
              .from(victims)
              .where(eq(victims.campaignId, campaign.id)),
            db
              .select({ count: count() })
              .from(trackingSessions)
              .where(eq(trackingSessions.campaignId, campaign.id)),
          ]);

          const visits = sessionCount[0]?.count || 0;
          const submissions = victimCount[0]?.count || 0;
          const conversionRate = visits > 0 ? ((submissions / visits) * 100).toFixed(2) : "0.00";

          return {
            ...campaign,
            stats: {
              visits,
              submissions,
              conversionRate,
            },
          };
        })
      );

      return {
        data: campaignsWithStats,
        total: totalResult[0].count,
        page,
        limit,
        totalPages: Math.ceil(totalResult[0].count / limit),
      };
    }),

  // Get single campaign (admin only)
  getById: adminQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();

      const [campaign] = await db
        .select()
        .from(campaigns)
        .where(eq(campaigns.id, input.id))
        .limit(1);

      if (!campaign) return null;

      const [victimCount, sessionCount, deviceBreakdown] = await Promise.all([
        db
          .select({ count: count() })
          .from(victims)
          .where(eq(victims.campaignId, campaign.id)),
        db
          .select({ count: count() })
          .from(trackingSessions)
          .where(eq(trackingSessions.campaignId, campaign.id)),
        db
          .select({
            deviceType: trackingSessions.deviceType,
            count: count(),
          })
          .from(trackingSessions)
          .where(eq(trackingSessions.campaignId, campaign.id))
          .groupBy(trackingSessions.deviceType),
      ]);

      const visits = sessionCount[0]?.count || 0;
      const submissions = victimCount[0]?.count || 0;

      return {
        ...campaign,
        stats: {
          visits,
          submissions,
          conversionRate: visits > 0 ? ((submissions / visits) * 100).toFixed(2) : "0.00",
          deviceBreakdown,
        },
      };
    }),

  // Update campaign (admin only)
  update: adminQuery
    .input(
      z.object({
        id: z.number(),
        name: z.string().optional(),
        description: z.string().optional(),
        landingPageTitle: z.string().optional(),
        landingPageSubtitle: z.string().optional(),
        status: z.enum(["active", "paused", "draft", "completed"]).optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, ...updateData } = input;

      const updatePayload: Record<string, unknown> = {};
      if (updateData.name !== undefined) updatePayload.name = updateData.name;
      if (updateData.description !== undefined) updatePayload.description = updateData.description;
      if (updateData.landingPageTitle !== undefined)
        updatePayload.landingPageTitle = updateData.landingPageTitle;
      if (updateData.landingPageSubtitle !== undefined)
        updatePayload.landingPageSubtitle = updateData.landingPageSubtitle;
      if (updateData.status !== undefined) updatePayload.status = updateData.status;
      if (updateData.startDate !== undefined)
        updatePayload.startDate = new Date(updateData.startDate);
      if (updateData.endDate !== undefined)
        updatePayload.endDate = new Date(updateData.endDate);

      await db.update(campaigns).set(updatePayload).where(eq(campaigns.id, id));

      return { success: true };
    }),

  // Delete campaign (admin only)
  delete: adminQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.delete(campaigns).where(eq(campaigns.id, input.id));
      return { success: true };
    }),

  // Get active campaign (public - for landing page)
  getActive: publicQuery.query(async () => {
    const db = getDb();

    const [campaign] = await db
      .select()
      .from(campaigns)
      .where(eq(campaigns.status, "active"))
      .orderBy(desc(campaigns.createdAt))
      .limit(1);

    return campaign || null;
  }),
});
