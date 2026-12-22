import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  notes?: string;
}

interface AppState {
  darkMode: boolean;
  toggleDarkMode: () => void;
  setDarkMode: (val: boolean) => void;

  // Food Cart
  cartMerchantId: string | null;
  cartMerchantName: string | null;
  cartMerchantAddress: string | null;
  cartMerchantLat: number | null;
  cartMerchantLng: number | null;
  cartItems: CartItem[];
  addToCart: (
    merchant: { id: string; name: string; address: string; lat: number; lng: number },
    item: Omit<CartItem, "quantity">
  ) => void;
  updateCartQty: (menuItemId: string, delta: number) => void;
  clearCart: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      darkMode: false,
      toggleDarkMode: () => set((s) => ({ darkMode: !s.darkMode })),
      setDarkMode: (val) => set({ darkMode: val }),

      cartMerchantId: null,
      cartMerchantName: null,
      cartMerchantAddress: null,
      cartMerchantLat: null,
      cartMerchantLng: null,
      cartItems: [],

      addToCart: (merchant, item) => {
        const state = get();
        // Reset cart if switching merchant
        if (state.cartMerchantId && state.cartMerchantId !== merchant.id) {
          set({
            cartMerchantId: merchant.id,
            cartMerchantName: merchant.name,
            cartMerchantAddress: merchant.address,
            cartMerchantLat: merchant.lat,
            cartMerchantLng: merchant.lng,
            cartItems: [{ ...item, quantity: 1 }],
          });
          return;
        }

        const existing = state.cartItems.find((i) => i.menuItemId === item.menuItemId);
        if (existing) {
          set({
            cartMerchantId: merchant.id,
            cartMerchantName: merchant.name,
            cartMerchantAddress: merchant.address,
            cartMerchantLat: merchant.lat,
            cartMerchantLng: merchant.lng,
            cartItems: state.cartItems.map((i) =>
              i.menuItemId === item.menuItemId
                ? { ...i, quantity: i.quantity + 1 }
                : i
            ),
          });
        } else {
          set({
            cartMerchantId: merchant.id,
            cartMerchantName: merchant.name,
            cartMerchantAddress: merchant.address,
            cartMerchantLat: merchant.lat,
            cartMerchantLng: merchant.lng,
            cartItems: [...state.cartItems, { ...item, quantity: 1 }],
          });
        }
      },

      updateCartQty: (menuItemId, delta) => {
        const updated = get()
          .cartItems.map((i) =>
            i.menuItemId === menuItemId ? { ...i, quantity: i.quantity + delta } : i
          )
          .filter((i) => i.quantity > 0);
        set({
          cartItems: updated,
          ...(updated.length === 0
            ? {
                cartMerchantId: null,
                cartMerchantName: null,
                cartMerchantAddress: null,
                cartMerchantLat: null,
                cartMerchantLng: null,
              }
            : {}),
        });
      },

      clearCart: () =>
        set({
          cartMerchantId: null,
          cartMerchantName: null,
          cartMerchantAddress: null,
          cartMerchantLat: null,
          cartMerchantLng: null,
          cartItems: [],
        }),
    }),
    {
      name: "ngojekyuk-store",
      partialize: (state) => ({
        darkMode: state.darkMode,
        cartMerchantId: state.cartMerchantId,
        cartMerchantName: state.cartMerchantName,
        cartMerchantAddress: state.cartMerchantAddress,
        cartMerchantLat: state.cartMerchantLat,
        cartMerchantLng: state.cartMerchantLng,
        cartItems: state.cartItems,
      }),
    }
  )
);
