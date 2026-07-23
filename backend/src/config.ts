function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const config = {
  port: parseInt(process.env.PORT || "3000", 10),
  databaseUrl: required("DATABASE_URL"),
  googlePlacesApiKey: required("GOOGLE_PLACES_API_KEY"),
  googlePlacesApiMode: required("GOOGLE_PLACES_API_MODE") as "mock" | "live",
  allowedCorsUrls: required("ALLOWED_CORS_URLS")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
};
