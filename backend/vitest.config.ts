import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Keep test output clean; the logger reads this at import time.
    env: {
      LOG_LEVEL: "silent",
      DATABASE_URL: "postgresql://test:test@localhost:5432/test",
      GOOGLE_PLACES_API_KEY: "test-key",
      ALLOWED_CORS_URLS: "http://localhost:8080",
    },
  },
});
