"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { z } from "zod";
import { ApiError } from "@/lib/api";

// Zod genera codigo con eval, que la CSP bloquea
z.config({ jitless: true });

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Una conexion cortada se intenta 3 veces mas; lo que la API ya respondio, no
            retry: (failures, error) => !(error instanceof ApiError) && failures < 3,
            retryDelay: 1000,
            // Sin esto, una consulta sin conexion queda en espera y no muestra el error
            networkMode: "always",
          },
        },
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
