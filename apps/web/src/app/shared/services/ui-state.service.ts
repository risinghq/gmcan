import { Injectable, signal } from "@angular/core";
import { createGroup } from "@app/shared/models/group";
import type { PublicGroup } from "@gmcan/contracts/public";

@Injectable({ providedIn: "root" })
export class UiStateService {
  private readonly groupInfoState = signal<PublicGroup>(createGroup());
  private readonly sessionEndingState = signal(false);
  private readonly methodLanguageState = signal<0 | 1>(0);

  readonly groupInfo = this.groupInfoState.asReadonly();
  readonly sessionEnding = this.sessionEndingState.asReadonly();
  readonly methodLanguage = this.methodLanguageState.asReadonly();

  setGroupInfo(group: PublicGroup): void {
    this.groupInfoState.set(group);
  }

  beginSessionEnd(): void {
    this.sessionEndingState.set(true);
  }

  acknowledgeSessionEnd(): void {
    this.sessionEndingState.set(false);
  }

  setMethodLanguage(value: 0 | 1): void {
    this.methodLanguageState.set(value);
  }
}
