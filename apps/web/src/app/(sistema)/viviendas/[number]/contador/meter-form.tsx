"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Field } from "@/app/field";
import { ApiError } from "@/lib/api";
import { formatNumber } from "@/lib/households";
import { type Meter, meterLimits, meterSchema, type MeterValues, today } from "@/lib/meters";

interface MeterFormProps {
  initial?: Meter | MeterValues;
  previous?: Meter;
  cancelPath: string;
  submitLabel: string;
  onDraft?: (values: MeterValues) => void;
  save: (values: MeterValues) => Promise<unknown>;
}

export function MeterForm({ initial, previous, cancelPath, submitLabel, onDraft, save }: MeterFormProps) {
  const [message, setMessage] = useState<ReactNode>("");
  const { register, handleSubmit, getValues, setError, formState, control } = useForm({
    resolver: zodResolver(meterSchema(previous)),
    mode: "onTouched",
    values: {
      serial: initial?.serial ?? "",
      model: initial?.model ?? "",
      installedOn: initial?.installedOn ?? "",
      notes: initial?.notes ?? "",
    },
  });
  const { errors, isSubmitting } = formState;
  const notes = useWatch({ control, name: "notes" });

  const submit = handleSubmit(async (values) => {
    setMessage("");
    try {
      await save(values);
    } catch (error) {
      const conflict = error instanceof ApiError && error.status === 409 && (error.body as { reason: string; number: number });
      if (!conflict) {
        setMessage("No se pudo confirmar. Prueba de nuevo: si ya quedó guardado, no se duplica.");
      } else if (conflict.reason === "serial") {
        const message = `La vivienda ${formatNumber(conflict.number)} ya tiene un contador con esa serie. Revisa el número.`;
        setError("serial", { message }, { shouldFocus: true });
      } else {
        setMessage(
          <>
            {conflict.reason === "saved"
              ? "Este contador ya se había guardado con otros datos."
              : "Otra persona cambió el contador de esta vivienda."}{" "}
            <Link href={cancelPath} className="underline">
              Revisa la vivienda
            </Link>{" "}
            antes de seguir.
          </>,
        );
      }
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
        label="Número de serie (opcional)"
        hint="Ejemplo: 20458731 o AC-069. Déjalo vacío si no se lee."
        autoComplete="off"
        autoCapitalize="characters"
        maxLength={meterLimits.serial}
        reject={{ pattern: /[^A-Za-z0-9 ./-]/g, message: "Solo letras sin tilde, números, espacios, puntos, guiones y barras." }}
        error={errors.serial?.message}
        {...register("serial")}
      />
      <Field
        label="Marca o modelo (opcional)"
        hint="Como aparece escrito en el contador"
        autoComplete="off"
        maxLength={meterLimits.model}
        error={errors.model?.message}
        {...register("model")}
      />
      <Field
        label={previous ? "Fecha del cambio" : "Fecha de instalación (opcional)"}
        hint={previous ? "El día en que se quitó el anterior y se puso este" : "Déjala vacía si no se sabe"}
        type="date"
        max={today()}
        error={errors.installedOn?.message}
        {...register("installedOn")}
      />
      <Field
        label="Notas (opcional)"
        hint="Ejemplo: está detrás del portón."
        autoComplete="off"
        maxLength={meterLimits.notes}
        count={notes.length}
        error={errors.notes?.message}
        {...register("notes")}
      />
      <div className="flex flex-wrap gap-3 lg:col-span-2">
        <button disabled={isSubmitting} className="boton-hoja boton-principal">
          {isSubmitting ? "Guardando..." : submitLabel}
        </button>
        <Link href={cancelPath} transitionTypes={["volver"]} className="boton-hoja">
          Cancelar
        </Link>
      </div>
      <p role="alert" className="text-error empty:hidden lg:col-span-2">
        {message}
      </p>
    </form>
  );
}
