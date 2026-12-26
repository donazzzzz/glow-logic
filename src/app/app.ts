import { Component, inject, signal } from "@angular/core";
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
})
export class AppComponent {
  private readonly router = inject(Router);
  readonly session = inject(SessionService);
  readonly accountSave = inject(AccountSaveService);
  readonly menuOpen = signal(false);

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  currentRoute(): string {
    return `/${this.router.url.split("?")[0].split("/").filter(Boolean)[0] ?? ""}`;
  }

  navigateTo(path: string): void {
    this.closeMenu();
    void this.router.navigateByUrl(path);
  }

  async signOut(): Promise<void> {
    const error = await this.session.signOut();
    this.closeMenu();
    if (!error) await this.router.navigateByUrl("/login");
  }
}
