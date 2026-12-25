"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { Field } from "@/app/field";
import { type Household, householdSchema, type HouseholdValues } from "@/lib/households";
import { useSectors } from "./use-sectors";

interface HouseholdFormProps {
  household?: Household;
  failedMessage: string;
  save: (values: HouseholdValues) => Promise<unknown>;
}

export function HouseholdForm({ household, failedMessage, save }: HouseholdFormProps) {
  const sectorsId = useId();
  const sectors = useSectors();
  const [message, setMessage] = useState("");
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(householdSchema),
    mode: "onTouched",
    values: {
      holderName: household?.holderName ?? "",
      reference: household?.reference ?? "",
      sector: household?.sector ?? "",
      phone: household?.phone ?? "",
      notes: household?.notes ?? "",
    },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit(async (values) => {
    setMessage("");
    try {
      await save(values);
    } catch {
      setMessage(failedMessage);
    }
  });

  return (
    // post evita que los datos terminen en la direccion si la pagina aun no carga su codigo
    <form method="post" noValidate onSubmit={submit} className="tarjeta flex flex-col gap-5 p-5 lg:p-7">
      <Field
        label="Titular"
        hint="Ejemplo: Ana López. Solo letras, sin números."
        autoComplete="off"
        error={errors.holderName?.message}
        {...register("holderName")}
      />
      <Field
        label="Nombre o referencia de la casa (opcional)"
        hint="Ejemplo: Casa del Olivo, o casa azul frente a la escuela"
        autoComplete="off"
        error={errors.reference?.message}
        {...register("reference")}
      />
      <Field
        label="Sector (opcional)"
        hint="Ejemplo: Sector Norte. Escríbelo siempre igual para poder filtrar."
        autoComplete="off"
        list={sectorsId}
        error={errors.sector?.message}
        {...register("sector")}
      />
      <datalist id={sectorsId}>
        {sectors.map((sector) => (
          <option key={sector} value={sector} />
        ))}
      </datalist>
      <Field
        label="Teléfono (opcional)"
        hint="8 números, sin espacios ni guiones"
        type="tel"
        inputMode="numeric"
        autoComplete="off"
        error={errors.phone?.message}
        {...register("phone")}
      />
      <Field
        label="Notas (opcional)"
        hint="Algo que convenga recordar de esta casa"
        autoComplete="off"
        error={errors.notes?.message}
        {...register("notes")}
      />
      <p role="alert" className="text-error empty:hidden">
        {message}
      </p>
      <div className="flex flex-wrap gap-3">
        <button disabled={isSubmitting} className="boton-hoja boton-principal">
          {isSubmitting ? "Guardando..." : household ? "Guardar cambios" : "Guardar vivienda"}
        </button>
        <Link href="/viviendas" className="boton-hoja">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
