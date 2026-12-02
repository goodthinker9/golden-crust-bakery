import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Product } from '@/types/api';

export interface CartItem {
  product: Pick<Product, 'id' | 'name' | 'slug' | 'price' | 'image_url'>;
  quantity: number;
  branchId: string;
  branchName: string;
}

/** Returned by addItem when a branch conflict is detected. */
export type AddItemResult =
  | { ok: true }
  | { ok: false; conflict: 'branch_mismatch'; existingBranch: string };

interface CartState {
  items: CartItem[];
  /** The branch all items belong to. Set on first add; changing it requires clearCart first. */
  branchId: string;
  branchName: string;
  pickupDate: string;   // ISO date "YYYY-MM-DD"
  pickupTime: string;   // "HH:MM"
  isOpen: boolean;

  setBranch: (id: string, name: string) => void;
  setPickupDate: (date: string) => void;
  setPickupTime: (time: string) => void;
  /**
   * Add a product to the cart.
   * Returns { ok: false, conflict: 'branch_mismatch' } if the cart already
   * contains items from a different branch — the caller should ask the user
   * to clear the cart or confirm branch switch before proceeding.
   */
  addItem: (
    product: CartItem['product'],
    branchId: string,
    branchName: string
  ) => AddItemResult;
  removeItem: (productId: string) => void;
  updateQty: (productId: string, qty: number) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;

  total: () => number;
  itemCount: () => number;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      branchId: '',
      branchName: '',
      pickupDate: '',
      pickupTime: '',
      isOpen: false,

      setBranch: (id, name) => set({ branchId: id, branchName: name }),
      setPickupDate: (date) => set({ pickupDate: date }),
      setPickupTime: (time) => set({ pickupTime: time }),

      addItem: (product, branchId, branchName) => {
        const state = get();

        // Block mixing branches
        if (state.branchId && state.branchId !== branchId && state.items.length > 0) {
          return { ok: false, conflict: 'branch_mismatch', existingBranch: state.branchName };
        }

        const existing = state.items.find((i) => i.product.id === product.id);
        if (existing) {
          set({
            items: state.items.map((i) =>
              i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
            ),
          });
        } else {
          set({
            items: [...state.items, { product, quantity: 1, branchId, branchName }],
            branchId,
            branchName,
          });
        }
        set({ isOpen: true });
        return { ok: true };
      },

      removeItem: (productId) =>
        set((s) => {
          const next = s.items.filter((i) => i.product.id !== productId);
          return { items: next, ...(next.length === 0 ? { branchId: '', branchName: '' } : {}) };
        }),

      updateQty: (productId, qty) => {
        if (qty <= 0) {
          get().removeItem(productId);
        } else {
          set({
            items: get().items.map((i) =>
              i.product.id === productId ? { ...i, quantity: qty } : i
            ),
          });
        }
      },

      clearCart: () => set({ items: [], branchId: '', branchName: '', pickupDate: '', pickupTime: '' }),
      openCart:  () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart:() => set((s) => ({ isOpen: !s.isOpen })),

      total:     () => get().items.reduce((s, i) => s + i.product.price * i.quantity, 0),
      itemCount: () => get().items.reduce((s, i) => s + i.quantity, 0),
    }),
    {
      name: 'golden-crust-cart',
      partialize: (s) => ({
        items: s.items,
        branchId: s.branchId,
        branchName: s.branchName,
        pickupDate: s.pickupDate,
        pickupTime: s.pickupTime,
      }),
    }
  )
);
