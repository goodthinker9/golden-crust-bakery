import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Product } from '@/types/api';

export interface CartItem {
  product: Pick<Product, 'id' | 'name' | 'slug' | 'price' | 'image_url'>;
  quantity: number;
  branchId: string;
  branchName: string;
  pickupTime?: string;
}

interface CartState {
  items: CartItem[];
  branchId: string;
  branchName: string;
  pickupTime: string;
  isOpen: boolean;

  setBranch: (id: string, name: string) => void;
  setPickupTime: (time: string) => void;
  addItem: (product: CartItem['product'], branchId: string, branchName: string) => void;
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
      pickupTime: '',
      isOpen: false,

      setBranch: (id, name) => set({ branchId: id, branchName: name }),
      setPickupTime: (time) => set({ pickupTime: time }),

      addItem: (product, branchId, branchName) => {
        const existing = get().items.find((i) => i.product.id === product.id);
        if (existing) {
          set({
            items: get().items.map((i) =>
              i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
            ),
          });
        } else {
          set({ items: [...get().items, { product, quantity: 1, branchId, branchName }] });
        }
        set({ isOpen: true });
      },

      removeItem: (productId) =>
        set({ items: get().items.filter((i) => i.product.id !== productId) }),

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

      clearCart: () => set({ items: [], pickupTime: '' }),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set({ isOpen: !get().isOpen }),

      total: () => get().items.reduce((s, i) => s + i.product.price * i.quantity, 0),
      itemCount: () => get().items.reduce((s, i) => s + i.quantity, 0),
    }),
    {
      name: 'golden-crust-cart',
      partialize: (s) => ({ items: s.items, branchId: s.branchId, branchName: s.branchName, pickupTime: s.pickupTime }),
    }
  )
);
