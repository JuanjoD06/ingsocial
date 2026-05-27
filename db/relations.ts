import { relations } from "drizzle-orm";
import { campaigns, victims, trackingSessions, trackingEvents, heatmapClicks } from "./schema";

export const campaignsRelations = relations(campaigns, ({ many }) => ({
  victims: many(victims),
  trackingSessions: many(trackingSessions),
  trackingEvents: many(trackingEvents),
  heatmapClicks: many(heatmapClicks),
}));

export const victimsRelations = relations(victims, ({ one }) => ({
  campaign: one(campaigns, {
    fields: [victims.campaignId],
    references: [campaigns.id],
  }),
}));

export const trackingSessionsRelations = relations(trackingSessions, ({ one, many }) => ({
  campaign: one(campaigns, {
    fields: [trackingSessions.campaignId],
    references: [campaigns.id],
  }),
  events: many(trackingEvents),
}));

export const trackingEventsRelations = relations(trackingEvents, ({ one }) => ({
  campaign: one(campaigns, {
    fields: [trackingEvents.campaignId],
    references: [campaigns.id],
  }),
}));

export const heatmapClicksRelations = relations(heatmapClicks, ({ one }) => ({
  campaign: one(campaigns, {
    fields: [heatmapClicks.campaignId],
    references: [campaigns.id],
  }),
}));
