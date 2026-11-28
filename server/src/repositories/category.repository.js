import prisma from "../config/prisma.js";

export const findActiveCategories = ({ skip, take }) =>
    prisma.category.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        skip,
        take,
    });

export const countActiveCategories = () =>
    prisma.category.count({ where: { isActive: true } });

export const findActiveCategoryById = (id) =>
    prisma.category.findFirst({
        where: { id, isActive: true },
    });

export const findCategoryById = (id) =>
    prisma.category.findUnique({ where: { id } });

export const insertCategory = (data) =>
    prisma.category.create({ data });

export const updateCategoryById = (id, data) =>
    prisma.category.update({ where: { id }, data });
