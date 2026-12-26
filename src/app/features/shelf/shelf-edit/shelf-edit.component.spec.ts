import { signal } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { ShelfItem } from "../../../core/models/product.model";
import { ShelfStoreService } from "../../../core/services/shelf-store.service";
import { ShelfEditComponent } from "./shelf-edit.component";

const item: ShelfItem = {
  id: "shelf-cream-a",
  addedAt: "2026-12-01T00:00:00Z",
  notes: "Use in the morning",
  product: {
    id: "cream-a",
    name: "Daily Moisturizer",
    brand: "Glow Lab",
    category: "skincare",
    baseType: "water",
    ingredientsRaw: null,
    dataSource: "Manually added",
    detectedActives: [],
    detectedAllergens: [],
  },
};

describe("ShelfEditComponent", () => {
  const items = signal<ShelfItem[]>([]);
  let updateNotes: ReturnType<typeof vi.fn>;
  let fixture: ComponentFixture<ShelfEditComponent>;

  beforeEach(() => {
    items.set([]);
    updateNotes = vi.fn().mockResolvedValue(true);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: ShelfStoreService,
          useValue: {
            findItem: (id: string) => items().find((entry) => entry.id === id),
            updateNotes,
          },
        },
      ],
    });
    fixture = TestBed.createComponent(ShelfEditComponent);
    fixture.componentRef.setInput("id", item.id);
  });

  async function textarea(): Promise<HTMLTextAreaElement> {
    await fixture.whenStable();
    return fixture.nativeElement.querySelector("textarea");
  }

  it("shows the stored notes when the shelf loads after the page opens", async () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain("not found");

    items.set([item]);
    fixture.detectChanges();

    expect((await textarea()).value).toBe("Use in the morning");
    expect(fixture.componentInstance.hasUnsavedChanges()).toBe(false);
  });

  it("does not replace typed notes when the shelf item changes", async () => {
    items.set([item]);
    fixture.detectChanges();
    fixture.componentInstance.notes.set("Use at night");

    items.set([{ ...item }]);
    fixture.detectChanges();

    expect((await textarea()).value).toBe("Use at night");
  });

  it("keeps the typed notes marked as unsaved when saving fails", async () => {
    updateNotes.mockResolvedValue(false);
    items.set([item]);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.notes.set("Use at night");

    await component.save();

    expect(updateNotes).toHaveBeenCalledWith(item.id, "Use at night");
    expect(component.notes()).toBe("Use at night");
    expect(component.hasUnsavedChanges()).toBe(true);
    expect(component.saving()).toBe(false);
  });

  it("marks the notes as saved when saving succeeds", async () => {
    items.set([item]);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.notes.set("Use at night");

    await component.save();

    expect(component.hasUnsavedChanges()).toBe(false);
  });
});
