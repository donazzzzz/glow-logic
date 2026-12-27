import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { AppComponent } from "./app";
import { routes } from "./app.routes";
import { SessionService } from "./core/services/session.service";
import { AccountSaveService } from "./core/services/account-save.service";

@Component({ template: "" })
class EmptyPageComponent {}

describe("AppComponent", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it("creates the application root", () => {
    const fixture = TestBed.createComponent(AppComponent);

    expect(fixture.componentInstance).toBeTruthy();
  });

  it("renders a three-line menu button and opens the side panel", () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    const menuButton = fixture.nativeElement.querySelector("#menu-button");
    expect(menuButton).toBeTruthy();
    expect(menuButton.querySelectorAll("span").length).toBe(3);
    expect(menuButton.parentElement?.firstElementChild).toBe(menuButton);

    menuButton.click();
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector("#side-navigation"),
    ).toBeTruthy();
    expect(
      fixture.nativeElement
        .querySelector("#side-navigation")
        .closest(".topbar"),
    ).toBeNull();
    expect(menuButton.getAttribute("aria-expanded")).toBe("true");
  });

  it("keeps the keyboard in the open menu and returns it to the button", () => {
    const fixture = TestBed.createComponent(AppComponent);
    const page: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    const menuButton = page.querySelector<HTMLElement>("#menu-button")!;
    const pageIsBlocked = () =>
      [".topbar", "main", ".site-footer"].map(
        (selector) => page.querySelector<HTMLElement>(selector)!.inert,
      );
    const escape = () =>
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));

    menuButton.click();
    expect(pageIsBlocked()).toEqual([true, true, true]);
    expect(document.activeElement?.id).toBe("menu-close");

    escape();
    expect(pageIsBlocked()).toEqual([false, false, false]);
    expect(document.activeElement).toBe(menuButton);

    menuButton.blur();
    escape();
    expect(document.activeElement).not.toBe(menuButton);
  });

  it("links to every page from the top bar", () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    const links = fixture.nativeElement.querySelectorAll(".topbar nav a");
    expect(
      Array.from<HTMLElement>(links).map((link) => link.getAttribute("href")),
    ).toEqual([
      "/",
      "/catalog",
      "/shelf",
      "/routines",
      "/trending",
      "/profile",
    ]);
  });

  it("starts in light mode, switches to night mode and remembers it", () => {
    const root = document.documentElement;
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector(".theme-button");
    expect(button.getAttribute("aria-pressed")).toBe("false");

    button.click();
    fixture.detectChanges();
    expect(root.dataset["theme"]).toBe("dark");
    expect(localStorage.getItem("glowlogic-theme")).toBe("dark");
    expect(button.getAttribute("aria-pressed")).toBe("true");

    button.click();
    fixture.detectChanges();
    expect(root.dataset["theme"]).toBe("light");
    expect(localStorage.getItem("glowlogic-theme")).toBe("light");
    expect(button.getAttribute("aria-pressed")).toBe("false");

    localStorage.removeItem("glowlogic-theme");
    delete root.dataset["theme"];
  });

  it("gives every page its own title", () => {
    const titles = routes.map((route) => String(route.title));

    expect(titles.every((title) => title.includes("GlowLogic"))).toBe(true);
    expect(new Set(titles).size).toBe(routes.length);
  });

  it("announces a failed account save and lets the user dismiss it", () => {
    const fixture = TestBed.createComponent(AppComponent);
    const accountSave = TestBed.inject(AccountSaveService);
    accountSave.error.set("Could not add Daily Moisturizer to your shelf.");
    fixture.detectChanges();

    const alert = fixture.nativeElement.querySelector("[role='alert']");
    expect(alert.textContent).toContain("Not saved.");
    expect(alert.textContent).toContain("Could not add Daily Moisturizer");

    alert.querySelector("button").click();
    fixture.detectChanges();

    expect(accountSave.error()).toBe("");
    expect(alert.textContent.trim()).toBe("");
  });

  it("shows the account name under Profile and no sign-out button", () => {
    const session = TestBed.inject(SessionService);
    const fixture = TestBed.createComponent(AppComponent);
    fixture.componentInstance.toggleMenu();
    const profileText = () => {
      fixture.detectChanges();
      return fixture.nativeElement
        .querySelector(".profile-name")
        .textContent.trim();
    };
    expect(profileText()).toBe("Sign in");

    session.isAuthenticated.set(true);
    expect(profileText()).toBe("Add your name");

    session.userName.set("Ana");
    expect(profileText()).toBe("Ana");
    expect(
      fixture.nativeElement.querySelector("#side-navigation").textContent,
    ).not.toContain("Sign out");
  });

  it("starts a new page at the top but keeps the position for filter changes", async () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const router = TestBed.inject(Router);
    router.resetConfig([{ path: "catalog", component: EmptyPageComponent }]);
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    await router.navigateByUrl("/catalog");
    expect(scrollTo).toHaveBeenCalledTimes(1);

    await router.navigateByUrl("/catalog?q=balm");
    expect(scrollTo).toHaveBeenCalledTimes(1);
    scrollTo.mockRestore();
  });
});
