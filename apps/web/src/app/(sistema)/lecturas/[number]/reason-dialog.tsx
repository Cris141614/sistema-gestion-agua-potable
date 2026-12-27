import { zodResolver } from "@hookform/resolvers/zod";
import { type RefObject, useId, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Field } from "@/app/field";
import { readingLimits } from "@/lib/readings";

export const reasonField = z.string().trim().min(3, "Escribe el motivo en pocas palabras.").max(readingLimits.text);

interface ReasonDialogProps {
  ref: RefObject<HTMLDialogElement | null>;
  title: string;
  text: string;
  hint: string;
  submitLabel: string;
  // Devuelve false si no se pudo guardar
  save: (reason: string) => Promise<boolean>;
}

export function ReasonDialog({ ref, title, text, hint, submitLabel, save }: ReasonDialogProps) {
  const titleId = useId();
  const [failed, setFailed] = useState(false);
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(z.object({ reason: reasonField })),
    defaultValues: { reason: "" },
  });

  const submit = handleSubmit(async ({ reason }, event) => {
    const dialog = (event!.target as HTMLElement).closest("dialog");
    setFailed(false);
    if (await save(reason)) dialog?.close();
    else setFailed(true);
  });

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="m-auto w-full max-w-md rounded-2xl bg-campo p-6 text-tinta backdrop:bg-black/60"
    >
      <h2 id={titleId} className="titulo-hoja">
        {title}
      </h2>
      <p className="mt-2 mb-3 text-sm leading-6">{text}</p>
      <form method="post" noValidate onSubmit={submit}>
        <Field
          label="Motivo"
          hint={hint}
          autoComplete="off"
          maxLength={readingLimits.text}
          error={formState.errors.reason?.message}
          {...register("reason")}
        />
        <p role="alert" className="text-sm text-error">
          {failed && "No se pudo guardar. Revisa tu Internet y prueba de nuevo."}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button disabled={formState.isSubmitting} className="boton-hoja boton-principal">
            {formState.isSubmitting ? "Guardando..." : submitLabel}
          </button>
          <button type="button" onClick={({ currentTarget }) => currentTarget.closest("dialog")?.close()} className="boton-hoja">
            Cancelar
          </button>
        </div>
      </form>
    </dialog>
  );
}
