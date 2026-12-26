import { TestBed } from "@angular/core/testing";
import { Product } from "../../core/models/product.model";
import { CatalogStoreService } from "../../core/services/catalog-store.service";
import { SessionService } from "../../core/services/session.service";
import { RoutineStoreService } from "../../core/services/routine-store.service";
import { RoutinesComponent } from "./routines.component";

describe("RoutinesComponent", () => {
  let catalog: CatalogStoreService;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [RoutinesComponent] });
    catalog = TestBed.inject(CatalogStoreService);
  });

  function makeProduct(): Product {
    return {
      id: "product-1",
      name: "Daily Moisturizer",
      brand: "Test Brand",
      category: "skincare",
      routineStep: "moisturizer",
      baseType: "water",
      ingredientsRaw: "Aqua, Glycerin, Propanediol",
      dataSource: "Manually added",
      detectedActives: [],
      detectedAllergens: [],
    };
  }

  it("only enables Save Routine with a name and at least one assigned step", () => {
    const fixture = TestBed.createComponent(RoutinesComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const saveButton = fixture.nativeElement.querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement;
    expect(saveButton.disabled).toBe(true);

    component.routineName.set("Morning");
    fixture.detectChanges();
    expect(saveButton.disabled).toBe(true);

    catalog.products.set([makeProduct()]);
    component.slots.update((slots) =>
      slots.map((slot) =>
        slot.step === "moisturizer"
          ? { ...slot, product: makeProduct() }
          : slot,
      ),
    );
    fixture.detectChanges();
    expect(saveButton.disabled).toBe(false);

    component.saveRoutine();
    expect(component.savedRoutines().map((routine) => routine.name)).toContain(
      "Morning",
    );
  });

  it("renders Eyes & Brows and Lips as accessible optional slots", () => {
    const fixture = TestBed.createComponent(RoutinesComponent);
    fixture.detectChanges();

    const eyesLabel = fixture.nativeElement.querySelector(
      'label[for="step-eyes-brows"]',
    ) as HTMLLabelElement;
    const lipsLabel = fixture.nativeElement.querySelector(
      'label[for="step-lips"]',
    ) as HTMLLabelElement;

    expect(eyesLabel.textContent).toContain("Eyes & Brows");
    expect(eyesLabel.textContent).toContain("(optional)");
    expect(
      fixture.nativeElement
        .querySelector("#step-eyes-brows")
        .getAttribute("aria-label"),
    ).toBe("Eyes & Brows product (optional)");
    expect(lipsLabel.textContent).toContain("Lips");
    expect(lipsLabel.textContent).toContain("(optional)");
    expect(
      fixture.nativeElement
        .querySelector("#step-lips")
        .getAttribute("aria-label"),
    ).toBe("Lips product (optional)");
  });

  it("places Eyes & Brows and Lips before the final Setting Spray step", () => {
    const component =
      TestBed.createComponent(RoutinesComponent).componentInstance;
    const makeupSteps = component.makeupSteps.map(({ step, order }) => ({
      step,
      order,
    }));

    expect(makeupSteps.slice(-3)).toEqual([
      { step: "eyes-brows", order: 7 },
      { step: "lips", order: 8 },
      { step: "setting-spray", order: 9 },
    ]);
  });

  it("filters product options by routineStep and separates blush and bronzer", () => {
    const fixture = TestBed.createComponent(RoutinesComponent);
    catalog.products.set([
      { ...makeProduct(), id: "moisturizer", routineStep: "moisturizer" },
      {
        ...makeProduct(),
        id: "blush-product",
        name: "Blush",
        category: "makeup",
        routineStep: "blush",
      },
      {
        ...makeProduct(),
        id: "bronzer-product",
        name: "Bronzer",
        category: "makeup",
        routineStep: "bronzer",
      },
      { ...makeProduct(), id: "lip-product", routineStep: "lips" },
    ]);
    fixture.detectChanges();

    const optionValues = (step: string) =>
      Array.from(
        (
          fixture.nativeElement.querySelector(
            `#step-${step}`,
          ) as HTMLSelectElement
        ).options,
      ).map((option) => option.value);

    expect(fixture.nativeElement.querySelector("#step-skin-prep")).toBeNull();
    expect(optionValues("blush")).toEqual(["", "blush-product"]);
    expect(optionValues("bronzer")).toEqual(["", "bronzer-product"]);
    expect(optionValues("moisturizer")).toEqual(["", "moisturizer"]);
  });

  it("allows saving a custom product in a slot when the catalog is empty", () => {
    const fixture = TestBed.createComponent(RoutinesComponent);
    const component = fixture.componentInstance;
    component.routineName.set("My lip routine");
    component.customDrafts.set({
      lips: {
        name: "Custom lip balm",
        ingredients: "Squalane, Tocopherol, Parfum",
      },
    });

    component.assignCustomProduct("lips");
    fixture.detectChanges();

    expect(component.canSave()).toBe(true);
    expect(component.selectedProductId("lips")).toBe("custom-1");
    expect(
      component.slots().find((slot) => slot.step === "lips")?.product,
    ).toMatchObject({
      name: "Custom lip balm",
      baseType: "oil",
      detectedAllergens: ["fragrance"],
      dataSource: "User-entered (unverified)",
    });
  });

  it("renders warning icons and visible severity text for allergen matches", () => {
    const fixture = TestBed.createComponent(RoutinesComponent);
    const component = fixture.componentInstance;
    const session = TestBed.inject(SessionService);
    session.excludedAllergens.set(["fragrance"]);
    component.customDrafts.set({
      lips: {
        name: "Custom lip balm",
        ingredients: "Squalane, Tocopherol, Parfum",
      },
    });
    component.assignCustomProduct("lips");
    fixture.detectChanges();

    const warning = fixture.nativeElement.querySelector(
      ".warning-list li",
    ) as HTMLLIElement;
    expect(warning.querySelector("svg")?.getAttribute("aria-hidden")).toBe(
      "true",
    );
    expect(warning.querySelector(".severity-label")?.textContent).toContain(
      "High Risk",
    );
    expect(warning.querySelector("a")?.getAttribute("href")).toBe(
      "https://dermnetnz.org/topics/fragrance-allergy",
    );
  });

  it("keeps every skincare and makeup slot optional", () => {
    const fixture = TestBed.createComponent(RoutinesComponent);
    fixture.detectChanges();

    const optionalLabels = fixture.nativeElement.querySelectorAll(
      ".step-label .optional",
    );
    expect(optionalLabels.length).toBe(15);
  });

  it("confirms a save only after it succeeds and keeps the form when it fails", async () => {
    const store = TestBed.inject(RoutineStoreService);
    const component =
      TestBed.createComponent(RoutinesComponent).componentInstance;
    component.routineName.set("Morning");
    component.slots.update((slots) =>
      slots.map((slot) =>
        slot.step === "moisturizer"
          ? { ...slot, product: makeProduct() }
          : slot,
      ),
    );
    let finishSave!: (saved: boolean) => void;
    const save = vi
      .spyOn(store, "save")
      .mockImplementation(
        () => new Promise((resolve) => (finishSave = resolve)),
      );

    const failing = component.saveRoutine();
    expect(component.saving()).toBe(true);
    expect(component.saveMessage()).toBe("");
    await component.saveRoutine();
    expect(save).toHaveBeenCalledTimes(1);
    finishSave(false);
    await failing;
    expect(component.saveMessage()).toBe("");
    expect(component.saving()).toBe(false);
    expect(component.canSave()).toBe(true);

    const succeeding = component.saveRoutine();
    finishSave(true);
    await succeeding;
    expect(component.saveMessage()).toContain("Routine saved");
  });
});
