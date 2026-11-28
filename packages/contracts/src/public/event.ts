import { z } from "zod";

export const PublicEventSchema = z.object({
  id: z.number(),
  name: z.string(),
  city: z.string().nullable(),
  country: z.string().nullable(),
});

export type PublicEvent = z.infer<typeof PublicEventSchema>;
