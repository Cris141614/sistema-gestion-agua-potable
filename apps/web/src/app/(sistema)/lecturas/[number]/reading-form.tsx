import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { type ReactNode, useId, useState, useSyncExternalStore } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Field } from "@/app/field";
import {
  conflictOf,
  cubic,
  type HouseholdReadings,
  preview,
  type Reading,
  readingLimits,
  rejectNotDigits,
  valueField,
} from "@/lib/readings";
import { useDraft } from "@/lib/use-draft";
import { Keypad } from "./keypad";
import { reasonField } from "./reason-dialog";

const emptyValues = { value: "", note: "", reason: "", cause: "" };

export interface ReadingBody {
  id: string;
  value: number;
  isDamaged: boolean;
  note: string;
  reason?: string;
}

interface ReadingFormProps {
  draftKey: string;
  // La lectura que se corrige; sin ella, se anota la del mes
  original?: Reading;
  before: Pick<HouseholdReadings, "previous" | "carried">;
  path: string;
  save: (body: ReadingBody) => Promise<unknown>;
  children?: ReactNode;
}

const wide = "(min-width: 64rem)";
function onWidth(change: () => void) {
  const media = window.matchMedia(wide);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}

export function ReadingForm({ draftKey, original, before: { previous, carried }, path, save, children }: ReadingFormProps) {
  const causeId = useId();
  const [message, setMessage] = useState("");
  // En el telefono se usan las teclas de la pantalla y no se abre el teclado
  const isWide = useSyncExternalStore(onWidth, () => window.matchMedia(wide).matches, () => true);
  const { draft, keep } = useDraft(draftKey, { values: { ...emptyValues, note: original?.note ?? "" } });
  const isMonthly = !original || original.kind === "monthly";
  const isLower = (value: string) => Boolean(previous && value && Number(value) < previous.value);

  const schema = z
    .object({
      value: valueField("Escribe los números del contador."),
      note: z.string().trim().max(readingLimits.text),
      reason: original ? reasonField : z.string(),
      cause: z.string(),
    })
    .superRefine(({ value, cause }, context) => {
      if (!isLower(value) || (isMonthly && cause === "damaged")) return;
      const message = isMonthly
        ? cause
          ? "Escribe otra vez los números del contador."
          : "Es menor que la anterior. Elige qué pasó."
        : `La lectura anterior fue ${cubic(previous!.value)}. Escribe ese número o uno mayor.`;
      context.addIssue({ code: "custom", path: ["value"], message });
    });
  const { register, handleSubmit, getValues, setValue, setError, trigger, formState, control } = useForm({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: draft.values,
  });
  const { errors, isSubmitting } = formState;
  const [value, cause] = useWatch({ control, name: ["value", "cause"] });
  const lower = isLower(value);
  const isDamaged = lower && isMonthly && cause === "damaged";
  const result = value && (!lower || isDamaged) ? preview(Number(value), previous, carried, isDamaged) : undefined;

  function type(next: string) {
    if (next.length > readingLimits.value) return;
    setValue("value", next, { shouldValidate: Boolean(errors.value) });
    keep({ values: getValues() });
  }

  const submit = handleSubmit(async ({ value, note, reason }) => {
    setMessage("");
    try {
      await save({ id: draft.id, value: Number(value), isDamaged, note, ...(original && { reason }) });
    } catch (error) {
      const conflict = conflictOf(error);
      if (conflict?.reason === "lower") {
        const message = `La lectura anterior es ${cubic(conflict.value)}. Revisa el número.`;
        setError("value", { message }, { shouldFocus: true });
      } else if (conflict?.reason === "not-lower") {
        const message = "La lectura anterior cambió y este número ya no es menor. Revísalo y guarda otra vez.";
        setError("value", { message }, { shouldFocus: true });
      } else if (conflict?.reason === "higher") {
        const message = `La lectura siguiente es ${cubic(conflict.value)}. Esta no puede ser mayor.`;
        setError("value", { message }, { shouldFocus: true });
      } else {
        setMessage("No se pudo confirmar. Prueba de nuevo: si ya quedó guardada, no se duplica.");
      }
    }
  });

  return (
    // post evita que los datos terminen en la direccion si la pagina aun no carga su codigo
    <form
      method="post"
      noValidate
      onSubmit={submit}
      onChange={() => keep({ values: getValues() })}
      className="grid content-start gap-x-6 gap-y-3 lg:grid-cols-2"
    >
      <fieldset disabled={isSubmitting} className="contents">
        <Field
          label={original ? "Lectura correcta" : "Lectura actual"}
          hint="Los números completos, sin decimales"
          unit="m³"
          inputMode={isWide ? "numeric" : "none"}
          autoComplete="off"
          maxLength={readingLimits.value}
          reject={rejectNotDigits}
          error={errors.value?.message}
          {...register("value")}
        />
        {lower && isMonthly ? (
          <div role="radiogroup" aria-labelledby={causeId} className="rounded-lg bg-aviso px-4 py-2 text-sm leading-6 text-en-aviso">
            <p id={causeId} className="font-bold">
              Es menor que {cubic(previous!.value)}. ¿Qué pasó?
            </p>
            {[
              ["damaged", "El contador está dañado"],
              ["mistake", "Se anotó mal"],
            ].map(([option, label]) => (
              <label key={option} className="flex min-h-8 cursor-pointer items-center gap-2.5 font-semibold">
                <input type="radio" value={option} className="size-4.5 accent-accion" {...register("cause", { onChange: () => trigger("value") })} />
                {label}
              </label>
            ))}
            {cause === "mistake" && (
              <p>
                Escribe otra vez el número, o{" "}
                <Link href={`${path}?corregir=${previous!.id}`} className="font-semibold underline">
                  corrige la lectura anterior
                </Link>
                .
              </p>
            )}
          </div>
        ) : (
          isMonthly && (
            <div aria-live="polite" className="flex items-center justify-between gap-4 self-start rounded-lg bg-bien px-4 py-3 lg:mt-7 lg:min-h-16">
              <div className="text-en-bien">
                <p className="leading-6 font-semibold">Consumo del mes</p>
                <p className="text-xs leading-5">{result?.text ?? "Aparece al escribir la lectura."}</p>
              </div>
              {result?.total != null && (
                <p className="shrink-0 text-xl leading-8 font-bold text-titulo">{cubic(result.total)}</p>
              )}
            </div>
          )
        )}
        <Keypad onKey={(digit) => type(getValues("value") + digit)} onErase={() => type(getValues("value").slice(0, -1))} />
        {original ? (
          <Field
            label="Motivo de la corrección"
            hint="Ejemplo: se anotó un número de más."
            autoComplete="off"
            maxLength={readingLimits.text}
            error={errors.reason?.message}
            {...register("reason")}
          />
        ) : (
          <Field
            label="Observación (opcional)"
            hint="Ejemplo: contador en buen estado."
            autoComplete="off"
            maxLength={readingLimits.text}
            error={errors.note?.message}
            {...register("note")}
          />
        )}
      </fieldset>
      <div className="flex flex-wrap content-start gap-3 *:px-4 lg:pt-7">
        <button disabled={isSubmitting} className="boton-hoja boton-principal">
          {isSubmitting ? "Guardando..." : original ? "Guardar corrección" : "Guardar lectura"}
        </button>
        {children}
      </div>
      <p role="alert" className="text-error empty:hidden lg:col-span-2">
        {message}
      </p>
    </form>
  );
}
