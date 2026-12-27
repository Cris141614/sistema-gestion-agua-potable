"use client";

import { useId, useRef, useState } from "react";
import { letras } from "../letras";

function apply(letra: string) {
  document.documentElement.dataset.letra = letra;
  // El servidor lee la cookie para usar la letra desde el primer momento
  document.cookie = `letra=${letra}; path=/; max-age=31536000; samesite=lax`;
}

export function FontPicker() {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [letra, setLetra] = useState("");

  function open() {
    setLetra(document.documentElement.dataset.letra ?? letras[0]!.id);
    dialog.current?.showModal();
  }

  return (
    <>
      <button onClick={open} className="boton-redondo">
        <svg viewBox="0 0 24 24" aria-hidden className="size-4.5 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
          <path d="M5 20 12 4l7 16M7.6 14h8.8" />
        </svg>
        <span className="max-lg:sr-only">Letra</span>
      </button>
      <dialog ref={dialog} aria-labelledby={id} className="m-auto w-full max-w-sm rounded-2xl bg-campo p-6 text-tinta backdrop:bg-black/40">
        <h2 id={id} className="titulo-hoja">
          Tipo de letra
        </h2>
        <p className="text-sm leading-6 text-suave">Cambia toda la aplicación en este equipo.</p>
        <div className="my-3 grid gap-2">
          {letras.map(({ id: value, name }) => (
            <label
              key={value}
              data-letra={value}
              className="flex h-12 cursor-pointer items-center gap-3 rounded-lg border border-linea px-4 font-sans text-lg has-checked:border-accion has-checked:bg-caja has-checked:font-bold"
            >
              <input type="radio" name={id} checked={letra === value} onChange={() => {
                  setLetra(value);
                  apply(value);
                }} className="size-4.5 accent-accion" />
              {name}
            </label>
          ))}
        </div>
        <button onClick={() => dialog.current?.close()} className="boton-hoja">
          Cerrar
        </button>
      </dialog>
    </>
  );
}
