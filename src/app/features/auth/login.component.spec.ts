import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { SessionService } from "../../core/services/session.service";
import { LoginComponent } from "./login.component";

describe("LoginComponent", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        { provide: SessionService, useValue: { isConfigured: false } },
      ],
    }).compileComponents();
  });

  it("explains that Supabase is unconfigured and disables signing in", () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll("button"),
    ) as HTMLButtonElement[];

    expect(
      fixture.nativeElement.querySelector(".configuration-note")?.textContent,
    ).toContain("Supabase authentication is not configured");
    expect(buttons.find((button) => button.type === "submit")?.disabled).toBe(
      true,
    );
  });

  it("opens the profile after signing in", async () => {
    TestBed.overrideProvider(SessionService, {
      useValue: { isConfigured: true, signInWithPassword: async () => null },
    });
    const navigate = vi
      .spyOn(TestBed.inject(Router), "navigateByUrl")
      .mockResolvedValue(true);

    await TestBed.createComponent(LoginComponent).componentInstance.signIn();

    expect(navigate).toHaveBeenCalledWith("/profile");
  });

  it("opens the profile after creating an account that needs no confirmation", async () => {
    TestBed.overrideProvider(SessionService, {
      useValue: {
        isConfigured: true,
        signUpWithPassword: async () => ({
          error: null,
          emailConfirmationRequired: false,
        }),
      },
    });
    const navigate = vi
      .spyOn(TestBed.inject(Router), "navigateByUrl")
      .mockResolvedValue(true);
    const component = TestBed.createComponent(LoginComponent).componentInstance;
    component.name.set("Ana");

    await component.createAccount();

    expect(navigate).toHaveBeenCalledWith("/profile");
  });

  it("requires a name to create an account", async () => {
    const signUpWithPassword = vi
      .fn()
      .mockResolvedValue({ error: null, emailConfirmationRequired: true });
    TestBed.overrideProvider(SessionService, {
      useValue: { isConfigured: true, signUpWithPassword },
    });
    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector("#auth-name")).toBeNull();

    component.switchMode();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector("#auth-name").required).toBe(
      true,
    );

    component.email.set("person@example.com");
    component.password.set("secret");
    component.name.set("   ");
    await component.createAccount();
    expect(signUpWithPassword).not.toHaveBeenCalled();
    expect(component.errorMessage()).toContain("Enter your name");

    component.name.set(" Ana ");
    await component.createAccount();
    expect(signUpWithPassword).toHaveBeenCalledWith(
      "person@example.com",
      "secret",
      "Ana",
    );
  });
});
