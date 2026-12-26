"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { emailSchema, messageFor } from "@/lib/access";
import { createClient } from "@/lib/supabase";
import { Field } from "../field";
import { PasswordRules } from "../password-rules";

const credentials = z.object({
  email: emailSchema,
  password: z.string().min(1, "Escribe tu contraseña."),
});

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
      className="flex flex-col gap-4 rounded-2xl bg-hoja px-6 py-5"
    >
      <Field
        label="Correo"
        hint="Ejemplo: nombre@gmail.com"
        type="email"
        maxLength={254}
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
      <Link href="/olvide-contrasena" className="text-center font-medium text-accion underline">
        Olvidé mi contraseña
      </Link>
    </form>
  );
}
