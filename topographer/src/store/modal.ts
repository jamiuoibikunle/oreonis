import { createSlice } from "@reduxjs/toolkit";

const modalSlice = createSlice({
  name: "modal",
  initialState: {
    isOpen: false,
    name: "search",
  },
  reducers: {
    openModal(state, action) {
      state.isOpen = true;
      state.name = action.payload;
    },
    closeModal(state) {
      state.isOpen = false;
      state.name = "";
    },
  },
});

export const { openModal, closeModal } = modalSlice.actions;
export default modalSlice.reducer;
