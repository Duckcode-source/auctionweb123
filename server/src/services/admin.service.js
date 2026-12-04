/**
 * Điều phối nghiệp vụ duyệt phiên, xác minh tài khoản và xem thống kê; giao việc đọc/ghi DB cho
 * repository.
 */
import * as repository from "../repositories/admin.repository.js";
import { publishAuction } from "../realtime/events.js";

export const listModerationAuctions = () => repository.findModerationAuctions();
export const listAdminUsers = () => repository.findAdminUsers();
export const verifyParticipant = (id, verified) => repository.verifyUser(id, verified);
export const getStatistics = () => repository.findAdminStatistics();
export async function reviewWithNotification(id, reviewerId, input) {
  const result = await repository.moderateWithNotification(id, reviewerId, input);
  publishAuction(id);
  return result;
}
