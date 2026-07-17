import { createSlice } from "@reduxjs/toolkit";

const loadOrderModeState = () => {
  try {
    const serialized = localStorage.getItem("fz_order_mode");
    if (serialized) {
      return JSON.parse(serialized);
    }
  } catch (e) {
    console.error("Failed to load order mode state:", e);
  }
  return {
    mode: "delivery", // 'delivery' | 'takeaway' | 'dineIn'
    deliveryAddress: "",
    pickupTime: "",
    dineInGuests: 2,
    specialDineInRequest: "",
  };
};

const saveOrderModeState = (state) => {
  try {
    localStorage.setItem("fz_order_mode", JSON.stringify(state));
  } catch (e) {
    console.error("Failed to save order mode state:", e);
  }
};

const initialState = loadOrderModeState();

const orderModeSlice = createSlice({
  name: "orderMode",
  initialState,
  reducers: {
    setOrderMode: (state, action) => {
      state.mode = action.payload;
      saveOrderModeState(state);
    },
    setDeliveryAddress: (state, action) => {
      state.deliveryAddress = action.payload;
      saveOrderModeState(state);
    },
    setPickupTime: (state, action) => {
      state.pickupTime = action.payload;
      saveOrderModeState(state);
    },
    setDineInGuests: (state, action) => {
      state.dineInGuests = Math.max(1, action.payload);
      saveOrderModeState(state);
    },
    setSpecialDineInRequest: (state, action) => {
      state.specialDineInRequest = action.payload;
      saveOrderModeState(state);
    },
    clearOrderModeContext: (state) => {
      state.deliveryAddress = "";
      state.pickupTime = "";
      state.dineInGuests = 2;
      state.specialDineInRequest = "";
      saveOrderModeState(state);
    },
  },
});

export const {
  setOrderMode,
  setDeliveryAddress,
  setPickupTime,
  setDineInGuests,
  setSpecialDineInRequest,
  clearOrderModeContext,
} = orderModeSlice.actions;

export default orderModeSlice.reducer;
