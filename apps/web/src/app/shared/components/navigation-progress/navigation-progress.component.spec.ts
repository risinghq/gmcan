import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { Subject } from "rxjs";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { NavigationProgressComponent } from "./navigation-progress.component";

@Component({ template: "" })
class Page {}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it("shows progress only while a page is slow to open", async () => {
  const data = new Subject<string>();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: "slow", component: Page, resolve: { data: () => data } },
        { path: "**", component: Page },
      ]),
    ],
  });
  const router = TestBed.inject(Router);
  const fixture = TestBed.createComponent(NavigationProgressComponent);
  const bar = () => {
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector(".bar");
  };
  await router.navigateByUrl("/");

  const opening = router.navigateByUrl("/slow");
  await vi.advanceTimersByTimeAsync(100);
  expect(bar()).toBeNull();
  await vi.advanceTimersByTimeAsync(100);
  expect(bar()).not.toBeNull();

  data.next("ready");
  data.complete();
  await opening;
  expect(bar()).toBeNull();
});
