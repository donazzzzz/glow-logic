import { Product } from '../models/product.model';
import { ShelfStoreService } from './shelf-store.service';

const product: Product = {
  id: 'cream-a',
  name: 'Daily Moisturizer',
  brand: 'Glow Lab',
  category: 'skincare',
  baseType: 'water',
  ingredientsRaw: null,
  dataSource: 'Manually added',
  detectedActives: [],
  detectedAllergens: [],
};

describe('ShelfStoreService', () => {
  it('adds a product once and prevents duplicates', () => {
    const store = new ShelfStoreService();

    store.addProduct(product);
    store.addProduct(product);

    expect(store.items()).toHaveLength(1);
    expect(store.hasProduct(product.id)).toBe(true);
  });

  it('removes products and updates shelf item notes', () => {
    const store = new ShelfStoreService();
    store.addProduct(product);

    store.updateNotes(`shelf-${product.id}`, '  Use in the morning  ');
    expect(store.findItem(`shelf-${product.id}`)?.notes).toBe('Use in the morning');

    store.removeProduct(product.id);
    expect(store.items()).toHaveLength(0);
  });
});
