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
