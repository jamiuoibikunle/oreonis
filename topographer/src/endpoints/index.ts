export const endpoints = {
  base:
    import.meta.env["ENVIRONMENT"] == "development"
      ? "http://localhost:8082"
      : "https://crawler.jamiuibikunle.top",
};
