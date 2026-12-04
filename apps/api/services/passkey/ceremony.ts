import {
  type AuthenticationResponseJSON,
  type AuthenticatorTransport,
  generateAuthenticationOptions,
  generateRegistrationOptions,
  type RegistrationResponseJSON,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";

import { getFrontendUrl } from "../../config.js";
import type { Credential, StoredCredential } from "./store.js";

/** A passkey belongs to the site the member signs in on, which is the frontend's origin. */
function relyingParty() {
  const url = new URL(getFrontendUrl());
  return { id: url.hostname, origin: url.origin };
}

export interface Holder {
  id: number;
  email: string;
  name: string;
}

/**
 * Options for a new discoverable passkey, so sign-in needs no email. The member's existing passkeys
 * are excluded, so a device that holds one is not offered a second.
 */
export function registrationOptions(holder: Holder, existing: string[]) {
  return generateRegistrationOptions({
    rpName: "GMCAN",
    rpID: relyingParty().id,
    userID: new TextEncoder().encode(String(holder.id)),
    userName: holder.email,
    userDisplayName: holder.name,
    excludeCredentials: existing.map((id) => ({ id })),
    attestationType: "none",
    authenticatorSelection: { residentKey: "required", userVerification: "preferred" },
  });
}

/** The new credential, or null when the answer does not verify. */
export async function verifyRegistration(answer: unknown, challenge: string): Promise<Credential | null> {
  const rp = relyingParty();
  const result = await verifyRegistrationResponse({
    response: answer as RegistrationResponseJSON,
    expectedChallenge: challenge,
    expectedOrigin: rp.origin,
    expectedRPID: rp.id,
    requireUserVerification: false,
  }).catch(() => null);
  if (!result?.verified) return null;

  const { credential } = result.registrationInfo;
  return {
    id: credential.id,
    publicKey: isoBase64URL.fromBuffer(credential.publicKey),
    counter: credential.counter,
    transports: credential.transports ?? [],
  };
}

export function authenticationOptions() {
  return generateAuthenticationOptions({ rpID: relyingParty().id, userVerification: "preferred" });
}

/** The passkey's new signature counter, or null when the signature does not verify. */
export async function verifyAuthentication(
  answer: unknown,
  challenge: string,
  stored: StoredCredential,
): Promise<number | null> {
  const rp = relyingParty();
  const result = await verifyAuthenticationResponse({
    response: answer as AuthenticationResponseJSON,
    expectedChallenge: challenge,
    expectedOrigin: rp.origin,
    expectedRPID: rp.id,
    requireUserVerification: false,
    credential: {
      id: stored.id,
      publicKey: isoBase64URL.toBuffer(stored.publicKey),
      counter: stored.counter,
      transports: stored.transports as AuthenticatorTransport[],
    },
  }).catch(() => null);
  return result?.verified ? result.authenticationInfo.newCounter : null;
}
