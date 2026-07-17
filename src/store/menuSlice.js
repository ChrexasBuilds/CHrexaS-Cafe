import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  categories: [],
  menuItems: [],
  settings: null,
  categoriesFetchedAt: null,
  menuItemsFetchedAt: null,
  settingsFetchedAt: null,
};

const menuSlice = createSlice({
  name: "menu",
  initialState,
  reducers: {
    setCategories: (state, action) => {
      state.categories = action.payload.categories;
      state.categoriesFetchedAt = action.payload.timestamp;
    },
    setMenuItems: (state, action) => {
      state.menuItems = action.payload.menuItems;
      state.menuItemsFetchedAt = action.payload.timestamp;
    },
    setSettings: (state, action) => {
      state.settings = action.payload.settings;
      state.settingsFetchedAt = action.payload.timestamp;
    },
    invalidateCache: (state) => {
      state.categoriesFetchedAt = null;
      state.menuItemsFetchedAt = null;
      state.settingsFetchedAt = null;
    },
  },
});

export const {
  setCategories,
  setMenuItems,
  setSettings,
  invalidateCache,
} = menuSlice.actions;

export default menuSlice.reducer;
