import { type ComponentProps, type ReactNode, useId, useState } from "react";

type FieldProps = ComponentProps<"input"> & { label: string; hint: ReactNode; error?: string };

export function Field({ label, hint, error, type, ...input }: FieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";

  return (
    <div>
      <label htmlFor={id} className="block leading-7 font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          {...input}
          id={id}
          type={visible ? "text" : type}
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-error ${id}-hint`}
          className={`block h-11 w-full rounded-lg border border-raya bg-campo pl-3 text-lg aria-invalid:border-error ${isPassword ? "pr-14" : "pr-3"}`}
        />
        {isPassword && (
          <button
            type="button"
            aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
            onClick={() => setVisible(!visible)}
            className="absolute inset-y-0 right-0 flex w-13 cursor-pointer items-center justify-center rounded-lg text-suave"
          >
            <svg viewBox="0 0 24 24" className="size-6 fill-none stroke-current stroke-2" aria-hidden>
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
              <circle cx="12" cy="12" r="3" />
              {visible && <path d="M4 4l16 16" />}
            </svg>
          </button>
        )}
      </div>
      <p id={`${id}-error`} className="text-sm leading-6 text-error empty:hidden">
        {error}
      </p>
      <div id={`${id}-hint`} className="text-sm leading-6 text-pretty text-suave">
        {hint}
      </div>
    </div>
  );
}
