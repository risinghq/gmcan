import { applyEach, applyWhen, disabled, maxLength, type SchemaPathTree, validate } from "@angular/forms/signals";
import { filled, filledEmail, newPassword } from "@app/shared/form-rules";
import { dayValue } from "@app/shared/utils/date";
import type { AdminMember, MemberCreate, MemberProfileWrite, MemberWrite } from "@gmcan/contracts/admin";
import { translationsBy } from "@gmcan/contracts/locale";
import type { GenderCode, MemberTypeCode, PrefixCode, RoleCode } from "@gmcan/contracts/public";

export const BIO_MAX = 500;

/** Native selects and radios hold text, so an unset code is "" and the active flag is "1" or "0". */
export interface ProfileFields {
  firstName: string;
  middleName: string;
  lastName: string;
  maternalName: string;
  birthDate: string;
  email: string;
  genderCode: string;
  prefixCode: string;
  translations: AdminMember["translations"];
}

export interface PasswordFields {
  password: string;
  confirmPassword: string;
}

export interface PasswordChangeFields extends PasswordFields {
  currentPassword: string;
}

export interface MemberFields {
  profile: ProfileFields;
  memberTypeCode: string;
  dni: string;
  roleCode: RoleCode;
  isActive: "1" | "0";
  credentials: PasswordFields;
}

/** The API keeps the given names in one field. The form shows the first one apart from the rest. */
export function profileFields(member: AdminMember | null): ProfileFields {
  const [firstName = "", ...rest] = member?.firstName.trim().split(/\s+/) ?? [];
  return {
    firstName,
    middleName: rest.join(" "),
    lastName: member?.lastName ?? "",
    maternalName: member?.maternalName ?? "",
    birthDate: member ? dayValue(member.birthDate) : "",
    email: member?.email ?? "",
    genderCode: member?.genderCode ?? "",
    prefixCode: member?.prefixCode ?? "",
    translations: member?.translations ?? translationsBy(() => ({ bio: "" })),
  };
}

export function passwordFields(): PasswordFields {
  return { password: "", confirmPassword: "" };
}

export function passwordChangeFields(): PasswordChangeFields {
  return { currentPassword: "", ...passwordFields() };
}

export function memberFields(member: AdminMember | null): MemberFields {
  return {
    profile: profileFields(member),
    memberTypeCode: member?.memberTypeCode ?? "",
    dni: member?.dni ?? "",
    roleCode: member?.roleCode ?? "researcher",
    isActive: member?.isActive === 0 ? "0" : "1",
    credentials: passwordFields(),
  };
}

export function profileRules(profile: SchemaPathTree<ProfileFields>): void {
  filled(profile.firstName);
  filled(profile.lastName);
  filledEmail(profile.email);
  applyEach(profile.translations, (fields) => {
    filled(fields.bio);
    maxLength(fields.bio, BIO_MAX);
  });
}

export function passwordRules(pair: SchemaPathTree<PasswordFields>): void {
  newPassword(pair.password);
  validate(pair.confirmPassword, ({ value, valueOf }) =>
    value() === valueOf(pair.password) ? undefined : { kind: "mismatch" },
  );
}

export function passwordChangeRules(change: SchemaPathTree<PasswordChangeFields>): void {
  filled(change.currentPassword);
  passwordRules(change);
}

/** The DNI and the password are set once, when the member is registered. */
export function memberRules(editing: () => boolean) {
  return (member: SchemaPathTree<MemberFields>): void => {
    profileRules(member.profile);
    filled(member.memberTypeCode);
    disabled(member.dni, () => editing());
    applyWhen(
      member,
      () => !editing(),
      (creating) => {
        filled(creating.dni);
        passwordRules(creating.credentials);
      },
    );
  };
}

export function toProfileWrite(value: ProfileFields): MemberProfileWrite {
  return {
    email: value.email.trim(),
    firstName: [value.firstName.trim(), value.middleName.trim()].filter(Boolean).join(" "),
    lastName: value.lastName.trim(),
    maternalName: value.maternalName.trim() || null,
    birthDate: value.birthDate || null,
    prefixCode: (value.prefixCode || null) as PrefixCode | null,
    genderCode: (value.genderCode || null) as GenderCode | null,
    translations: value.translations,
  };
}

/** `memberRules` guarantees the member type. */
export function toMemberWrite(value: MemberFields): MemberWrite {
  return {
    ...toProfileWrite(value.profile),
    memberTypeCode: value.memberTypeCode as MemberTypeCode,
    roleCode: value.roleCode,
    isActive: value.isActive === "1" ? 1 : 0,
  };
}

export function toMemberCreate(value: MemberFields): MemberCreate {
  return { ...toMemberWrite(value), dni: value.dni.trim(), password: value.credentials.password };
}
