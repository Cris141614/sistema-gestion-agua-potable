"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { type ReactNode, useId, useState } from "react";
import { useForm } from "react-hook-form";
import { Field } from "@/app/field";
import { type Household, householdSchema, type HouseholdValues } from "@/lib/households";
import { useSectors } from "./use-sectors";

interface HouseholdFormProps {
  household?: Household;
  draft?: HouseholdValues;
  onDraft?: (values: HouseholdValues) => void;
  failedMessage: (error: unknown) => ReactNode;
  save: (values: HouseholdValues) => Promise<unknown>;
}

export function HouseholdForm({ household, draft, onDraft, failedMessage, save }: HouseholdFormProps) {
  const sectorsId = useId();
  const sectors = useSectors();
  const [message, setMessage] = useState<ReactNode>("");
  const initial = household ?? draft;
  const { register, handleSubmit, getValues, formState } = useForm({
    resolver: zodResolver(householdSchema),
    mode: "onTouched",
    values: {
      holderName: initial?.holderName ?? "",
      reference: initial?.reference ?? "",
      sector: initial?.sector ?? "",
      phone: initial?.phone ?? "",
      notes: initial?.notes ?? "",
    },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit(async (values) => {
    setMessage("");
    try {
      await save(values);
    } catch (error) {
      setMessage(failedMessage(error));
    }
  });

  return (
    // post evita que los datos terminen en la direccion si la pagina aun no carga su codigo
    <form
      method="post"
      noValidate
      onSubmit={submit}
      onChange={() => onDraft?.(getValues())}
      className="tarjeta grid content-start gap-4 p-4 lg:grid-cols-2 lg:gap-x-6"
    >
      <Field
        label="Titular"
        hint="Ejemplo: Ana López. Solo letras, sin números."
        autoComplete="off"
        error={errors.holderName?.message}
        {...register("holderName")}
      />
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
        label="Nombre o referencia (opcional)"
        hint="Ejemplo: Casa del Olivo, o casa azul"
        autoComplete="off"
        error={errors.reference?.message}
        {...register("reference")}
      />
      <Field
        label="Sector (opcional)"
        hint="Ejemplo: Sector Norte. Escríbelo siempre igual."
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
        label="Notas (opcional)"
        hint="Algo que convenga recordar de esta casa"
        autoComplete="off"
        error={errors.notes?.message}
        {...register("notes")}
      />
      <div className="flex flex-wrap content-start gap-3 lg:pt-7">
        <button disabled={isSubmitting} className="boton-hoja boton-principal">
          {isSubmitting ? "Guardando..." : household ? "Guardar cambios" : "Guardar vivienda"}
        </button>
        <Link href="/viviendas" transitionTypes={["volver"]} className="boton-hoja">
          Cancelar
        </Link>
      </div>
      <p role="alert" className="text-error empty:hidden lg:col-span-2">
        {message}
      </p>
    </form>
  );
}
