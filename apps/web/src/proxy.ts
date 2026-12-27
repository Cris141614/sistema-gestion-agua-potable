import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { apiUrl } from "./lib/api";
import { cookieOptions, supabaseKey, supabaseUrl } from "./lib/supabase";

const loginPath = "/iniciar-sesion";
const publicPaths = [loginPath, "/olvide-contrasena", "/restablecer"];
const isDev = process.env.NODE_ENV === "development";

function contentSecurityPolicy(nonce: string) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' ${isDev ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    `connect-src 'self' ${supabaseUrl} ${apiUrl}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export async function proxy(request: NextRequest) {
  const csp = contentSecurityPolicy(crypto.randomUUID());
  const hadSession = request.cookies.getAll().some(({ name }) => /-auth-token(\.\d+)?$/.test(name));
  let refreshed: { name: string; value: string; options: object }[] = [];
  let cacheHeaders: Record<string, string> = {};

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookies, headers) => {
        refreshed = cookies;
        cacheHeaders = headers;
        cookies.forEach(({ name, value }) => request.cookies.set(name, value));
      },
    },
  });
  const { data } = await supabase.auth.getClaims();

  const { pathname } = request.nextUrl;
  let redirectTo: string | undefined;
  if (data && pathname === loginPath) redirectTo = "/";
  if (!data && !publicPaths.includes(pathname)) redirectTo = `${loginPath}${hadSession ? "?vencida" : ""}`;

  // Next.js lee el nonce de esta cabecera para ponerlo en sus scripts
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", csp);

  const response = redirectTo
    ? NextResponse.redirect(new URL(redirectTo, request.url))
    : NextResponse.next({ request: { headers } });

  refreshed.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
  Object.entries(cacheHeaders).forEach(([name, value]) => response.headers.set(name, value));
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = { matcher: "/((?!_next/static|icon.png|apple-icon.png|icons/|manifest.webmanifest).*)" };
