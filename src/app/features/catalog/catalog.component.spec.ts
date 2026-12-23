import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { CatalogStoreService } from "../../core/services/catalog-store.service";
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
});
