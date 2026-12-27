"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { type ReactNode, useEffect, useId, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Field } from "@/app/field";
import { type Household, householdLimits, householdSchema, type HouseholdValues } from "@/lib/households";
import { useSectors } from "./use-sectors";

interface HouseholdFormProps {
  household?: Household;
  draft?: HouseholdValues;
  noteToEdit?: { text: string };
  onDraft?: (values: HouseholdValues) => void;
  failedMessage: (error: unknown) => ReactNode;
  save: (values: HouseholdValues) => Promise<unknown>;
}

export function HouseholdForm({ household, draft, noteToEdit, onDraft, failedMessage, save }: HouseholdFormProps) {
  const sectorsId = useId();
  const sectors = useSectors();
  const [message, setMessage] = useState<ReactNode>("");
  const initial = household ?? draft;
  const { register, handleSubmit, getValues, setValue, setFocus, formState, control } = useForm({
    resolver: zodResolver(householdSchema),
    mode: "onTouched",
    values: {
      holderName: initial?.holderName ?? "",
      reference: initial?.reference ?? "",
      sector: initial?.sector ?? "",
      phone: initial?.phone ?? "",
      // La nota guardada esta en la pegatina; aqui solo se escribe una nueva
      notes: draft?.notes ?? "",
    },
  });
  const { errors, isSubmitting } = formState;
  const notes = useWatch({ control, name: "notes" });

  useEffect(() => {
    if (!noteToEdit) return;
    setValue("notes", noteToEdit.text);
    setFocus("notes");
  }, [noteToEdit, setValue, setFocus]);

  const submit = handleSubmit(async (values) => {
    setMessage("");
    try {
      await save(values);
      if (household) setValue("notes", "");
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
      {/* Los campos se bloquean al guardar para no perder lo que se escriba mientras tanto */}
      <fieldset disabled={isSubmitting} className="contents">
        <Field
          label="Titular"
          hint="Ejemplo: Ana López. Solo letras, sin números."
          autoComplete="off"
          maxLength={householdLimits.holderName}
          reject={{ pattern: /[^\p{L}\p{M}\s.'-]/gu, message: "El nombre solo lleva letras, espacios, puntos, guiones y apóstrofos." }}
          error={errors.holderName?.message}
          {...register("holderName")}
        />
        <Field
          label="Teléfono (opcional)"
          hint="8 números, sin espacios ni guiones"
          type="tel"
          inputMode="numeric"
          autoComplete="off"
          maxLength={householdLimits.phone}
          reject={{ pattern: /\D/g, message: "El teléfono solo lleva números." }}
          error={errors.phone?.message}
          {...register("phone")}
        />
        <Field
          label="Nombre o referencia (opcional)"
          hint="Ejemplo: Casa del Olivo, o casa azul"
          autoComplete="off"
          maxLength={householdLimits.reference}
          error={errors.reference?.message}
          {...register("reference")}
        />
        <Field
          label="Sector (opcional)"
          hint="Ejemplo: Sector Norte. Escríbelo siempre igual."
          autoComplete="off"
          list={sectorsId}
          maxLength={householdLimits.sector}
          error={errors.sector?.message}
          {...register("sector")}
        />
        <datalist id={sectorsId}>
          {sectors.map((sector) => (
            <option key={sector} value={sector} />
          ))}
        </datalist>
        <Field
          label={household ? "Nota nueva (opcional)" : "Notas (opcional)"}
          hint={household?.notes ? "Reemplaza la nota pegada." : "Algo para recordar."}
          autoComplete="off"
          maxLength={householdLimits.notes}
          count={notes.length}
          error={errors.notes?.message}
          {...register("notes")}
        />
      </fieldset>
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
