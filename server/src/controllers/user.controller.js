/**
 * Nhận dữ liệu và trả HTTP cho hồ sơ tài khoản và thông tin công khai; việc kiểm quyền được thực
 * hiện tại route.
 */
import { getActivePublicUserProfile } from "../services/user.service.js";
import { sendError, sendInternalError } from "../utils/api-response.js";
import { isUuid } from "../utils/request-validation.js";

/**
 * GET /api/users/:userId: Xem hồ sơ công khai được phép hiển thị của một người dùng.
 * Quyền: Không cần đăng nhập.
 */
export const getPublicUserProfile = async (req, res) => {
  const { userId } = req.params;
  if (!isUuid(userId)) {
    return sendError(res, 400, "BAD_REQUEST", "userId must be a valid UUID.", {
      userId: "Invalid UUID format.",
    });
  }

  try {
    const user = await getActivePublicUserProfile(userId);
    if (!user) {
      return sendError(res, 404, "USER_NOT_FOUND", "User not found.");
    }

    return res.status(200).json({ success: true, data: user });
  } catch (error) {
    return sendInternalError(res, error, "get public user profile");
  }
};
