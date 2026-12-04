import { sendError } from "../utils/api-response.js";

export const uploadImage = (req, res) => {
    if (!req.file) {
        return sendError(res, 400, "UPLOAD_ERROR", "No image file was provided.");
    }

    const baseUrl = (process.env.API_BASE_URL || "").replace(/\/$/, "");
    const imageUrl = `${baseUrl}/uploads/${req.file.filename}`;

    return res.status(201).json({
        success: true,
        data: { imageUrl },
    });
};
