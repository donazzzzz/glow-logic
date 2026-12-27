import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { CompatibilityWarning } from "../../core/models/compatibility.model";
import { Product } from "../../core/models/product.model";
import { Routine } from "../../core/models/routine.model";
import { CatalogStoreService } from "../../core/services/catalog-store.service";
import { SessionService } from "../../core/services/session.service";
import { RoutineStoreService } from "../../core/services/routine-store.service";
import { ShelfStoreService } from "../../core/services/shelf-store.service";
import { RoutineDiagnosticsComponent } from "./routine-diagnostics.component";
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
    expect(component.productFor("lips")?.id).toBe("custom-1");
    expect(
      component.slots().find((slot) => slot.step === "lips")?.product,
    ).toMatchObject({
      name: "Custom lip balm",
      baseType: "oil",
      detectedAllergens: ["fragrance"],
      dataSource: "User-entered (unverified)",
    });
  });

  it("closes the custom product form after it is used or left", () => {
    const fixture = TestBed.createComponent(RoutinesComponent);
    fixture.componentInstance.customDrafts.set({
      lips: { name: "Custom lip balm", ingredients: "" },
    });
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const select = page.querySelector<HTMLSelectElement>("#step-lips")!;
    const form = select.parentElement!.querySelector("details")!;

    form.open = true;
    form.querySelector("input")!.focus();
    form.querySelector("textarea")!.focus();
    expect(form.open).toBe(true);
    page.querySelector<HTMLElement>("#step-blush")!.focus();
    expect(form.open).toBe(false);

    form.open = true;
    const use = form.querySelector("button")!;
    use.focus();
    use.click();
    fixture.detectChanges();
    expect(form.open).toBe(false);
    expect(document.activeElement).toBe(select);
    expect(select.selectedOptions[0].textContent).toContain("Custom lip balm");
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

  describe("saved routines", () => {
    const custom: Product = {
      ...makeProduct(),
      id: "custom-4",
      name: "My serum",
      brand: "Custom",
      ingredientsRaw: "Aqua, Glycerin, Panthenol",
      dataSource: "User-entered (unverified)",
    };
    const saved: Routine = {
      id: "routine-1",
      name: "Evening care",
      period: "pm",
      slots: [
        { step: "serum", product: custom },
        { step: "moisturizer", product: makeProduct() },
      ],
    };

    function setup() {
      catalog.products.set([makeProduct()]);
      const store = TestBed.inject(RoutineStoreService);
      store.routines.set([saved]);
      const fixture = TestBed.createComponent(RoutinesComponent);
      fixture.detectChanges();
      const button = (label: string) =>
        fixture.nativeElement.querySelector(
          `button[aria-label="${label}"]`,
        ) as HTMLButtonElement;
      const select = (step: string) =>
        fixture.nativeElement.querySelector(
          `#step-${step}`,
        ) as HTMLSelectElement;
      return {
        store,
        fixture,
        component: fixture.componentInstance,
        button,
        select,
      };
    }

    afterEach(() => vi.restoreAllMocks());

    it("loads a routine into the form, including custom products", () => {
      const { fixture, component, button, select } = setup();

      button("Edit Evening care").click();
      fixture.detectChanges();

      expect(component.routineName()).toBe("Evening care");
      expect(component.period()).toBe("pm");
      expect(select("serum").value).toBe("custom-4");
      expect(select("moisturizer").value).toBe(makeProduct().id);
      expect(select("toner").value).toBe("");
      expect(component.draftFor("serum").name).toBe("My serum");
      expect(
        fixture.nativeElement.querySelector(".editing-note").textContent,
      ).toContain("Evening care");

      const toner = select("toner").parentElement!;
      const name = toner.querySelector<HTMLInputElement>("details input")!;
      name.value = "New";
      name.dispatchEvent(new Event("input"));
      fixture.detectChanges();
      toner.querySelector<HTMLButtonElement>("details button")!.click();
      fixture.detectChanges();
      expect(select("toner").value).toBe("custom-5");
      expect(component.productFor("toner")?.name).toBe("New");
    });

    it("updates the routine instead of adding a copy, then clears the form", async () => {
      const { store, fixture, component, button, select } = setup();
      button("Edit Evening care").click();
      component.routineName.set("Late evening");

      await component.saveRoutine();
      fixture.detectChanges();

      expect(store.routines()).toHaveLength(1);
      expect(store.routines()[0]).toMatchObject({
        id: "routine-1",
        name: "Late evening",
        period: "pm",
      });
      expect(component.editingId()).toBeNull();
      expect(component.assignedProductCount()).toBe(0);
      expect(select("moisturizer").value).toBe("");
      expect(component.saveMessage()).toContain("Routine saved");
    });

    it("prints only the filled steps of a saved routine, in order", () => {
      const { fixture, button } = setup();
      const page: HTMLElement = fixture.nativeElement;
      const sheet = () => page.querySelector("glow-routine-sheet");
      let printed: string[] = [];
      const print = vi.fn(() => {
        expect(sheet()?.querySelector("h1")?.textContent).toBe("Evening care");
        expect(sheet()?.textContent).toContain("Evening routine");
        expect(sheet()?.textContent).toContain("Not medical advice");
        printed = [...sheet()!.querySelectorAll("li")].map((item) =>
          item.textContent!.replace(/\s+/g, " ").trim(),
        );
      });
      vi.stubGlobal("print", print);

      button("Print Evening care").click();
      expect(print).toHaveBeenCalledOnce();
      expect(printed).toEqual([
        "Serum My serum",
        "Moisturizer Test Brand Daily Moisturizer",
      ]);

      vi.unstubAllGlobals();
    });

    it("keeps the printed checklist until the page is used again", () => {
      const { fixture, button } = setup();
      const page: HTMLElement = fixture.nativeElement;
      const sheet = () => page.querySelector("glow-routine-sheet");
      vi.stubGlobal("print", vi.fn());

      for (const nextUse of ["pointerdown", "keydown"]) {
        button("Print Evening care").click();
        // Phones can send this while the preview is still open.
        window.dispatchEvent(new Event("afterprint"));
        fixture.detectChanges();
        expect(sheet()).not.toBeNull();

        window.dispatchEvent(new Event(nextUse));
        fixture.detectChanges();
        expect(sheet()).toBeNull();
      }
      vi.unstubAllGlobals();
    });

    it("asks before replacing unsaved changes in the form", () => {
      const { component, button } = setup();
      const ask = vi.spyOn(window, "confirm").mockReturnValue(false);
      component.routineName.set("Half finished");

      button("Edit Evening care").click();
      expect(component.routineName()).toBe("Half finished");

      ask.mockReturnValue(true);
      button("Edit Evening care").click();
      expect(component.routineName()).toBe("Evening care");
      expect(ask).toHaveBeenCalledTimes(2);
    });

    it("deletes only after confirmation and leaves edit mode", async () => {
      const { store, component } = setup();
      const ask = vi.spyOn(window, "confirm").mockReturnValue(false);
      component.editRoutine(saved);

      await component.deleteRoutine(saved);
      expect(store.routines()).toHaveLength(1);

      ask.mockReturnValue(true);
      await component.deleteRoutine(saved);
      expect(store.routines()).toEqual([]);
      expect(component.editingId()).toBeNull();
      expect(component.listMessage()).toBe('Deleted "Evening care".');
    });
  });

  it("warns about an expired product using its opened date on the shelf", async () => {
    const product = { ...makeProduct(), paoMonths: 12 };
    catalog.products.set([product]);
    const shelf = TestBed.inject(ShelfStoreService);
    await shelf.addProduct(product);
    const fixture = TestBed.createComponent(RoutinesComponent);
    const component = fixture.componentInstance;
    component.slots.update((slots) =>
      slots.map((slot) =>
        slot.step === "moisturizer" ? { ...slot, product } : slot,
      ),
    );
    const expired = () => {
      fixture.detectChanges();
      return fixture.debugElement
        .query(By.directive(RoutineDiagnosticsComponent))
        .componentInstance.warnings()
        .some(({ id }: CompatibilityWarning) => id.startsWith("expired-pao-"));
    };
    expect(expired()).toBe(false);

    await shelf.updateItem("shelf-product-1", {
      notes: "",
      openedAt: "2024-01-01",
    });

    expect(expired()).toBe(true);
    expect(
      component.currentRoutine().slots.some(({ product }) => product?.openedAt),
    ).toBe(false);
  });

  it("offers an alternative for a warning and swaps it in", () => {
    const scented: Product = {
      ...makeProduct(),
      id: "scented",
      name: "Scented Cream",
      ingredientsRaw: "Aqua, Glycerin, Parfum",
    };
    const session = TestBed.inject(SessionService);
    session.excludedAllergens.set(["fragrance"]);
    catalog.products.set([scented, makeProduct()]);
    const fixture = TestBed.createComponent(RoutinesComponent);
    const component = fixture.componentInstance;
    const page: HTMLElement = fixture.nativeElement;
    component.slots.update((slots) =>
      slots.map((slot) =>
        slot.step === "moisturizer" ? { ...slot, product: scented } : slot,
      ),
    );
    session.preferencesLoadFailed.set(true);
    fixture.detectChanges();
    expect(page.querySelector("glow-routine-alternatives")).toBeNull();

    session.preferencesLoadFailed.set(false);
    fixture.detectChanges();
    const panel = page.querySelector("glow-routine-alternatives")!;
    expect(panel.textContent).toContain("instead of Scented Cream");
    const use = panel.querySelector("button")!;
    expect(use.getAttribute("aria-label")).toBe(
      "Use this: Daily Moisturizer as Moisturizer",
    );

    use.click();
    fixture.detectChanges();
    expect(component.productFor("moisturizer")?.id).toBe("product-1");
    expect(page.querySelector(".warning-list")).toBeNull();
    expect(page.querySelector("glow-routine-alternatives")).toBeNull();
    expect(page.querySelector(".diagnostics")?.textContent).toContain(
      "Daily Moisturizer is now in this routine",
    );
  });
});
