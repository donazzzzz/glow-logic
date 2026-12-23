import { Component, inject, signal } from "@angular/core";
import { Router, RouterLink, RouterOutlet } from "@angular/router";

@Component({
  selector: "glow-root",
  standalone: true,
  imports: [RouterLink, RouterOutlet],
  templateUrl: "./app.html",
  styleUrl: "./app.css",
})
export class AppComponent {
  private readonly router = inject(Router);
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
}
