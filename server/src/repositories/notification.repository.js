import prisma from "../config/prisma.js";

const buildWhere = ({ userId, unreadOnly }) => ({
    userId,
    ...(unreadOnly ? { readAt: null } : {}),
});

export const findUserNotifications = ({ userId, unreadOnly, skip, take }) =>
    prisma.notification.findMany({
        where: buildWhere({ userId, unreadOnly }),
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip,
        take,
    });

export const countUserNotifications = (filters) =>
    prisma.notification.count({ where: buildWhere(filters) });

export const setUserNotificationRead = async (userId, notificationId) => {
    const notification = await prisma.notification.findFirst({
        where: { id: notificationId, userId },
    });
    if (!notification) return null;
    if (notification.readAt) return notification;

    return prisma.notification.update({
        where: { id: notificationId },
        data: { readAt: new Date() },
    });
};

export const setAllUserNotificationsRead = async (userId) => {
    const result = await prisma.notification.updateMany({
        where: { userId, readAt: null },
        data: { readAt: new Date() },
    });
    return result.count;
};
