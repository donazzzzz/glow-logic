import { ChangeDetectorRef, Component, inject, signal } from "@angular/core";
import { Router, RouterLink, RouterOutlet } from "@angular/router";
import { AccountSaveService } from "./core/services/account-save.service";
import { SessionService } from "./core/services/session.service";
import { SaveErrorComponent } from "./shared/save-error/save-error.component";

@Component({
  selector: "glow-root",
  standalone: true,
  imports: [RouterLink, RouterOutlet, SaveErrorComponent],
  templateUrl: "./app.html",
  styleUrl: "./app.css",
  host: { "(document:keydown.escape)": "closeMenu()" },
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly changes = inject(ChangeDetectorRef);
  readonly session = inject(SessionService);
  readonly accountSave = inject(AccountSaveService);
  readonly menuOpen = signal(false);
  readonly pages = [
    { path: "/", label: "Home" },
    { path: "/catalog", label: "Catalog" },
    { path: "/shelf", label: "My shelf" },
    { path: "/routines", label: "Routines" },
    { path: "/trending", label: "Trending" },
  ];

  /** Set in index.html before the page shows, so it does not flash white. */
  readonly nightMode = signal(
    document.documentElement.dataset["theme"] === "dark",
  );
  readonly moonIcon = "M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z";
  readonly sunIcon =
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5";

  toggleNightMode(): void {
    const theme = this.nightMode() ? "light" : "dark";
    this.nightMode.set(theme === "dark");
    document.documentElement.dataset["theme"] = theme;
    try {
      localStorage.setItem("glowlogic-theme", theme);
    } catch {
      // Storage can be blocked. Then the choice lasts until the page reloads.
    }
  }

  toggleMenu(): void {
    this.setMenu(!this.menuOpen());
  }

  closeMenu(): void {
    if (this.menuOpen()) this.setMenu(false);
  }

  /** Moves keyboard focus into the menu, and back to its button on closing. */
  private setMenu(open: boolean): void {
    this.menuOpen.set(open);
    this.changes.detectChanges();
    document.getElementById(open ? "menu-close" : "menu-button")?.focus();
  }

  /** A new page starts at the top; filter changes keep the scroll position. */
  scrollToTop(): void {
    window.scrollTo(0, 0);
  }

  currentRoute(): string {
    return `/${this.router.url.split("?")[0].split("/").filter(Boolean)[0] ?? ""}`;
  }
}
