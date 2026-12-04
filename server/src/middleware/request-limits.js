/**
 * Tạo bộ đếm theo IP cho nhóm đăng nhập và nhóm thao tác ghi.
 */
export function requestLimits() {
  const buckets = new Map();
  let lastSweep = Date.now();
  return (req, res, next) => {
    if (!["POST", "PATCH", "PUT", "DELETE"].includes(req.method)) return next();
    const now = Date.now();
    if (now - lastSweep > 60000) {
      for (const [key, value] of buckets) if (now - value.start > 60000) buckets.delete(key);
      lastSweep = now;
    }
    const auth = req.path.startsWith("/api/auth/");
    const key = `${req.ip}:${auth ? "auth" : "write"}`;
    let bucket = buckets.get(key);
    if (!bucket || now - bucket.start > 60000) {
      bucket = { start: now, count: 0 };
      buckets.set(key, bucket);
    }
    bucket.count++;
    if (bucket.count > (auth ? 30 : 300)) {
      res.setHeader(
        "Retry-After",
        String(Math.max(1, Math.ceil((bucket.start + 60000 - now) / 1000))),
      );
      return res.status(429).json({ success: false, error: "Quá nhiều yêu cầu. Thử lại sau." });
    }
    next();
  };
}
