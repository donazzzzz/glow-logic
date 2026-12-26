import { signal } from "@angular/core";

export type LoadStatus = "ready" | "loading" | "error";

/** Tracks one load of account data, so a failed load is not shown as empty. */
export class AccountLoad {
  readonly status = signal<LoadStatus>("ready");
  private latestRun = 0;

  async run<Result extends { error: string | null }>(
    request: () => Promise<Result>,
    apply: (result: Result) => void,
  ): Promise<void> {
    const run = ++this.latestRun;
    this.status.set("loading");
    let result: Result | null = null;
    try {
      result = await request();
    } catch {
      // Reported below, the same way as an error in the response.
    }

    // A newer load, or signing out, replaces this one.
    if (run !== this.latestRun) return;
    if (!result || result.error !== null) {
      this.status.set("error");
      return;
    }
    apply(result);
    this.status.set("ready");
  }

  cancel(): void {
    this.latestRun += 1;
    this.status.set("ready");
  }
}
