import { authRouter } from "./auth-router";
import { createRouter, publicQuery } from "./middleware";
import { victimRouter } from "./routers/victim-router";
import { trackingRouter } from "./routers/tracking-router";
import { analyticsRouter } from "./routers/analytics-router";
import { campaignRouter } from "./routers/campaign-router";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  auth: authRouter,
  victim: victimRouter,
  tracking: trackingRouter,
  analytics: analyticsRouter,
  campaign: campaignRouter,
});

export type AppRouter = typeof appRouter;
