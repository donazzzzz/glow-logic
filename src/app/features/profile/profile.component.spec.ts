import { TestBed } from "@angular/core/testing";
import { Router } from "@angular/router";
import { ALLERGEN_CATEGORIES } from "../../core/models/product.model";
import { SessionService } from "../../core/services/session.service";
import { ProfileComponent } from "./profile.component";

describe("ProfileComponent", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProfileComponent],
    }).compileComponents();
  });

  it("adds and removes allergen exclusions in the session", () => {
    const fixture = TestBed.createComponent(ProfileComponent);
    const session = TestBed.inject(SessionService);

    fixture.componentInstance.toggleAllergen("fragrance");
    expect(session.excludedAllergens()).toEqual(["fragrance"]);

    fixture.componentInstance.toggleAllergen("fragrance");
    expect(session.excludedAllergens()).toEqual([]);
  });

  it("locks the exclusions while the saved ones are unknown", () => {
    const fixture = TestBed.createComponent(ProfileComponent);
    const session = TestBed.inject(SessionService);
    const retry = vi.spyOn(session, "loadPreferences").mockResolvedValue();
    session.preferencesLoadFailed.set(true);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;

    const boxes = Array.from(
      page.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
    );
    expect(boxes.every((box) => box.disabled)).toBe(true);
    page.querySelector<HTMLButtonElement>(".load-error button")?.click();
    expect(retry).toHaveBeenCalled();
  });

  it("offers every allergen category as an exclusion", () => {
    const component =
      TestBed.createComponent(ProfileComponent).componentInstance;

    expect(component.allergenOptions.map(({ value }) => value)).toEqual([
      ...ALLERGEN_CATEGORIES,
    ]);
  });

  it("saves a trimmed name and reports a failure", async () => {
    const fixture = TestBed.createComponent(ProfileComponent);
    const component = fixture.componentInstance;
    const updateName = vi
      .spyOn(TestBed.inject(SessionService), "updateName")
      .mockResolvedValue(null);

    component.name.set("   ");
    await component.saveName();
    expect(updateName).not.toHaveBeenCalled();

    component.name.set(" Ana ");
    await component.saveName();
    expect(updateName).toHaveBeenCalledWith("Ana");
    expect(component.nameMessage()).toBe("Name saved.");

    updateName.mockResolvedValue("offline");
    await component.saveName();
    expect(component.nameMessage()).toContain("Could not save your name");
  });

  it("signs out and opens the login page", async () => {
    const component =
      TestBed.createComponent(ProfileComponent).componentInstance;
    vi.spyOn(TestBed.inject(SessionService), "signOut").mockResolvedValue(null);
    const navigate = vi
      .spyOn(TestBed.inject(Router), "navigateByUrl")
      .mockResolvedValue(true);

    await component.signOut();

    expect(navigate).toHaveBeenCalledWith("/login");
  });
});
