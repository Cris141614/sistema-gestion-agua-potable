import { spawnSync } from "node:child_process";

// En Windows, Smart App Control bloquea supabase.exe; ahi se usa la version de Linux desde WSL
const [command, ...prefix] =
  process.platform === "win32"
    ? ["wsl", "-d", "Ubuntu", "bash", "scripts/supabase-wsl.sh"]
    : ["npx", "supabase"];

const { error, status } = spawnSync(command, [...prefix, ...process.argv.slice(2)], {
  cwd: `${import.meta.dirname}/..`,
  stdio: "inherit",
});
if (error) throw error;
process.exitCode = status ?? 1;
