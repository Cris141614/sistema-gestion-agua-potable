"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Field } from "@/app/field";
import { ApiError } from "@/lib/api";
import { formatNumber } from "@/lib/households";
import { cubic, readingLimits, rejectNotDigits } from "@/lib/readings";
import { type Meter, meterLimits, meterSchema, type MeterValues, today } from "@/lib/meters";

interface MeterFormProps {
  initial?: Meter | MeterValues;
  previous?: Meter;
  isChange?: boolean;
  cancelPath: string;
  submitLabel: string;
  onDraft?: (values: MeterValues) => void;
  save: (values: MeterValues) => Promise<unknown>;
}

export function MeterForm({ initial, previous, isChange, cancelPath, submitLabel, onDraft, save }: MeterFormProps) {
  const [message, setMessage] = useState<ReactNode>("");
  const { register, handleSubmit, getValues, setError, setValue, formState, control } = useForm({
    resolver: zodResolver(meterSchema(previous, isChange)),
    mode: "onTouched",
    values: {
      serial: initial?.serial ?? "",
      model: initial?.model ?? "",
      installedOn: initial?.installedOn ?? "",
      notes: initial?.notes ?? "",
      finalReading: "",
      unreadable: false,
      initialReading: "",
      ...(initial && "finalReading" in initial && initial),
    },
  });
  const { errors, isSubmitting } = formState;
  const [notes, unreadable] = useWatch({ control, name: ["notes", "unreadable"] });

  const submit = handleSubmit(async (values) => {
    setMessage("");
    try {
      await save(values);
    } catch (error) {
      const conflict = error instanceof ApiError && error.status === 409 && (error.body as { reason: string; number: number; value: number });
      if (!conflict) {
        setMessage("No se pudo confirmar. Prueba de nuevo: si ya quedó guardado, no se duplica.");
      } else if (conflict.reason === "serial") {
        const message = `La vivienda ${formatNumber(conflict.number)} ya tiene un contador con esa serie. Revisa el número.`;
        setError("serial", { message }, { shouldFocus: true });
      } else if (conflict.reason === "lower") {
        const message = `Su última lectura fue ${cubic(conflict.value)}. Escribe ese número o uno mayor.`;
        setError("finalReading", { message }, { shouldFocus: true });
      } else if (conflict.reason === "review") {
        setMessage("El contador anterior tiene dos lecturas distintas. Elige cuál vale en Lecturas antes de cambiarlo.");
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
      className={`tarjeta grid content-start gap-4 p-4 lg:gap-x-6 ${isChange ? "lg:grid-cols-3" : "lg:grid-cols-2"}`}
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
        hint={previous ? "El día en que se puso este" : "Déjala vacía si no se sabe"}
        type="date"
        max={today()}
        error={errors.installedOn?.message}
        {...register("installedOn")}
      />
      {isChange && (
        <>
          <div>
            <Field
              label="Lectura final del anterior"
              hint="El número con que terminó"
              inputMode="numeric"
              autoComplete="off"
              maxLength={readingLimits.value}
              reject={rejectNotDigits}
              readOnly={unreadable}
              error={errors.finalReading?.message}
              {...register("finalReading")}
            />
            <label className="flex min-h-8 cursor-pointer items-center gap-2.5 text-sm font-semibold">
              <input
                type="checkbox"
                className="size-4.5 accent-accion"
                {...register("unreadable", { onChange: () => setValue("finalReading", "") })}
              />
              No se puede leer
            </label>
          </div>
          <Field
            label="Lectura inicial del nuevo"
            hint="Si es nuevo, casi siempre 0"
            inputMode="numeric"
            autoComplete="off"
            maxLength={readingLimits.value}
            reject={rejectNotDigits}
            error={errors.initialReading?.message}
            {...register("initialReading")}
          />
        </>
      )}
      <Field
        label="Notas (opcional)"
        hint="Ejemplo: está detrás del portón."
        autoComplete="off"
        maxLength={meterLimits.notes}
        count={notes.length}
        error={errors.notes?.message}
        {...register("notes")}
      />
      <div className="flex flex-wrap gap-3 lg:col-span-full">
        <button disabled={isSubmitting} className="boton-hoja boton-principal">
          {isSubmitting ? "Guardando..." : submitLabel}
        </button>
        <Link href={cancelPath} transitionTypes={["volver"]} className="boton-hoja">
          Cancelar
        </Link>
      </div>
      <p role="alert" className="text-error empty:hidden lg:col-span-full">
        {message}
      </p>
    </form>
  );
}
