"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { emailSchema, messageFor } from "@/lib/access";
import { createClient } from "@/lib/supabase";
import { Field } from "../field";

export function ForgotForm() {
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(z.object({ email: emailSchema })),
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit(async ({ email }) => {
    setMessage("");
    const { error } = await createClient().auth.resetPasswordForEmail(email);
    // Los demas errores solo ocurren si la cuenta existe; mostrarlos la revelaria
    if (error?.status === 0 || error?.code === "over_request_rate_limit") return setMessage(messageFor(error));
    setSent(true);
  });

  if (sent) {
    return (
      <div className="flex flex-col gap-5 rounded-2xl bg-hoja p-6">
        <p role="status">
          Si ese correo tiene una cuenta, te llegará un enlace en unos minutos. Vale por 1 hora y se usa una sola
          vez.
        </p>
        <p className="text-suave">Si no llega, revisa la carpeta de correo no deseado o pide otro más tarde.</p>
        <Link href="/iniciar-sesion" className="text-center font-medium text-accion underline">
          Volver a iniciar sesión
        </Link>
      </div>
    );
  }

  return (
    <form method="post" noValidate onSubmit={submit} className="flex flex-col gap-5 rounded-2xl bg-hoja p-6">
      <p>Escribe tu correo y te enviaremos un enlace para crear una contraseña nueva.</p>
      <Field
        label="Correo"
        hint="Ejemplo: nombre@gmail.com"
        type="email"
        maxLength={254}
        autoComplete="username"
        error={errors.email?.message}
        {...register("email")}
      />
      <p role="alert" className="text-error empty:hidden">
        {message}
      </p>
      <button disabled={isSubmitting} className="boton bg-accion text-en-accion">
        {isSubmitting ? "Enviando..." : "Enviar enlace"}
      </button>
      <Link href="/iniciar-sesion" className="text-center font-medium text-accion underline">
        Volver a iniciar sesión
      </Link>
    </form>
  );
}
