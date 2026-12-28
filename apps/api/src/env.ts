import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  // Peticiones por minuto a cada ruta desde una misma conexion
  RATE_LIMIT: z.coerce.number().int().positive().default(100),
  // Proxies entre la persona y la API; sin este dato, todas las personas comparten el limite
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  SUPABASE_URL: z.url({ protocol: /^https?$/ }).transform((url) => new URL(url).origin),
  CORS_ORIGIN: z.url({ protocol: /^https?$/ }).transform((url) => new URL(url).origin),
});

const result = envSchema.safeParse(process.env);
if (!result.success) {
  throw new Error(`Variables de entorno no validas:\n${z.prettifyError(result.error)}`);
}

export const env = result.data;
