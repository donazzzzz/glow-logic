import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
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

  it("explains that Supabase is unconfigured and disables auth actions", () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll("button"),
    ) as HTMLButtonElement[];

    expect(
      fixture.nativeElement.querySelector(".configuration-note")?.textContent,
    ).toContain("Supabase authentication is not configured");
    expect(buttons).toHaveLength(2);
    expect(buttons.every((button) => button.disabled)).toBe(true);
  });
});
