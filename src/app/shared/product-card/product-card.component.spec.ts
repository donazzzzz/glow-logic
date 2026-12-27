import { TestBed } from "@angular/core/testing";
import { CompatibilityWarning } from "../../core/models/compatibility.model";
import { Product } from "../../core/models/product.model";
import { ProductCardComponent } from "./product-card.component";

const product: Product = {
  id: "product-1",
  name: "Test Product",
  brand: "Test Brand",
  category: "skincare",
  baseType: "unknown",
  ingredientsRaw: null,
  dataSource: "Manually added",
  detectedActives: [],
  detectedAllergens: [],
};

const warning: CompatibilityWarning = {
  id: "avoided-fragrance",
  severity: "high",
  severityLabel: "High Risk",
  title: "Avoided ingredient",
  explanation: "Test Product contains parfum.",
  affectedProductIds: ["product-1"],
  sourceLabel: "Test source",
  sourceUrl: "https://example.com/source",
};

describe("ProductCardComponent", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductCardComponent],
    }).compileComponents();
  });

  it("shows a status when ingredient data is missing or blank", () => {
    const fixture = TestBed.createComponent(ProductCardComponent);
    fixture.componentInstance.product = product;
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[role="status"]')?.textContent,
    ).toContain("INCI data unavailable");

    fixture.componentInstance.product = { ...product, ingredientsRaw: "   " };
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[role="status"]')?.textContent,
    ).toContain("ingredient checks limited");
  });

  it("does not render source caveats on listing cards", () => {
    const fixture = TestBed.createComponent(ProductCardComponent);
    fixture.componentInstance.product = {
      ...product,
      ingredientsRaw: "Aqua, Glycerin, Propanediol",
      sourceNotes: "Ingredient list manually reviewed against INKEEDecoder.",
    };
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector(".source-data-note")).toBeNull();
  });

  it("omits the status when ingredient data is present", () => {
    const fixture = TestBed.createComponent(ProductCardComponent);
    fixture.componentInstance.product = {
      ...product,
      ingredientsRaw: "Aqua, Glycerin, Propanediol",
    };
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="status"]')).toBeNull();
  });

  it("shows which avoided ingredients were found, with the source", () => {
    const fixture = TestBed.createComponent(ProductCardComponent);
    fixture.componentInstance.product = product;
    fixture.componentInstance.warnings = [warning];
    fixture.detectChanges();
    const details: HTMLElement = fixture.nativeElement.querySelector("details");

    expect(details.querySelector("summary")?.textContent).toContain(
      "High Risk",
    );
    const panel = details.querySelector(".avoided-panel")!;
    expect(panel.textContent).toContain("Test Product contains parfum.");
    expect(panel.querySelector("a")?.href).toBe("https://example.com/source");
  });

  it("closes the avoided ingredients when the user leaves them", () => {
    const fixture = TestBed.createComponent(ProductCardComponent);
    fixture.componentInstance.product = product;
    fixture.componentInstance.warnings = [warning];
    fixture.detectChanges();
    const outside = document.createElement("button");
    document.body.append(fixture.nativeElement, outside);
    const details: HTMLDetailsElement =
      fixture.nativeElement.querySelector("details");
    const link = details.querySelector("a")!;
    const press = (target: Element) =>
      target.dispatchEvent(new Event("pointerup", { bubbles: true }));

    details.open = true;
    press(link);
    link.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    expect(details.open).toBe(true);

    press(outside);
    expect(details.open).toBe(false);

    details.open = true;
    link.dispatchEvent(
      new FocusEvent("focusout", { bubbles: true, relatedTarget: outside }),
    );
    expect(details.open).toBe(false);

    details.open = true;
    link.focus();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(details.open).toBe(false);
    expect(document.activeElement).toBe(details.querySelector("summary"));
    outside.remove();
  });

  it("names the formula and its base next to the swatch", () => {
    const fixture = TestBed.createComponent(ProductCardComponent);
    fixture.componentInstance.product = { ...product, baseType: "silicone" };
    fixture.detectChanges();
    const card: HTMLElement = fixture.nativeElement;

    expect(card.querySelector("h2")?.textContent).toBe("Test Product");
    expect(card.querySelector(".base")?.textContent).toContain(
      "Silicone-Based",
    );
    expect(card.querySelector(".swatch")?.getAttribute("aria-label")).toBe(
      "Test Product formula swatch, Silicone-Based",
    );
  });
});
