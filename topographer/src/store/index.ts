import { configureStore } from "@reduxjs/toolkit";
import modalReducer from "./modal";
import searchReducer from "./search";
import userReducer from "./user";

export const store = configureStore({
  reducer: {
    modal: modalReducer,
    search: searchReducer,
    user: userReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
