import * as z from "zod";

export const PublicEventSchema = z.object({
  id: z.number(),
  name: z.string(),
  city: z.string(),
  country: z.string(),
});

export type PublicEvent = z.infer<typeof PublicEventSchema>;
