import { type AbstractControl, FormControl, FormGroup, type ValidationErrors, Validators } from "@angular/forms";
import { localeForm } from "@app/dashboard/forms/locale-form";
import { parseLocalDate, toIsoDate } from "@app/shared/utils/date";
import type { AdminMember, MemberProfileWrite, MemberWrite } from "@gmcan/contracts/admin";
import { PASSWORD_MIN_LENGTH } from "@gmcan/contracts/formats";
import type { GenderCode, MemberTypeCode, PrefixCode, RoleCode } from "@gmcan/contracts/public";

import { optionalText, requiredText } from "../forms/text-fields";

export const BIO_MAX = 500;

export function profileForm() {
  return new FormGroup({
    firstName: requiredText(),
    middleName: optionalText(),
    lastName: requiredText(),
    maternalName: optionalText(),
    birthDate: new FormControl<Date | null>(null),
    email: new FormControl("", { nonNullable: true, validators: [Validators.required, Validators.email] }),
    genderCode: new FormControl<GenderCode | null>(null),
    prefixCode: new FormControl<PrefixCode | null>(null),
    translations: localeForm(() => ({ bio: requiredText() })),
  });
}

export type ProfileForm = ReturnType<typeof profileForm>;
type ProfileValue = ReturnType<ProfileForm["getRawValue"]>;

/** The API keeps the given names in one field. The form shows the first one apart from the rest. */
export function profileValue(member: AdminMember): ProfileValue {
  const [firstName = "", ...rest] = member.firstName.trim().split(/\s+/);
  return {
    firstName,
    middleName: rest.join(" "),
    lastName: member.lastName,
    maternalName: member.maternalName ?? "",
    birthDate: parseLocalDate(member.birthDate) ?? null,
    email: member.email,
    genderCode: member.genderCode,
    prefixCode: member.prefixCode,
    translations: member.translations,
  };
}

export function toProfileWrite(value: ProfileValue): MemberProfileWrite {
  return {
    email: value.email.trim(),
    firstName: [value.firstName.trim(), value.middleName.trim()].filter(Boolean).join(" "),
    lastName: value.lastName.trim(),
    maternalName: value.maternalName.trim() || null,
    birthDate: value.birthDate ? toIsoDate(value.birthDate) : null,
    prefixCode: value.prefixCode,
    genderCode: value.genderCode,
    translations: value.translations,
  };
}

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const { password, confirmPassword } = group.value as { password?: string; confirmPassword?: string };
  return password === confirmPassword ? null : { passwordMismatch: true };
}

export function memberForm() {
  return new FormGroup({
    profile: profileForm(),
    memberTypeCode: new FormControl<MemberTypeCode | null>(null, Validators.required),
    dni: requiredText(),
    roleCode: new FormControl<RoleCode>("researcher", { nonNullable: true }),
    isActive: new FormControl<0 | 1>(1, { nonNullable: true }),
    credentials: new FormGroup(
      {
        password: new FormControl("", {
          nonNullable: true,
          validators: [Validators.required, Validators.minLength(PASSWORD_MIN_LENGTH)],
        }),
        confirmPassword: new FormControl("", { nonNullable: true }),
      },
      { validators: passwordsMatch },
    ),
  });
}

type MemberFormValue = ReturnType<ReturnType<typeof memberForm>["getRawValue"]>;

export function toMemberWrite(value: MemberFormValue): MemberWrite {
  if (!value.memberTypeCode) throw new Error("The member form is incomplete");
  return {
    ...toProfileWrite(value.profile),
    memberTypeCode: value.memberTypeCode,
    roleCode: value.roleCode,
    isActive: value.isActive,
  };
}

export function memberValue(member: AdminMember): Partial<MemberFormValue> {
  return {
    profile: profileValue(member),
    memberTypeCode: member.memberTypeCode,
    dni: member.dni,
    roleCode: member.roleCode,
    isActive: member.isActive,
  };
}
