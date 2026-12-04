import { schema } from "@angular/forms/signals";
import { filled, filledEmail } from "@app/shared/form-rules";
import type { ApplicantProfile, ContactRequest } from "@gmcan/contracts/public";

export interface Application {
  profile: ApplicantProfile;
  name: string;
  email: string;
  phone: string;
  affiliation: string;
  researchLine: string;
  message: string;
}

export const blankApplication = (): Application => ({
  profile: "student",
  name: "",
  email: "",
  phone: "",
  affiliation: "",
  researchLine: "",
  message: "",
});

export const applicationRules = schema<Application>((path) => {
  filled(path.name);
  filledEmail(path.email);
  filled(path.affiliation);
  filled(path.message);
});

export function toContactRequest(value: Application): ContactRequest {
  return {
    profile: value.profile,
    name: value.name.trim(),
    email: value.email.trim(),
    phone: value.phone.trim() || null,
    affiliation: value.affiliation.trim(),
    researchLine: value.researchLine || null,
    message: value.message.trim(),
  };
}
