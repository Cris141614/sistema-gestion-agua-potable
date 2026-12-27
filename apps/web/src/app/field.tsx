import { type ChangeEvent, type ClipboardEvent, type ComponentProps, type ReactNode, useId, useState } from "react";

type FieldProps = ComponentProps<"input"> & {
  label: string;
  hint: ReactNode;
  error?: string;
  // Lo que el campo no admite y el aviso que se muestra al quitarlo
  reject?: { pattern: RegExp; message: string };
  // Letras escritas, para mostrar cuantas van
  count?: number;
  // Unidad de una cantidad; el numero se ve grande
  unit?: string;
};

export function Field({ label, hint, error, type, reject, count, unit, maxLength, onChange, onBlur, ...input }: FieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const [notice, setNotice] = useState("");
  const isPassword = type === "password";

  function change(event: ChangeEvent<HTMLInputElement>) {
    const { currentTarget: element } = event;
    const { value, selectionStart } = element;
    let message = "";
    // Una tilde a medio escribir aun no es una letra; se revisa al completarla
    if (reject && !(event.nativeEvent as InputEvent).isComposing) {
      const clean = value.replace(reject.pattern, "");
      if (clean !== value) {
        element.value = clean;
        // El cursor se queda donde la persona escribia
        if (selectionStart !== null) {
          const position = value.slice(0, selectionStart).replace(reject.pattern, "").length;
          element.setSelectionRange(position, position);
        }
        message = reject.message;
      }
    } else if (!reject && maxLength && count === undefined && value.length >= maxLength) {
      message = `Llegaste al máximo de ${maxLength} letras.`;
    }
    setNotice(message);
    onChange?.(event);
  }

  function paste(event: ClipboardEvent<HTMLInputElement>) {
    const { currentTarget: element, clipboardData } = event;
    if (!maxLength) return;
    const text = clipboardData.getData("text").replace(/[\r\n]/g, "").trim();
    const cut = `Lo que pegaste se recortó: el máximo es ${maxLength} caracteres.`;
    if (!reject) {
      // Se revisa cuando el navegador ya pego lo que cabe
      setTimeout(() => {
        if (!element.value.includes(text)) setNotice(cut);
      });
      return;
    }
    // Se limpia antes de pegar, para que lo que no se admite no le quite espacio a lo demas
    event.preventDefault();
    const clean = text.normalize().replace(reject.pattern, "");
    // insertText respeta maxLength, no toca lo ya escrito y se puede deshacer
    if (clean) document.execCommand("insertText", false, clean);
    const messages = [clean !== text.normalize() && reject.message, !element.value.includes(clean) && cut];
    setNotice(messages.filter(Boolean).join(" "));
  }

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
          maxLength={maxLength}
          onChange={change}
          onCompositionEnd={(event) => change(event as unknown as ChangeEvent<HTMLInputElement>)}
          onPaste={paste}
          onBlur={(event) => {
            setNotice("");
            onBlur?.(event);
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-error ${id}-hint`}
          className={`block w-full rounded-lg border border-raya bg-campo pl-3 aria-invalid:border-error ${unit ? "h-16 text-4xl font-bold text-titulo" : "h-11 text-lg"} ${isPassword || unit ? "pr-14" : "pr-3"}`}
        />
        {unit && (
          <span aria-hidden className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-lg text-suave">
            {unit}
          </span>
        )}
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
        <span aria-live="polite">{notice}</span>
        {!notice && (
          <>
            {hint}
            {count !== undefined && ` ${count} de ${maxLength} letras.`}
          </>
        )}
      </div>
    </div>
  );
}
