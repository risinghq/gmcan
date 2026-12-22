import { expect, test } from "bun:test";

import { checkApplication, readApplication } from "./application";

function typed(fields: Record<string, string>) {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return checkApplication(readApplication(form));
}

const COMPLETE = {
  profile: "researcher",
  name: " Ana Torres ",
  email: " ana@example.com ",
  phone: " ",
  affiliation: "UNMSM",
  researchLine: "Nanociencia",
  message: "Una estancia.",
};

test("names every required field of an empty form and starts at the first", () => {
  expect(typed({ message: "  " })).toEqual({
    request: null,
    problems: { name: "missing", email: "missing", affiliation: "missing", message: "missing" },
    first: "name",
  });
});

test("tells an invalid email from a missing one", () => {
  expect(typed({ ...COMPLETE, email: "ana@" })).toEqual({
    request: null,
    problems: { email: "invalid" },
    first: "email",
  });
});

test("sends trimmed values and leaves blank optional fields out", () => {
  expect(typed({ ...COMPLETE, researchLine: "" }).request).toEqual({
    profile: "researcher",
    name: "Ana Torres",
    email: "ana@example.com",
    phone: null,
    affiliation: "UNMSM",
    researchLine: null,
    message: "Una estancia.",
  });
});

test("falls back to the student profile when the posted one does not exist", () => {
  expect(typed({ ...COMPLETE, profile: "admin" }).request?.profile).toBe("student");
});
