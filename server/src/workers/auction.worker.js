/**
 * Chạy định kỳ việc chốt phiên và xử lý quá hạn, tránh hai lượt worker chồng nhau.
 */
import { processDueAuctions } from "../services/auction-lifecycle.service.js";

export function startAuctionWorker() {
  let running = null;
  const timer = setInterval(async () => {
    if (running) return;
    running = processDueAuctions();
    try {
      await running;
    } catch (error) {
      console.error("Settlement worker:", error.message);
    } finally {
      running = null;
    }
  }, 1000);
  return async () => {
    clearInterval(timer);
    await running?.catch(() => {});
  };
}
