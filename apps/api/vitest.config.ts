import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.spec.ts"],
    env: {
      DATABASE_URL: "postgresql://localhost:1/unused",
      SUPABASE_URL: "http://localhost:1",
      CORS_ORIGIN: "http://localhost:3000",
      TRUST_PROXY: "1",
    },
  },
});
