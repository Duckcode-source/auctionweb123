/**
 * Phát tín hiệu phiên thay đổi để các màn hình đọc lại dữ liệu đã lưu.
 */
export function publishAuction(auctionId) {
  globalThis.auctionIO?.to(`auction:${auctionId}`).emit("auction:updated", {
    auctionId,
    serverTime: new Date().toISOString(),
  });
}
