import { sendError } from "../utils/api-response.js";

export const notFoundHandler = (req, res) =>
    sendError(res, 404, "NOT_FOUND", `Route ${req.method} ${req.originalUrl} not found.`);

// Central error boundary. Keep the shape of every 500 response consistent.
export const errorHandler = (error, req, res, _next) => {
    if (error?.name === "MulterError") {
        const message = error.code === "LIMIT_FILE_SIZE"
            ? "Uploaded file is too large (max 5MB)."
            : "Image upload failed.";
        return sendError(res, 400, "UPLOAD_ERROR", message);
    }

    if (error?.message === "Only JPEG, PNG, WEBP or GIF images are allowed.") {
        return sendError(res, 400, "UPLOAD_ERROR", error.message);
    }

    console.error("Unhandled error:", error);
    return sendError(res, 500, "INTERNAL_SERVER_ERROR", "An unexpected error occurred.");
};
