import { APPLICANT_PROFILES } from "@gmcan/contracts/codes";
import { type ContactRequest, ContactRequestSchema } from "@gmcan/contracts/public";

const FIELDS = ["name", "email", "phone", "affiliation", "researchLine", "message"] as const;

export type ApplicationField = (typeof FIELDS)[number];
export type Application = Record<ApplicationField, string> & Pick<ContactRequest, "profile">;
export type ApplicationProblem = "missing" | "invalid";

/** What the applicant typed, or a blank application when there is no form. */
export function readApplication(form = new FormData()): Application {
  const text = (name: string) => {
    const value = form.get(name);
    return typeof value === "string" ? value : "";
  };
  return {
    profile: APPLICANT_PROFILES.find((code) => code === text("profile")) ?? "student",
    name: text("name"),
    email: text("email"),
    phone: text("phone"),
    affiliation: text("affiliation"),
    researchLine: text("researchLine"),
    message: text("message"),
  };
}

export interface CheckedApplication {
  /** Null while there are problems. */
  request: ContactRequest | null;
  problems: Partial<Record<ApplicationField, ApplicationProblem>>;
  /** The first field with a problem, in the order of the form. */
  first: ApplicationField | undefined;
}

export function checkApplication(application: Application): CheckedApplication {
  const checked = ContactRequestSchema.safeParse({
    ...application,
    email: application.email.trim(),
    phone: application.phone.trim() || null,
    researchLine: application.researchLine.trim() || null,
  });
  if (checked.success) return { request: checked.data, problems: {}, first: undefined };

  const failed = FIELDS.filter((field) => checked.error.issues.some(({ path }) => path[0] === field));
  const problems = Object.fromEntries(
    failed.map((field) => [field, application[field].trim() ? "invalid" : "missing"] as const),
  );
  return { request: null, problems, first: failed[0] };
}
