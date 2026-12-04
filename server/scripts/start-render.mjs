/** Chạy migration, thêm dữ liệu demo khi được bật, sau đó mở API và WebSocket trên Render. */
import "dotenv/config";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const serverDirectory = fileURLToPath(new URL("../", import.meta.url));

async function runNodeScript(script, args = []) {
  const filename = fileURLToPath(new URL(script, import.meta.url));
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [filename, ...args], {
      cwd: serverDirectory,
      stdio: "inherit",
      env: process.env,
    });
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`Không thể hoàn tất ${script}: ${signal || code}.`));
    });
  });
}

if (process.env.RENDER !== "true")
  throw new Error("Script này dành cho Render. Chạy npm start khi phát triển local.");
if (!process.env.DATABASE_URL) throw new Error("Chưa kết nối PostgreSQL: thiếu DATABASE_URL.");

await runNodeScript("../node_modules/prisma/build/index.js", [
  "migrate",
  "deploy",
  "--config",
  "prisma7.config.ts",
]);
if (process.env.ALLOW_REMOTE_DEMO_SEED === "true")
  await runNodeScript("./seed-demo.mjs", ["--batch=render-showcase-v1"]);

await import("./start.mjs");
