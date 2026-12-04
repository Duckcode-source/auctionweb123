import { depositFunds, getTransactions, getWallet } from "../services/wallet.service.js";
import { sendError, sendInternalError } from "../utils/api-response.js";
import { parsePagination } from "../utils/request-validation.js";

const parseDepositAmount = (value) => {
    if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) {
        return { error: "amount must be a positive whole-number amount in VND." };
    }
    if (value > 1_000_000_000_000) {
        return { error: "amount is too large." };
    }
    return { value: String(value) };
};

export const getMyWallet = async (req, res) => {
    try {
        const wallet = await getWallet(req.user.id);
        if (!wallet) return sendError(res, 404, "USER_NOT_FOUND", "User not found.");
        return res.status(200).json({ success: true, data: wallet });
    } catch (error) {
        return sendInternalError(res, error, "get wallet");
    }
};

export const deposit = async (req, res) => {
    const body = req.body ?? {};
    if (typeof body !== "object" || Array.isArray(body)) {
        return sendError(res, 400, "BAD_REQUEST", "Request body must be a JSON object.");
    }

    const amount = parseDepositAmount(body.amount);
    if (amount.error) {
        return sendError(res, 400, "BAD_REQUEST", amount.error, { amount: amount.error });
    }

    try {
        const wallet = await depositFunds(req.user.id, amount.value);
        if (wallet.error === "USER_NOT_FOUND") {
            return sendError(res, 404, "USER_NOT_FOUND", "User not found.");
        }
        return res.status(200).json({ success: true, data: wallet });
    } catch (error) {
        return sendInternalError(res, error, "deposit funds");
    }
};

export const listTransactions = async (req, res) => {
    const pagination = parsePagination(req.query);
    if (pagination.error) {
        return sendError(res, 400, "BAD_REQUEST", pagination.error, pagination.details);
    }

    try {
        const data = await getTransactions(req.user.id, pagination);
        return res.status(200).json({ success: true, data });
    } catch (error) {
        return sendInternalError(res, error, "list wallet transactions");
    }
};
