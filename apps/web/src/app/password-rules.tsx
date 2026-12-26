// Las mismas reglas que exige supabase/config.jsonc
const rules: [string, RegExp][] = [
  ["12 caracteres o más", /^.{12,}$/u],
  ["Una mayúscula (A, B, C)", /[A-Z]/],
  ["Una minúscula (a, b, c)", /[a-z]/],
  ["Un número (1, 2, 3)", /[0-9]/],
  ["Un signo (@, $, #, !, *)", /[!@#$%^&*()_+\-=[\]{};'\\:"|<>?,./`~]/],
];
const levels = ["Débil", "Media", "Fuerte"];
const colors = ["bg-error", "bg-sol", "bg-exito"];

export const meetsRules = (password: string) => rules.every(([, pattern]) => pattern.test(password));

export function PasswordRules({ password }: { password: string }) {
  const missing = rules.filter(([, pattern]) => !pattern.test(password)).length;
  const level = missing === 0 ? 2 : missing <= 2 && password.length >= 8 ? 1 : 0;

  return (
    // Todo ocupa su lugar desde el inicio, para que el formulario no crezca al escribir
    <div>
      <div className="flex justify-between gap-3">
        <p>Debe tener:</p>
        <p role="status" className="text-tinta">
          {password && (
            <>
              Seguridad: <strong>{levels[level]}</strong>
            </>
          )}
        </p>
      </div>
      <div aria-hidden className="flex gap-1">
        {levels.map((name, index) => (
          <span
            key={name}
            className={`h-1.5 flex-1 rounded-full ${password && index <= level ? colors[level] : "bg-raya/40"}`}
          />
        ))}
      </div>
      <ul className="grid gap-x-5 sm:grid-cols-2">
        {rules.map(([text, pattern]) => (
          <li key={text} className="flex justify-between gap-3">
            {text}
            {password &&
              (pattern.test(password) ? (
                <span className="font-semibold text-exito">Listo</span>
              ) : (
                <span className="font-semibold text-error">Falta</span>
              ))}
          </li>
        ))}
      </ul>
    </div>
  );
}
