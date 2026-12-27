import { Calendar } from "./calendar";
import { FontPicker } from "./font-picker";
import { ThemeToggle } from "./theme-toggle";

export function HeaderTools() {
  return (
    <div className="flex items-center gap-1.5 lg:gap-3">
      <Calendar />
      <FontPicker />
      <ThemeToggle />
    </div>
  );
}
