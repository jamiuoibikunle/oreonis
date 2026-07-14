import { createSlice } from "@reduxjs/toolkit";
import type { IUser } from "../types";

const userSlice = createSlice({
  name: "user",
  initialState: {
    token: "",
    ready: false,
    user: {} as IUser,
  },
  reducers: {
    setToken(state, action) {
      state.token = action.payload;
    },
    setUser(state, action) {
      state.user = action.payload;
    },
    setReady(state, action) {
      state.ready = action.payload;
    },
  },
});

export const { setToken, setUser, setReady } = userSlice.actions;
export default userSlice.reducer;
