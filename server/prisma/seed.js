import prisma from "../src/config/prisma.js";

const fixture = {
    sellerId: "10000000-0000-4000-8000-000000000001",
    bidderId: "10000000-0000-4000-8000-000000000002",
    adminId: "10000000-0000-4000-8000-000000000003",
    categoryId: "20000000-0000-4000-8000-000000000001",
    productId: "30000000-0000-4000-8000-000000000001",
    auctionId: "40000000-0000-4000-8000-000000000001",
    bidId: "50000000-0000-4000-8000-000000000001",
};

const assertLocalDatabase = () => {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");
    const { hostname } = new URL(process.env.DATABASE_URL);
    if (!["localhost", "127.0.0.1", "::1"].includes(hostname)) {
        throw new Error("Seed is restricted to a local PostgreSQL database.");
    }
};

const seed = async () => {
    assertLocalDatabase();

    const now = new Date();
    const startTime = new Date(now.getTime() - 60_000);
    const endTime = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    await prisma.$transaction(async (tx) => {
        const existingOrders = await tx.order.findMany({
            where: { auctionId: fixture.auctionId },
            select: { id: true },
        });
        const orderIds = existingOrders.map(({ id }) => id);
        const existingPayments = await tx.payment.findMany({
            where: { orderId: { in: orderIds } },
            select: { id: true },
        });
        const paymentIds = existingPayments.map(({ id }) => id);

        if (paymentIds.length) {
            await tx.paymentEvent.deleteMany({ where: { paymentId: { in: paymentIds } } });
            await tx.payment.deleteMany({ where: { id: { in: paymentIds } } });
        }
        if (orderIds.length) await tx.order.deleteMany({ where: { id: { in: orderIds } } });

        await tx.watchlist.deleteMany({ where: { auctionId: fixture.auctionId } });
        await tx.bid.deleteMany({ where: { auctionId: fixture.auctionId } });
        await tx.auctionModerationReview.deleteMany({ where: { auctionId: fixture.auctionId } });
        await tx.auctionStatusHistory.deleteMany({ where: { auctionId: fixture.auctionId } });

        await tx.user.upsert({
            where: { id: fixture.sellerId },
            update: { email: "seller.seed@example.invalid", fullName: "Demo Seller", role: "USER", status: "ACTIVE" },
            create: {
                id: fixture.sellerId,
                email: "seller.seed@example.invalid",
                fullName: "Demo Seller",
                role: "USER",
            },
        });
        await tx.user.upsert({
            where: { id: fixture.bidderId },
            update: { email: "bidder.seed@example.invalid", fullName: "Demo Bidder", role: "USER", status: "ACTIVE" },
            create: {
                id: fixture.bidderId,
                email: "bidder.seed@example.invalid",
                fullName: "Demo Bidder",
                role: "USER",
            },
        });
        await tx.user.upsert({
            where: { id: fixture.adminId },
            update: { email: "admin.seed@example.invalid", fullName: "Demo Admin", role: "ADMIN", status: "ACTIVE" },
            create: {
                id: fixture.adminId,
                email: "admin.seed@example.invalid",
                fullName: "Demo Admin",
                role: "ADMIN",
            },
        });

        await tx.category.upsert({
            where: { id: fixture.categoryId },
            update: { name: "Seed Collectibles", slug: "seed-collectibles", isActive: true },
            create: {
                id: fixture.categoryId,
                name: "Seed Collectibles",
                slug: "seed-collectibles",
                isActive: true,
            },
        });

        await tx.product.upsert({
            where: { id: fixture.productId },
            update: {
                sellerId: fixture.sellerId,
                categoryId: fixture.categoryId,
                name: "Vintage Film Camera (Seed Fixture)",
                condition: "Very good",
                description: "Local API smoke-test listing.",
                status: "ACTIVE",
            },
            create: {
                id: fixture.productId,
                sellerId: fixture.sellerId,
                categoryId: fixture.categoryId,
                name: "Vintage Film Camera (Seed Fixture)",
                condition: "Very good",
                description: "Local API smoke-test listing.",
                status: "ACTIVE",
            },
        });
        await tx.productImage.deleteMany({ where: { productId: fixture.productId } });
        await tx.productImage.createMany({
            data: [
                { productId: fixture.productId, imageUrl: "https://example.invalid/seed-camera-front.jpg", sortOrder: 0 },
                { productId: fixture.productId, imageUrl: "https://example.invalid/seed-camera-back.jpg", sortOrder: 1 },
            ],
        });

        await tx.auction.upsert({
            where: { id: fixture.auctionId },
            update: {
                productId: fixture.productId,
                startingPrice: "950000",
                currentPrice: "1000000",
                customIncrement: "50000",
                startTime,
                endTime,
                status: "ACTIVE",
                approvalStatus: "APPROVED",
                winnerId: null,
            },
            create: {
                id: fixture.auctionId,
                productId: fixture.productId,
                startingPrice: "950000",
                currentPrice: "1000000",
                customIncrement: "50000",
                startTime,
                endTime,
                status: "ACTIVE",
                approvalStatus: "APPROVED",
            },
        });
        await tx.auctionModerationReview.create({
            data: {
                auctionId: fixture.auctionId,
                reviewerId: fixture.adminId,
                status: "APPROVED",
                reason: "Local seed fixture",
                reviewedAt: now,
            },
        });
        await tx.auctionStatusHistory.createMany({
            data: [
                { auctionId: fixture.auctionId, toStatus: "SCHEDULED" },
                { auctionId: fixture.auctionId, fromStatus: "SCHEDULED", toStatus: "ACTIVE" },
            ],
        });
        await tx.bid.create({
            data: {
                id: fixture.bidId,
                auctionId: fixture.auctionId,
                bidderId: fixture.bidderId,
                amount: "1000000",
                createdAt: new Date(now.getTime() - 30_000),
            },
        });
    });

    console.log("Seeded local fixture:");
    console.log(`  categoryId: ${fixture.categoryId}`);
    console.log(`  productId:  ${fixture.productId}`);
    console.log(`  auctionId:  ${fixture.auctionId}`);
    console.log(`  sellerId:   ${fixture.sellerId}`);
    console.log(`  bidderId:   ${fixture.bidderId}`);
    console.log("This seed resets only data linked to its fixed auction fixture.");
};

try {
    await seed();
} catch (error) {
    console.error("Unable to seed local fixtures:", error.message);
    process.exitCode = 1;
} finally {
    await prisma.$disconnect();
}
