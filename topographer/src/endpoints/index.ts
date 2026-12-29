export const endpoints = {
  base:
    import.meta.env["VITE_ENVIRONMENT"] == "development"
      ? "http://localhost:8082"
      : "https://mapi.oreonis.ng",
};
