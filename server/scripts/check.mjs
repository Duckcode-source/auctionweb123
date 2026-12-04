/**
 * Kiểm tra cú pháp các file JavaScript trong source, script và test.
 */
import { readdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import path from "node:path";

async function files(directory) {
  const result = [];
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const filename = path.join(directory, item.name);
    if (item.isDirectory()) result.push(...(await files(filename)));
    else if (/\.(js|mjs)$/.test(filename)) result.push(filename);
  }
  return result;
}
const targets = (await Promise.all(["src", "scripts", "tests", "lib"].map(files))).flat();
for (const filename of targets) {
  const checked = spawnSync(process.execPath, ["--check", filename], { stdio: "inherit" });
  if (checked.error) throw checked.error;
  if (checked.status !== 0) process.exit(checked.status || 1);
}
console.log(
  `Syntax check passed: ${targets.length} JavaScript files. Express runs directly from src/server.js.`,
);
