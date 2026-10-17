import type { PayloadAction } from "@reduxjs/toolkit";
import { createSlice } from "@reduxjs/toolkit";

/**
 * Cart quantities are ALWAYS stored in base units (pcs/tablets) — that is what
 * the API bills and what stock is decremented in. `packSize` (pcs per strip)
 * and `unitMode` only decide how the counter *enters* that quantity, so a
 * shopkeeper can tap "1 strip" instead of typing 10.
 */
export type CartItem = {
  id: string;
  name: string;
  /** Selling price of ONE base unit (pc/tablet). Strip price = price * packSize. */
  price: number;
  img?: string;
  qty: number;
  packSize?: number;
  unitMode?: "strip" | "pc";
  requiresPrescription?: boolean;
};

type CartState = {
  items: CartItem[];
};

const initialState: CartState = {
  items: [],
};

/** Pcs added/removed per tap, based on the unit the counter is working in. */
const step = (item: CartItem) =>
  item.unitMode === "strip" && item.packSize && item.packSize > 1
    ? item.packSize
    : 1;

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    addItem: (
      state,
      action: PayloadAction<Omit<CartItem, "qty"> & { addQty?: number }>,
    ) => {
      const { addQty, ...payload } = action.payload;
      const existing = state.items.find((i) => i.id === payload.id);

      if (existing) {
        existing.qty += addQty ?? 1;
      } else {
        state.items.push({ ...payload, qty: addQty ?? 1 });
      }
    },

    /** Clicking a product on the grid sells one whole strip where sensible. */
    addStrip: (
      state,
      action: PayloadAction<Omit<CartItem, "qty">>,
    ) => {
      const payload = action.payload;
      const size = payload.packSize && payload.packSize > 1 ? payload.packSize : 1;
      const existing = state.items.find((i) => i.id === payload.id);

      if (existing) {
        existing.qty += size;
      } else {
        state.items.push({ ...payload, qty: size, unitMode: "strip" });
      }
    },

    increaseQty: (state, action: PayloadAction<string>) => {
      const item = state.items.find((i) => i.id === action.payload);
      if (item) item.qty += step(item);
    },

    decreaseQty: (state, action: PayloadAction<string>) => {
      const item = state.items.find((i) => i.id === action.payload);
      if (!item) return;

      item.qty -= step(item);
      if (item.qty <= 0) {
        state.items = state.items.filter((i) => i.id !== action.payload);
      }
    },

    /** Switch the cart line between selling by strip and selling by pc. */
    setUnitMode: (
      state,
      action: PayloadAction<{ id: string; unitMode: "strip" | "pc" }>,
    ) => {
      const item = state.items.find((i) => i.id === action.payload.id);
      if (item) item.unitMode = action.payload.unitMode;
    },

    removeItem: (state, action: PayloadAction<string>) => {
      state.items = state.items.filter((i) => i.id !== action.payload);
    },

    clearCart: (state) => {
      state.items = [];
    },
  },
});

export const {
  addItem,
  addStrip,
  increaseQty,
  decreaseQty,
  setUnitMode,
  removeItem,
  clearCart,
} = cartSlice.actions;

export default cartSlice.reducer;