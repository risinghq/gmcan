import * as z from "zod";

export const DashboardCountSchema = z.object({ code: z.string(), label: z.string(), count: z.number() });

export const DashboardSummarySchema = z.object({
  membersByType: z.array(DashboardCountSchema),
  publicationsByKind: z.array(DashboardCountSchema),
});

export type DashboardCount = z.infer<typeof DashboardCountSchema>;
export type DashboardSummary = z.infer<typeof DashboardSummarySchema>;
