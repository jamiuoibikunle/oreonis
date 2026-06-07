import { configureStore } from "@reduxjs/toolkit";
import modalReducer from "./modal";
import searchReducer from "./search";

export const store = configureStore({
  reducer: {
    modal: modalReducer,
    search: searchReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
