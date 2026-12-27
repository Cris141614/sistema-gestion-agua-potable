import { execSync } from "node:child_process";
import { defineConfig } from "vitest/config";

// Siempre usa el Supabase local, nunca las variables de .env
const status = JSON.parse(
  execSync("node ../../scripts/supabase.mjs status -o json", { stdio: ["ignore", "pipe", "ignore"] }).toString(),
) as Record<string, string>;

export default defineConfig({
  test: {
    include: ["test/**/*.spec.ts"],
    // Los archivos comparten la base y el siguiente numero de vivienda
    fileParallelism: false,
    env: {
      // Mismos permisos que en el servidor publicado
      DATABASE_URL: `${status.DB_URL}?role=backend`,
      ADMIN_DATABASE_URL: status.DB_URL,
      SUPABASE_URL: status.API_URL,
      CORS_ORIGIN: "http://localhost:3000",
      SUPABASE_PUBLISHABLE_KEY: status.PUBLISHABLE_KEY,
      SUPABASE_SECRET_KEY: status.SECRET_KEY,
    },
  },
});
