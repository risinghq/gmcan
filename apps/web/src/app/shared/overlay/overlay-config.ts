import type { DialogConfig, DialogRef } from "@angular/cdk/dialog";
import { createGlobalPositionStrategy } from "@angular/cdk/overlay";
import type { Injector } from "@angular/core";

/** A centred panel that stays 16px clear of every viewport edge. */
export function panelConfig<D, R = unknown, C = unknown>(
  width: string,
  label: string,
  data?: D,
): DialogConfig<D, DialogRef<R, C>> {
  return {
    width,
    maxWidth: "calc(100vw - 32px)",
    maxHeight: "calc(100dvh - 32px)",
    panelClass: "dialog-panel",
    ariaLabel: label,
    ariaModal: true,
    data,
  };
}

/** A full-height panel against one side of the viewport. */
export function drawerConfig<R = unknown, C = unknown>(
  injector: Injector,
  side: "left" | "right",
  width: string,
  label: string,
): DialogConfig<unknown, DialogRef<R, C>> {
  const position = createGlobalPositionStrategy(injector).top("0");
  return {
    positionStrategy: side === "left" ? position.left("0") : position.right("0"),
    width,
    height: "100%",
    panelClass: ["drawer-panel", side === "left" ? "drawer-left" : "drawer-right"],
    ariaLabel: label,
    ariaModal: true,
  };
}
