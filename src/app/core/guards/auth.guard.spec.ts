import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { SessionService } from "../services/session.service";
import { authGuard, guestGuard } from "./auth.guard";

@Component({ template: "" })
class PageComponent {}

describe("route guards", () => {
  async function visit(url: string, isAuthenticated: boolean): Promise<string> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: "", pathMatch: "full", component: PageComponent },
          {
            path: "login",
            component: PageComponent,
            canActivate: [guestGuard],
          },
          {
            path: "profile",
            component: PageComponent,
            canActivate: [authGuard],
          },
        ]),
        {
          provide: SessionService,
          useValue: {
            initialized: Promise.resolve(),
            isAuthenticated: signal(isAuthenticated),
          },
        },
      ],
    });
    const router = TestBed.inject(Router);
    await router.navigateByUrl(url);
    return router.url;
  }

  it("sends signed-in users from the login page to the homepage", async () => {
    expect(await visit("/login", true)).toBe("/");
  });

  it("lets signed-out users open the login page", async () => {
    expect(await visit("/login", false)).toBe("/login");
  });

  it("sends signed-out users from the profile to the login page", async () => {
    expect(await visit("/profile", false)).toBe("/login");
  });
});
