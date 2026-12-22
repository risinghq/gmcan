import { env } from "../config/env.js";
import { AppError } from "../lib/errors/app-error.js";

const RESEND_URL = "https://api.resend.com/emails";

export interface Mail {
  /** Replaces the configured sender. */
  from?: string;
  to: string[];
  subject: string;
  html: string;
}

export function mailNotConfigured(): AppError {
  return new AppError("unavailable", "Email is not configured");
}

/** Throws an unavailable AppError unless email can be sent, so callers can refuse before changing any state. */
export function assertMailConfigured(): void {
  if (!env.EMAIL_FROM || !env.RESEND_API_KEY) throw mailNotConfigured();
}

/** Sends one message through Resend. `send` exists so a test can observe the request. */
export async function sendResend(
  config: { apiKey: string; from: string },
  mail: Mail,
  send: typeof fetch = fetch,
): Promise<void> {
  const response = await send(RESEND_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ...mail, from: mail.from ?? config.from }),
  });
  if (!response.ok) {
    console.error(`Resend rejected the message: ${response.status} ${await response.text()}`);
    throw new AppError("upstream_failure", "Email could not be sent");
  }
}

export async function sendMail(mail: Mail): Promise<void> {
  assertMailConfigured();
  await sendResend({ apiKey: env.RESEND_API_KEY as string, from: env.EMAIL_FROM as string }, mail);
}

export interface Mailer {
  assertConfigured(): void;
  send(mail: Mail): Promise<void>;
}

export const resendMailer: Mailer = { assertConfigured: assertMailConfigured, send: sendMail };
