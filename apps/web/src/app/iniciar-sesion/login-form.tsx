"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { type AuthError, isAuthRetryableFetchError } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { createClient } from "@/lib/supabase";
import { Field } from "../field";
import { PasswordRules } from "../password-rules";

const credentials = z.object({
  email: z
    .string()
    .min(1, { error: "Escribe tu correo.", abort: true })
    .includes("@", { error: "Al correo le falta la arroba (@).", abort: true })
    .pipe(z.email("El correo está incompleto. Debe ser como nombre@gmail.com.")),
  password: z.string().min(1, "Escribe tu contraseña."),
});

function messageFor(error: AuthError) {
  if (error.code === "invalid_credentials") return "El correo o la contraseña no son correctos.";
  if (error.status === 429) return "Hubo demasiados intentos. Espera unos minutos y prueba de nuevo.";
  if (isAuthRetryableFetchError(error)) return "No hay conexión. Revisa tu Internet y prueba de nuevo.";
  return "No se pudo iniciar sesión. Prueba de nuevo.";
}

export function LoginForm({ expired }: { expired: boolean }) {
  const router = useRouter();
  const [message, setMessage] = useState(expired ? "Tu sesión terminó. Entra de nuevo." : "");
  const { register, handleSubmit, formState, control } = useForm({
    resolver: zodResolver(credentials),
  });
  const { errors, isSubmitting } = formState;
  const password = useWatch({ control, name: "password" }) ?? "";

  const submit = handleSubmit(async (values) => {
    setMessage("");
    const { error } = await createClient().auth.signInWithPassword(values);
    if (!error) return router.replace("/");
    setMessage(messageFor(error));
  });

  return (
    // post evita que la contraseña termine en la direccion si la pagina aun no carga su codigo
    <form
      method="post"
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-5 rounded-2xl bg-hoja p-6"
    >
      <Field
        label="Correo"
        hint="Ejemplo: nombre@gmail.com"
        type="email"
        autoComplete="username"
        error={errors.email?.message}
        {...register("email")}
      />
      <Field
        label="Contraseña"
        hint={<PasswordRules password={password} />}
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register("password")}
      />
      <p role="alert" className="text-error empty:hidden">
        {message}
      </p>
      <button disabled={isSubmitting} className="boton bg-accion text-en-accion">
        {isSubmitting ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
