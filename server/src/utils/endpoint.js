/**
 * Bọc controller API để thống nhất phản hồi thành công và chuyển lỗi cho middleware.
 */
// Shared Express controller wrapper.
export const endpoint =
  (work, status = 200) =>
  async (req, res, next) => {
    try {
      return res.status(status).json({ success: true, data: await work(req) });
    } catch (error) {
      if (next) return next(error);
      throw error;
    }
  };
