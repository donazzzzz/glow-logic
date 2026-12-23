import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { ShelfStoreService } from "../../core/services/shelf-store.service";
import { ShelfDetailComponent } from "./shelf-detail/shelf-detail.component";
import { ShelfListComponent } from "./shelf-list/shelf-list.component";

const shelfProduct = {
  id: "skincare-002",
  name: "Madagascar Centella Light Cleansing Oil",
  brand: "SKIN1004",
  category: "skincare",
  baseType: "oil" as const,
  ingredientsRaw: "Simmondsia Chinensis Seed Oil, Helianthus Annuus Seed Oil",
  dataSource: "Open Beauty Facts (ODbL)" as const,
  sourceNotes: "Partial ingredient list; verify against the pack.",
  detectedActives: [],
  detectedAllergens: [],
  needsPackVerification: true,
};

describe("Shelf source notes", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it("shows source notes on the shelf list", () => {
    const store = TestBed.inject(ShelfStoreService);
    store.addProduct(shelfProduct);

    const fixture = TestBed.createComponent(ShelfListComponent);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(".source-data-note")?.textContent,
    ).toContain("Partial ingredient list");
    expect(
      fixture.nativeElement.querySelector(".pack-review-note")?.textContent,
    ).toContain("Pack verification required");
  });

  it("shows source notes on the shelf detail", () => {
    const store = TestBed.inject(ShelfStoreService);
    store.addProduct(shelfProduct);

    const fixture = TestBed.createComponent(ShelfDetailComponent);
    fixture.componentInstance.id = "shelf-skincare-002";
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(".source-data-note")?.textContent,
    ).toContain("verify against the pack");
    expect(
      fixture.nativeElement.querySelector(".pack-review-note")?.textContent,
    ).toContain("Pack verification required");
  });
});
