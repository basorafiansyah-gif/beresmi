import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const nextBin = path.join(projectRoot, "node_modules", "next", "dist", "bin", "next");
const args = process.argv.slice(2);

const env = { ...process.env };

// Node.js 22.0 - 22.12 requires --experimental-sqlite for built-in node:sqlite.
// Detect automatically so `npm run dev` / `npm run start` works out-of-the-box without manual flags.
try {
  await import("node:sqlite");
} catch {
  const existing = env.NODE_OPTIONS?.trim() ?? "";
  if (!existing.includes("--experimental-sqlite")) {
    env.NODE_OPTIONS = existing
      ? `${existing} --experimental-sqlite`
      : "--experimental-sqlite";
  }
}

const child = spawn(process.execPath, [nextBin, ...args], {
  cwd: projectRoot,
  env,
  stdio: "inherit",
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exit(code ?? 0);
  }
});
