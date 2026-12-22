import type { AboutContent } from "@gmcan/contracts/public";

export type AboutView = AboutContent & { photo: string | null; email: string };
