"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { messageFor } from "@/lib/access";
import { signOut } from "@/lib/api";
import { createClient } from "@/lib/supabase";
import { Field } from "../field";
import { meetsRules, PasswordRules } from "../password-rules";

const passwords = z
  .object({ password: z.string().max(72, "La contraseña es muy larga. Usa 72 caracteres como máximo."), repeated: z.string().min(1, "Escribe otra vez la contraseña.") })
  .refine(({ password, repeated }) => password === repeated, {
    path: ["repeated"],
    error: "Las contraseñas no son iguales.",
  });

export function ResetForm() {
  const [usedToken, setUsedToken] = useState<string>();
  const [message, setMessage] = useState("");
  const { register, handleSubmit, formState, control } = useForm({ resolver: zodResolver(passwords) });
  const { errors, isSubmitting } = formState;
  const password = useWatch({ control, name: "password" }) ?? "";

  const submit = handleSubmit(async ({ password }) => {
    setMessage("");
    const { auth } = createClient();
    // El enlace se gasta al guardar, no al abrirlo, para que un antivirus de correo no lo inutilice
    const token_hash = window.location.hash.slice(1);
    if (token_hash !== usedToken) {
      const { error } = await auth.verifyOtp({ type: "recovery", token_hash });
      if (error) return setMessage(messageFor(error));
      setUsedToken(token_hash);
    }
    const { error } = await auth.updateUser({ password });
    if (error) return setMessage(messageFor(error));
    await signOut("/iniciar-sesion?cambiada");
  });

  return (
    <form method="post" noValidate onSubmit={submit} className="flex flex-col gap-4 rounded-2xl bg-hoja px-6 py-5">
      <Field
        label="Contraseña nueva"
        hint={<PasswordRules password={password} />}
        type="password"
        autoComplete="new-password"
        error={errors.password?.message}
        {...register("password")}
      />
      <Field
        label="Repite la contraseña"
        hint="Debe ser igual a la de arriba."
        type="password"
        autoComplete="new-password"
        error={errors.repeated?.message}
        {...register("repeated")}
      />
      <p role="alert" className="text-error empty:hidden">
        {message}
      </p>
      <button
        disabled={isSubmitting || !meetsRules(password)}
        className="boton bg-accion text-en-accion"
      >
        {isSubmitting ? "Guardando..." : "Guardar contraseña"}
      </button>
      <Link href="/olvide-contrasena" className="text-center font-medium text-accion underline">
        Pedir otro enlace
      </Link>
    </form>
  );
}
