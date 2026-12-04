import { Injectable } from "@angular/core";
import {
  type AuthenticationResponseJSON,
  browserSupportsWebAuthn,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
  type RegistrationResponseJSON,
  startAuthentication,
  startRegistration,
} from "@simplewebauthn/browser";

type Options = Record<string, unknown>;

/** The browser's passkey prompts. A cancelled or timed-out prompt rejects with a `NotAllowedError`. */
@Injectable({ providedIn: "root" })
export class Authenticator {
  supported(): boolean {
    return browserSupportsWebAuthn();
  }

  create(options: Options): Promise<RegistrationResponseJSON> {
    return startRegistration({ optionsJSON: options as unknown as PublicKeyCredentialCreationOptionsJSON });
  }

  get(options: Options): Promise<AuthenticationResponseJSON> {
    return startAuthentication({ optionsJSON: options as unknown as PublicKeyCredentialRequestOptionsJSON });
  }
}
