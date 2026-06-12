import { createSlice } from "@reduxjs/toolkit";

const searchParams = new URLSearchParams(location.search);
const page = searchParams.get("page");
const limit = searchParams.get("limit");
const search = searchParams.get("search");

const searchSlice = createSlice({
  name: "search",
  initialState: {
    page: Number(page) || 1,
    limit: Number(limit) || 50,
    search: search || "",
  },
  reducers: {
    handleSearchInput: (state, action) => {
      state.search = action.payload;
      searchParams.set("search", action.payload);
      searchParams.set("page", "1");
      window.location.search = searchParams.toString();
    },
    handlePageChange: (state, action) => {
      state.page = action.payload;
      searchParams.set("page", action.payload);
      window.location.search = searchParams.toString();
    },
  },
});

export const { handlePageChange, handleSearchInput } = searchSlice.actions;
export default searchSlice.reducer;
