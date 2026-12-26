import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { CatalogStoreService } from "../../core/services/catalog-store.service";
import { SessionService } from "../../core/services/session.service";
import { CatalogComponent } from "./catalog.component";

describe("CatalogComponent URL filters", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CatalogComponent],
      providers: [
        provideRouter([{ path: "catalog", component: CatalogComponent }]),
      ],
    }).compileComponents();
  });

  it("restores search and filters from the URL and updates the URL on change", async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl(
      "/catalog?q=glow&category=skincare&tier=drugstore",
    );

    const fixture = TestBed.createComponent(CatalogComponent);
    const store = TestBed.inject(CatalogStoreService);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(store.query()).toBe("glow");
    expect(store.category()).toBe("skincare");
    expect(store.tier()).toBe("drugstore");
    expect(
      (
        fixture.nativeElement.querySelector(
          "#catalog-category",
        ) as HTMLSelectElement
      ).value,
    ).toBe("skincare");

    const search = fixture.nativeElement.querySelector(
      "#catalog-search",
    ) as HTMLInputElement;
    search.value = "new term";
    search.dispatchEvent(new Event("input"));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(router.url).toContain("q=new%20term");
    expect(router.url).toContain("category=skincare");
    expect(router.url).toContain("tier=drugstore");
  });

  it("restores and updates the skincare step filter", async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl(
      "/catalog?category=skincare&skincareStep=cleanser",
    );

    const fixture = TestBed.createComponent(CatalogComponent);
    const store = TestBed.inject(CatalogStoreService);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(store.category()).toBe("skincare");
    expect(store.skincareStep()).toBe("cleanser");

    fixture.componentInstance.updateSkincareStep("serum");
    await fixture.whenStable();

    expect(store.skincareStep()).toBe("serum");
    expect(router.url).toContain("skincareStep=serum");
  });

  it("restores and updates the makeup step filter", async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl("/catalog?category=makeup&makeupStep=lips");

    const fixture = TestBed.createComponent(CatalogComponent);
    const store = TestBed.inject(CatalogStoreService);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(store.category()).toBe("makeup");
    expect(store.makeupStep()).toBe("lips");

    fixture.componentInstance.updateMakeupStep("blush");
    await fixture.whenStable();

    expect(store.makeupStep()).toBe("blush");
    expect(router.url).toContain("makeupStep=blush");
  });

  it("omits default filters and ignores invalid query parameter values", async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl("/catalog?category=bad&tier=bad");

    const fixture = TestBed.createComponent(CatalogComponent);
    const store = TestBed.inject(CatalogStoreService);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(store.category()).toBe("all");
    expect(store.tier()).toBe("all");

    fixture.componentInstance.updateCategory("makeup");
    await fixture.whenStable();
    expect(router.url).toContain("category=makeup");
    expect(router.url).not.toContain("tier=");
  });

  it("restores the base and allergy filters and marks avoided ingredients", async () => {
    const seed = [
      {
        id: "scented",
        name: "Scented",
        ingredientsRaw: "Aqua, Glycerin, Parfum",
      },
      {
        id: "plain",
        name: "Plain",
        ingredientsRaw: "Aqua, Glycerin, Panthenol",
      },
      {
        id: "oil",
        name: "Oil",
        ingredientsRaw: "Squalane, Caprylic/Capric Triglyceride, Tocopherol",
      },
    ].map((item) => ({ ...item, brand: "Test Brand", category: "skincare" }));
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue({ ok: true, json: async () => seed } as Response);
    const router = TestBed.inject(Router);
    await router.navigateByUrl("/catalog?base=water&allergySafe=true");
    const fixture = TestBed.createComponent(CatalogComponent);
    const page: HTMLElement = fixture.nativeElement;
    const update = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    const names = () =>
      [...page.querySelectorAll("h2")].map(({ textContent }) => textContent);
    await update();
    const store = TestBed.inject(CatalogStoreService);
    await vi.waitFor(() => expect(store.loading()).toBe(false));
    await update();

    expect(names()).toEqual(["Scented", "Plain"]);
    expect(page.querySelector(".allergy-note")?.textContent).toContain(
      "Nothing is hidden yet",
    );

    TestBed.inject(SessionService).excludedAllergens.set(["fragrance"]);
    await update();
    expect(names()).toEqual(["Plain"]);

    page.querySelector<HTMLInputElement>("#catalog-allergy-safe")!.click();
    fixture.componentInstance.updateBase("all");
    await update();
    expect(router.url).toBe("/catalog");
    expect(names()).toEqual(["Scented", "Plain", "Oil"]);
    const marks = page.querySelectorAll(".avoided");
    expect(marks).toHaveLength(1);
    expect(marks[0].closest("article")?.textContent).toContain("Scented");
    expect(marks[0].textContent).toContain("High Risk");
    expect(marks[0].textContent).toContain("parfum");
    expect(marks[0].querySelector("svg")?.getAttribute("aria-hidden")).toBe(
      "true",
    );
    expect(marks[0].querySelector("a")?.href).toContain("https://");
    fetchSpy.mockRestore();
  });

  it("offers to try again when the products cannot be loaded", async () => {
    const seed = [
      { id: "a", name: "Loaded", brand: "Test Brand", category: "makeup" },
    ];
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue({ ok: true, json: async () => seed } as Response);
    const fixture = TestBed.createComponent(CatalogComponent);
    const page: HTMLElement = fixture.nativeElement;
    const store = TestBed.inject(CatalogStoreService);
    await vi.waitFor(() => expect(store.loading()).toBe(false));
    fixture.detectChanges();
    expect(page.textContent).toContain("could not be loaded");

    page.querySelector<HTMLButtonElement>("glow-async-state button")!.click();
    await vi.waitFor(() => expect(store.loading()).toBe(false));
    fixture.detectChanges();

    expect(page.querySelector("h2")?.textContent).toBe("Loaded");
    expect(page.textContent).not.toContain("could not be loaded");
    fetchSpy.mockRestore();
  });

  it("shows 24 products at a time and starts over when a filter changes", async () => {
    const seed = Array.from({ length: 30 }, (_, index) => ({
      id: `product-${index}`,
      name: `Product ${index}`,
      brand: "Test Brand",
      category: "makeup",
    }));
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue({ ok: true, json: async () => seed } as Response);
    await TestBed.inject(Router).navigateByUrl("/catalog");
    const fixture = TestBed.createComponent(CatalogComponent);
    fixture.detectChanges();
    const store = TestBed.inject(CatalogStoreService);
    await vi.waitFor(() => expect(store.loading()).toBe(false));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(store.loadError()).toBe("");
    const cards = () =>
      fixture.nativeElement.querySelectorAll(".product-card").length;
    const showMore = () =>
      fixture.nativeElement.querySelector(".show-more button");

    expect(cards()).toBe(24);
    showMore().click();
    fixture.detectChanges();
    expect(cards()).toBe(30);
    expect(showMore()).toBeNull();

    fixture.componentInstance.updateCategory("makeup");
    await fixture.whenStable();
    fixture.detectChanges();
    expect(cards()).toBe(24);
    fetchSpy.mockRestore();
  });
});
