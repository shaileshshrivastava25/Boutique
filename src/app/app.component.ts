import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

type Category = 'All' | 'Clothing' | 'Accessories';

interface Product {
  id: number;
  name: string;
  category: Exclude<Category, 'All'>;
  color: string;
  price: number;
  tag?: string;
  image: string;
  alternate: string;
}

interface CartItem {
  product: Product;
  quantity: number;
}

interface ProductDraft {
  name: string;
  category: Exclude<Category, 'All'>;
  color: string;
  price: number;
  tag: string;
  image: string;
  alternate: string;
}

const CATALOG_STORAGE_KEY = 'maison-aria-products';

function isProduct(value: unknown): value is Product {
  if (typeof value !== 'object' || value === null) return false;
  const product = value as Record<string, unknown>;

  return Number.isInteger(product['id'])
    && typeof product['name'] === 'string'
    && product['name'].trim().length > 0
    && (product['category'] === 'Clothing' || product['category'] === 'Accessories')
    && typeof product['color'] === 'string'
    && typeof product['price'] === 'number'
    && Number.isFinite(product['price'])
    && product['price'] > 0
    && (product['tag'] === undefined || typeof product['tag'] === 'string')
    && typeof product['image'] === 'string'
    && typeof product['alternate'] === 'string';
}

function isProductList(value: unknown): value is Product[] {
  if (!Array.isArray(value) || !value.every(isProduct)) return false;
  return new Set(value.map(product => product.id)).size === value.length;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent {
  readonly categories: Category[] = ['All', 'Clothing', 'Accessories'];
  private readonly defaultProducts: Product[] = [
    {
      id: 1,
      name: 'Linen Column Dress',
      category: 'Clothing',
      color: 'Natural',
      price: 168,
      tag: 'New',
      image: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=900&q=85',
      alternate: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=85'
    },
    {
      id: 2,
      name: 'Silk Gathered Blouse',
      category: 'Clothing',
      color: 'Ivory',
      price: 142,
      image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=85',
      alternate: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=900&q=85'
    },
    {
      id: 3,
      name: 'The Sculpted Tote',
      category: 'Accessories',
      color: 'Espresso',
      price: 198,
      tag: 'Bestseller',
      image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85',
      alternate: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=85'
    },
    {
      id: 4,
      name: 'Tailored Ease Trouser',
      category: 'Clothing',
      color: 'Sand',
      price: 156,
      image: 'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?auto=format&fit=crop&w=900&q=85',
      alternate: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=900&q=85'
    },
    {
      id: 5,
      name: 'Oval Hoops',
      category: 'Accessories',
      color: 'Gold',
      price: 78,
      image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=900&q=85',
      alternate: 'https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=900&q=85'
    },
    {
      id: 6,
      name: 'Cotton Poplin Shirt',
      category: 'Clothing',
      color: 'Cloud',
      price: 128,
      image: 'https://images.unsplash.com/photo-1605763240000-7e93b172d754?auto=format&fit=crop&w=900&q=85',
      alternate: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=900&q=85'
    },
    {
      id: 7,
      name: 'Handwoven Silk Scarf',
      category: 'Accessories',
      color: 'Terracotta',
      price: 88,
      tag: 'Limited',
      image: 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=900&q=85',
      alternate: 'https://images.unsplash.com/photo-1584030373081-f37b7bb4fa8e?auto=format&fit=crop&w=900&q=85'
    },
    {
      id: 8,
      name: 'Fine Knit Cardigan',
      category: 'Clothing',
      color: 'Oat',
      price: 148,
      image: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=900&q=85',
      alternate: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=900&q=85'
    }
  ];

  readonly adminNotice = signal('');
  readonly products = signal<Product[]>(this.loadProducts());
  readonly selectedCategory = signal<Category>('All');
  readonly searchTerm = signal('');
  readonly isSearchOpen = signal(false);
  readonly isMenuOpen = signal(false);
  readonly isCartOpen = signal(false);
  readonly isAdminOpen = signal(false);
  readonly cart = signal<CartItem[]>([]);
  readonly toastMessage = signal('');
  readonly editingProductId = signal<number | null>(null);
  draft: ProductDraft = this.createDraft();
  readonly visibleProducts = computed(() => {
    const category = this.selectedCategory();
    const searchTerm = this.searchTerm().trim().toLowerCase();

    return this.products().filter(product => {
      const matchesCategory = category === 'All' || product.category === category;
      const matchesSearch = !searchTerm
        || `${product.name} ${product.color} ${product.category}`.toLowerCase().includes(searchTerm);
      return matchesCategory && matchesSearch;
    });
  });
  readonly cartItemCount = computed(() =>
    this.cart().reduce((count, item) => count + item.quantity, 0)
  );
  readonly cartSubtotal = computed(() =>
    this.cart().reduce((total, item) => total + item.product.price * item.quantity, 0)
  );

  private toastTimer?: ReturnType<typeof setTimeout>;

  setSearchTerm(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  selectCategory(category: Category): void {
    this.selectedCategory.set(category);
    this.isMenuOpen.set(false);
  }

  toggleAdmin(): void {
    this.isAdminOpen.update(open => !open);
    this.isMenuOpen.set(false);
    this.isSearchOpen.set(false);
    this.adminNotice.set('');
  }

  beginEdit(product: Product): void {
    this.editingProductId.set(product.id);
    this.draft = {
      name: product.name,
      category: product.category,
      color: product.color,
      price: product.price,
      tag: product.tag ?? '',
      image: product.image,
      alternate: product.alternate
    };
    this.adminNotice.set('');
  }

  cancelEdit(): void {
    this.editingProductId.set(null);
    this.draft = this.createDraft();
    this.adminNotice.set('');
  }

  saveProduct(): void {
    const editingId = this.editingProductId();
    const product: Product = {
      ...this.draft,
      id: editingId ?? this.nextProductId(),
      name: this.draft.name.trim(),
      color: this.draft.color.trim(),
      tag: this.draft.tag.trim() || undefined,
      image: this.draft.image.trim(),
      alternate: this.draft.alternate.trim()
    };

    if (editingId === null) {
      this.products.update(products => [...products, product]);
    } else {
      this.products.update(products => products.map(item => item.id === editingId ? product : item));
      this.cart.update(items => items.map(item =>
        item.product.id === product.id ? { ...item, product } : item
      ));
    }

    if (this.persistProducts()) {
      this.adminNotice.set(editingId === null ? 'Item added and saved on this device.' : 'Item updated and saved on this device.');
      this.showToast(editingId === null ? 'Item added to the collection' : 'Item updated');
    }
    this.editingProductId.set(null);
    this.draft = this.createDraft();
  }

  addToCart(product: Product): void {
    this.cart.update(items => {
      const existing = items.find(item => item.product.id === product.id);
      if (existing) {
        return items.map(item => item.product.id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item);
      }
      return [...items, { product, quantity: 1 }];
    });
    this.showToast(`${product.name} added to bag`);
  }

  changeQuantity(productId: number, change: number): void {
    this.cart.update(items => items
      .map(item => item.product.id === productId
        ? { ...item, quantity: item.quantity + change }
        : item)
      .filter(item => item.quantity > 0));
  }

  removeFromCart(productId: number): void {
    this.cart.update(items => items.filter(item => item.product.id !== productId));
  }

  subscribe(event: SubmitEvent, input: HTMLInputElement): void {
    event.preventDefault();
    this.showToast('Welcome to the Maison Letter');
    input.value = '';
  }

  checkout(): void {
    this.showToast(this.cart().length ? 'Checkout is coming soon' : 'Your bag is empty');
  }

  private createDraft(): ProductDraft {
    return {
      name: '',
      category: 'Clothing',
      color: '',
      price: 1,
      tag: '',
      image: this.defaultProducts[0].image,
      alternate: this.defaultProducts[0].alternate
    };
  }

  private nextProductId(): number {
    return this.products().reduce((highest, product) => Math.max(highest, product.id), 0) + 1;
  }

  private loadProducts(): Product[] {
    try {
      const savedProducts = localStorage.getItem(CATALOG_STORAGE_KEY);
      if (savedProducts === null) return this.defaultProducts.map(product => ({ ...product }));

      const parsedProducts: unknown = JSON.parse(savedProducts);
      if (isProductList(parsedProducts)) return parsedProducts;

      this.adminNotice.set('Saved catalog data is invalid. The starter collection is shown instead.');
      return this.defaultProducts.map(product => ({ ...product }));
    } catch (error) {
      console.error('Unable to load the saved boutique catalog.', error);
      this.adminNotice.set('The saved catalog could not be loaded. Check browser storage permissions.');
      return this.defaultProducts.map(product => ({ ...product }));
    }
  }

  private persistProducts(): boolean {
    try {
      localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(this.products()));
      return true;
    } catch (error) {
      console.error('Unable to save the boutique catalog.', error);
      this.adminNotice.set('Could not save changes to this device. Check browser storage permissions.');
      return false;
    }
  }

  private showToast(message: string): void {
    this.toastMessage.set(message);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastMessage.set(''), 1800);
  }
}
