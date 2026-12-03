import type { ApplicantProfile, ContactRequest } from "@gmcan/contracts/public";

import { escapeHtml } from "../lib/html.js";
import type { Mail } from "../services/mail.js";

const PROFILE_NAMES: Record<ApplicantProfile, string> = {
  student: "Estudiante o tesista",
  researcher: "Investigador",
  organization: "Empresa o institución",
};

const singleLine = (text: string) => text.replace(/[\r\n]+/g, " ");

function row(label: string, value: string): string {
  return `<p><strong>${label}:</strong> ${value}</p>`;
}

/** The message the institutional address receives for one application from the join page. */
export function applicationMail(application: ContactRequest, to: string): Mail {
  const profile = PROFILE_NAMES[application.profile];
  const email = escapeHtml(application.email);

  return {
    to: [to],
    subject: `GMCAN: ${profile} - ${singleLine(application.name)}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>${profile}</h2>
        ${row("Nombre", escapeHtml(application.name))}
        ${row("Correo", `<a href="mailto:${email}">${email}</a>`)}
        ${row("Teléfono", escapeHtml(application.phone || "—"))}
        ${row("Universidad o institución", escapeHtml(application.affiliation))}
        ${row("Línea de interés", escapeHtml(application.researchLine ?? "Aún no lo sabe"))}
        <p><strong>Mensaje:</strong></p>
        <div style="padding: 15px; border-left: 4px solid #1a7f1f; white-space: pre-wrap;">${escapeHtml(application.message)}</div>
      </div>
    `,
  };
}
