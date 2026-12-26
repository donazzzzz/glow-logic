import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Product } from '../models/product.model';
import { AccountSaveService } from './account-save.service';
import { toDay } from './shelf-life';
import { SessionService } from './session.service';
import { ShelfStoreService } from './shelf-store.service';
import { SupabaseService } from './supabase.service';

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

  it('counts a new product as opened today', () => {
    const store = new ShelfStoreService();
    store.addProduct(product);

    expect(store.items()[0].product.openedAt).toBe(toDay());
    expect(product.openedAt).toBeUndefined();
  });

  it('removes products and updates shelf item notes', () => {
    const store = new ShelfStoreService();
    store.addProduct(product);

    store.updateItem(`shelf-${product.id}`, {
      notes: '  Use in the morning  ',
      openedAt: '2026-06-01',
    });
    expect(store.findItem(`shelf-${product.id}`)?.notes).toBe('Use in the morning');
    expect(store.items()[0].product.openedAt).toBe('2026-06-01');

    store.removeProduct(product.id);
    expect(store.items()).toHaveLength(0);
  });
});

describe('ShelfStoreService account saves', () => {
  const itemId = `shelf-${product.id}`;
  let store: ShelfStoreService;
  let accountSave: AccountSaveService;
  let userId: ReturnType<typeof signal<string | null>>;
  let saveShelfItem: ReturnType<typeof vi.fn>;
  let removeShelfItem: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    userId = signal<string | null>('user-123');
    saveShelfItem = vi.fn().mockResolvedValue({ error: null });
    removeShelfItem = vi.fn().mockResolvedValue({ error: null });
    TestBed.configureTestingModule({
      providers: [
        { provide: SupabaseService, useValue: { client: null, saveShelfItem, removeShelfItem } },
        { provide: SessionService, useValue: { userId } },
      ],
    });
    store = TestBed.inject(ShelfStoreService);
    accountSave = TestBed.inject(AccountSaveService);
    TestBed.tick();
  });

  it('keeps the product and shows no error when the save succeeds', async () => {
    expect(await store.addProduct(product)).toBe(true);

    expect(saveShelfItem).toHaveBeenCalledWith('user-123', store.findItem(itemId));
    expect(store.hasProduct(product.id)).toBe(true);
    expect(accountSave.error()).toBe('');
  });

  it('takes the product back off the shelf and reports a failed add', async () => {
    saveShelfItem.mockResolvedValue({ error: 'permission denied' });

    expect(await store.addProduct(product)).toBe(false);

    expect(store.items()).toEqual([]);
    expect(accountSave.error()).toContain('Could not add Daily Moisturizer');
  });

  it('puts the product back in its place and reports a failed removal', async () => {
    const early = { id: itemId, product, addedAt: '2026-12-01T00:00:00Z' };
    const late = {
      id: 'shelf-serum-b',
      product: { ...product, id: 'serum-b' },
      addedAt: '2026-12-02T00:00:00Z',
    };
    store.items.set([early, late]);
    removeShelfItem.mockResolvedValue({ error: 'offline' });

    expect(await store.removeProduct(product.id)).toBe(false);

    expect(store.items()).toEqual([early, late]);
    expect(accountSave.error()).toContain('Could not remove Daily Moisturizer');
  });

  it('restores the stored notes and reports when a notes request rejects', async () => {
    await store.addProduct(product);
    await store.updateItem(itemId, { notes: 'Original', openedAt: '2026-06-01' });
    saveShelfItem.mockRejectedValue(new Error('network down'));

    expect(
      await store.updateItem(itemId, { notes: 'Changed', openedAt: '2026-07-01' }),
    ).toBe(false);

    expect(store.findItem(itemId)?.notes).toBe('Original');
    expect(store.findItem(itemId)?.product.openedAt).toBe('2026-06-01');
    expect(accountSave.error()).toContain('Could not save your changes');
  });

  it('clears an earlier error when a retry succeeds', async () => {
    saveShelfItem.mockResolvedValueOnce({ error: 'offline' });
    await store.addProduct(product);
    expect(accountSave.error()).not.toBe('');

    await store.addProduct(product);

    expect(accountSave.error()).toBe('');
    expect(store.hasProduct(product.id)).toBe(true);
  });

  it('does not report a failed save after the user has signed out', async () => {
    let finishSave!: (result: { error: string }) => void;
    saveShelfItem.mockReturnValue(new Promise((resolve) => (finishSave = resolve)));
    const pending = store.addProduct(product);

    userId.set(null);
    TestBed.tick();
    finishSave({ error: 'offline' });
    await pending;

    expect(store.items()).toEqual([]);
    expect(accountSave.error()).toBe('');
  });
});

describe('ShelfStoreService account loading', () => {
  const stored = { id: `shelf-${product.id}`, product, addedAt: '2026-03-10T12:00:00Z', notes: 'Keep' };
  let loadShelf: ReturnType<typeof vi.fn>;
  let saveShelfItem: ReturnType<typeof vi.fn>;

  function createStore(): ShelfStoreService {
    saveShelfItem = vi.fn().mockResolvedValue({ error: null });
    TestBed.configureTestingModule({
      providers: [
        { provide: SupabaseService, useValue: { client: {}, loadShelf, saveShelfItem } },
        { provide: SessionService, useValue: { userId: signal('user-123') } },
      ],
    });
    const store = TestBed.inject(ShelfStoreService);
    TestBed.tick();
    return store;
  }

  it('reports a failed load and recovers when it is tried again', async () => {
    loadShelf = vi
      .fn()
      .mockResolvedValueOnce({ items: [], error: 'offline' })
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValue({ items: [stored], error: null });
    const store = createStore();
    expect(store.loadStatus()).toBe('loading');
    await vi.waitFor(() => expect(store.loadStatus()).toBe('error'));

    store.reload();
    expect(store.loadStatus()).toBe('loading');
    await vi.waitFor(() => expect(store.loadStatus()).toBe('error'));

    store.reload();
    await vi.waitFor(() => expect(store.loadStatus()).toBe('ready'));
    expect(store.items()[0].notes).toBe('Keep');
  });

  it('counts older items without an opened date from the day they were added', async () => {
    loadShelf = vi.fn().mockResolvedValue({
      items: [stored, { ...stored, id: 'b', product: { ...product, id: 'b', openedAt: '2025-01-02' } }],
      error: null,
    });
    const store = createStore();
    await vi.waitFor(() => expect(store.items()).toHaveLength(2));

    expect(store.items().map((item) => item.product.openedAt)).toEqual(['2026-03-10', '2025-01-02']);
  });

  it('never overwrites a stored item while the shelf is unknown', async () => {
    loadShelf = vi.fn().mockResolvedValueOnce({ items: [stored], error: null });
    const store = createStore();
    expect(await store.addProduct(product)).toBe(true);
    expect(store.items()).toHaveLength(1);
    expect(store.items()[0].notes).toBe('Keep');

    loadShelf.mockResolvedValue({ items: [], error: 'offline' });
    store.reload();
    expect(await store.addProduct(product)).toBe(false);

    expect(saveShelfItem).not.toHaveBeenCalled();
    expect(TestBed.inject(AccountSaveService).error()).toContain('your shelf has not loaded');
  });
});
