export class ENDPOINTS {
  static readonly BASE_URL =
    import.meta.env["ENVIRONMENT"] == "development"
      ? "http://localhost:8082"
      : "https://crawler.jamiuibikunle.top";
  static readonly JOB_ENDPOINT = `${ENDPOINTS.BASE_URL}/api/jobs`;
}
