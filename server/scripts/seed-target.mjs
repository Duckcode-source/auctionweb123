/** Chỉ cho phép seed DB local hoặc DB demo Render được bật rõ ràng trong cấu hình. */
export function assertSeedTarget(environment = process.env) {
  if (!environment.DATABASE_URL) throw new Error("Cần cấu hình DATABASE_URL trước khi seed.");
  const hostname = new URL(environment.DATABASE_URL).hostname;
  const local = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(hostname);
  const renderDemo = environment.RENDER === "true" && environment.ALLOW_REMOTE_DEMO_SEED === "true";
  if (!local && !renderDemo)
    throw new Error("Seed DB online chỉ được phép trên Render khi ALLOW_REMOTE_DEMO_SEED=true.");
}
