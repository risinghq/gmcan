declare namespace Cloudflare {
  interface Env {
    API: Fetcher;
  }
}

declare namespace App {
  interface Locals {
    timing: import("@gmcan/contracts/timing").Timing;
  }
}
