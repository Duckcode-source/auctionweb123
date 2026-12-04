/** Kiểm tra seed không ghi nhầm lên DB online khi thiếu cờ cho phép môi trường demo. */
import test from "node:test";
import assert from "node:assert/strict";
import { assertSeedTarget } from "../scripts/seed-target.mjs";

test("seed accepts local DB and rejects remote DB unless Render demo is explicitly enabled", () => {
  for (const host of ["localhost", "127.0.0.1", "[::1]"])
    assert.doesNotThrow(() =>
      assertSeedTarget({ DATABASE_URL: `postgresql://auction:password@${host}:5432/auction` }),
    );
  const remote = { DATABASE_URL: "postgresql://auction:password@db.example.com/auction" };
  assert.throws(() => assertSeedTarget({}), /DATABASE_URL/);
  assert.throws(() => assertSeedTarget(remote), /ALLOW_REMOTE_DEMO_SEED/);
  assert.throws(() => assertSeedTarget({ ...remote, RENDER: "true" }), /ALLOW_REMOTE_DEMO_SEED/);
  assert.throws(
    () => assertSeedTarget({ ...remote, ALLOW_REMOTE_DEMO_SEED: "true" }),
    /ALLOW_REMOTE_DEMO_SEED/,
  );
  assert.doesNotThrow(() =>
    assertSeedTarget({ ...remote, RENDER: "true", ALLOW_REMOTE_DEMO_SEED: "true" }),
  );
});
