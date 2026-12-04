/**
 * Điều phối nghiệp vụ số dư khả dụng, tiền giữ cọc và sổ giao dịch ví; giao việc đọc/ghi DB cho
 * repository.
 */
import * as repository from "../repositories/wallet.repository.js";
import { fail } from "../utils/domain-error.js";

export const getWallet = (userId) => repository.findWallet(userId);
export const getDeposits = (userId) => repository.findDeposits(userId);
export const getParticipations = (userId) => repository.findParticipations(userId);
export async function topupWallet(userId, input) {
  if (process.env.ENABLE_DEMO_TOPUP !== "true") fail(403, "Nạp tiền demo đang tắt.");
  if (BigInt(input.amount) > 100000000n) fail(422, "Mỗi lần nạp demo tối đa 100 triệu VND.");
  return repository.insertDemoTopup(userId, input);
}
