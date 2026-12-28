import { execSync } from "node:child_process";
import { defineConfig } from "@playwright/test";

// Siempre usa el Supabase local, nunca las variables de .env
const status = JSON.parse(
  execSync("node ../../scripts/supabase.mjs status -o json", { stdio: ["ignore", "pipe", "ignore"] }).toString(),
) as Record<string, string>;
process.env.SUPABASE_URL = status.API_URL;
process.env.SUPABASE_SECRET_KEY = status.SECRET_KEY;
process.env.MAILPIT_URL = status.MAILPIT_URL;

const webUrl = "http://localhost:3100";
const apiUrl = "http://localhost:4100";

export default defineConfig({
  testDir: "e2e",
  forbidOnly: Boolean(process.env.CI),
  use: {
    baseURL: webUrl,
    locale: "es-GT",
    // Usa el navegador ya instalado: Edge en Windows, Chrome en el CI
    channel: process.platform === "win32" ? "msedge" : "chrome",
  },
  webServer: [
    {
      command: "npm run build -w api && npm start -w api",
      cwd: "../..",
      url: `${apiUrl}/health`,
      env: {
        PORT: "4100",
        // Mismos permisos que en el servidor publicado
        DATABASE_URL: `${status.DB_URL}?role=backend`,
        SUPABASE_URL: status.API_URL,
        CORS_ORIGIN: webUrl,
        // Las pruebas abren mas paginas por minuto que una persona
        RATE_LIMIT: "1000",
      },
    },
    {
      command: "npm run build -w web && npm start -w web -- --port 3100",
      cwd: "../..",
      url: `${webUrl}/iniciar-sesion`,
      timeout: 180_000,
      env: {
        NEXT_PUBLIC_SUPABASE_URL: status.API_URL,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: status.PUBLISHABLE_KEY,
        NEXT_PUBLIC_API_URL: apiUrl,
        NEXT_PUBLIC_TEST_VERSION: "true",
      },
    },
  ],
});
