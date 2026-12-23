import { TestBed } from '@angular/core/testing';
import { CatalogStoreService } from '../../core/services/catalog-store.service';
import { Product } from '../../core/models/product.model';
import { TrendingComponent } from './trending.component';

const skincare: Product = {
  id: 'spotlight-1',
  name: 'Catalog Spotlight',
  brand: 'Test Brand',
  category: 'skincare',
  baseType: 'unknown',
  ingredientsRaw: null,
  dataSource: 'Manually added',
  detectedActives: [],
  detectedAllergens: [],
};

describe('TrendingComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TrendingComponent],
    }).compileComponents();
  });

  it('renders a catalog spotlight without inventing popularity metrics', () => {
    const catalog = TestBed.inject(CatalogStoreService);
    catalog.products.set([skincare]);

    const fixture = TestBed.createComponent(TrendingComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.spotlight).toEqual([skincare]);
    expect(fixture.nativeElement.textContent).toContain('Catalog spotlight');
  });
});
