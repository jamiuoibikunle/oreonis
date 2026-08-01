export const endpoints = {
  base:
    import.meta.env["VITE_ENVIRONMENT"] == "development"
      ? "http://localhost:8000"
      : "https://api.oreonis.ng",
};
