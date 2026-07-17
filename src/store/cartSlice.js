import { createSlice } from "@reduxjs/toolkit";

const loadCartState = () => {
  try {
    const serialized = localStorage.getItem("fz_cart");
    if (serialized) {
      const parsed = JSON.parse(serialized);
      return {
        items: parsed.items || [],
        coupon: parsed.coupon || null,
        couponDiscount: parsed.couponDiscount || 0,
      };
    }
  } catch (e) {
    console.error("Failed to load cart state:", e);
  }
  return { items: [], coupon: null, couponDiscount: 0 };
};

const saveCartState = (state) => {
  try {
    localStorage.setItem(
      "fz_cart",
      JSON.stringify({
        items: state.items,
        coupon: state.coupon,
        couponDiscount: state.couponDiscount,
      })
    );
  } catch (e) {
    console.error("Failed to save cart state:", e);
  }
};

const initialState = loadCartState();

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    addToCart: (state, action) => {
      const newItem = action.payload;
      // Generate a unique ID based on item selection: item_id + variant + add_ons + spice_level
      const addOnsKey = [...(newItem.addOns || [])].sort().join(",");
      const uniqueId = `${newItem.menuItemId}-${newItem.variant || "none"}-${addOnsKey}-${newItem.spiceLevel || "none"}-${newItem.specialInstructions || ""}`;
      
      const existingItemIndex = state.items.findIndex(
        (item) => item.uniqueId === uniqueId
      );

      if (existingItemIndex > -1) {
        state.items[existingItemIndex].quantity += newItem.quantity || 1;
        state.items[existingItemIndex].totalPrice =
          state.items[existingItemIndex].quantity * state.items[existingItemIndex].unitPrice;
      } else {
        state.items.push({
          ...newItem,
          uniqueId,
          quantity: newItem.quantity || 1,
          totalPrice: (newItem.quantity || 1) * newItem.unitPrice,
        });
      }
      saveCartState(state);
    },
    removeFromCart: (state, action) => {
      const uniqueId = action.payload;
      state.items = state.items.filter((item) => item.uniqueId !== uniqueId);
      saveCartState(state);
    },
    updateQuantity: (state, action) => {
      const { uniqueId, quantity } = action.payload;
      const item = state.items.find((item) => item.uniqueId === uniqueId);
      if (item) {
        item.quantity = Math.max(1, quantity);
        item.totalPrice = item.quantity * item.unitPrice;
      }
      saveCartState(state);
    },
    updateSpecialInstructions: (state, action) => {
      const { uniqueId, specialInstructions } = action.payload;
      const item = state.items.find((item) => item.uniqueId === uniqueId);
      if (item) {
        item.specialInstructions = specialInstructions;
      }
      saveCartState(state);
    },
    applyCoupon: (state, action) => {
      state.coupon = action.payload; // coupon document data
      saveCartState(state);
    },
    removeCoupon: (state) => {
      state.coupon = null;
      state.couponDiscount = 0;
      saveCartState(state);
    },
    setCouponDiscount: (state, action) => {
      state.couponDiscount = action.payload;
      saveCartState(state);
    },
    clearCart: (state) => {
      state.items = [];
      state.coupon = null;
      state.couponDiscount = 0;
      saveCartState(state);
    },
  },
});

export const {
  addToCart,
  removeFromCart,
  updateQuantity,
  updateSpecialInstructions,
  applyCoupon,
  removeCoupon,
  setCouponDiscount,
  clearCart,
} = cartSlice.actions;

export default cartSlice.reducer;
