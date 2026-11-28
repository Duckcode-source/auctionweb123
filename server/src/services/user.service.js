import { findActivePublicUserProfile } from "../repositories/user.repository.js";

export const getActivePublicUserProfile = (userId) =>
    findActivePublicUserProfile(userId);
